'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { createAdminClient } from '@/lib/supabase/admin'
import { createClient } from '@/lib/supabase/server'

function parseDraftExpiry(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return { error: 'Please choose a valid expiry date.' }
  }

  const [year, month, day] = value.split('-').map(Number)
  const expiry = new Date(year, month - 1, day, 23, 59, 59, 999)
  if (!year || !month || !day || Number.isNaN(expiry.getTime())) {
    return { error: 'Please choose a valid expiry date.' }
  }
  if (expiry.getTime() < Date.now()) {
    return { error: 'Choose today or a future date.' }
  }

  return { expiry }
}

async function getAuthUserIdByEmail(email: string) {
  const admin = createAdminClient()
  const normalizedEmail = email.toLowerCase()
  let page = 1

  while (page <= 10) {
    const { data, error } = await admin.auth.admin.listUsers({ page, perPage: 1000 })
    if (error) return null

    const user = data.users.find(candidate => candidate.email?.toLowerCase() === normalizedEmail)
    if (user) return user.id
    if (!data.nextPage) return null

    page = data.nextPage
  }

  return null
}

export async function signUpAction(formData: FormData) {
  const email = ((formData.get('email') as string) ?? '').trim()
  const firstName = ((formData.get('first_name') as string) ?? '').trim()
  const age = parseInt(formData.get('age') as string, 10)

  if (!email || !firstName || !age || age < 18 || age > 99) {
    return { error: 'Please fill in all fields correctly.' }
  }

  const supabase = createClient()

  const { data: authData, error: authError } = await supabase.auth.signUp({
    email,
    password: crypto.randomUUID(),
    options: {
      emailRedirectTo: `${process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000'}/auth/callback?next=/onboarding/draft`,
    },
  })

  if (authError || !authData.user) {
    return { error: authError?.message ?? 'Failed to create account.' }
  }

  const admin = createAdminClient()
  const userId = await getAuthUserIdByEmail(email) ?? authData.user.id
  const { error: insertError } = await admin.from('users').upsert({
    id: userId,
    email,
    first_name: firstName,
    age,
  }, { onConflict: 'id' })

  if (insertError) {
    const { error: updateError } = await admin
      .from('users')
      .update({ first_name: firstName, age })
      .eq('email', email)

    if (updateError) {
      return { error: `Failed to save profile: ${insertError.message}` }
    }
  }

  return { success: true, email, firstName, age }
}

export async function resendVerificationAction(formData: FormData) {
  const email = ((formData.get('email') as string) ?? '').trim()
  if (!email) return { error: 'Email is required.' }

  const supabase = createClient()
  const { error } = await supabase.auth.resend({
    type: 'signup',
    email,
    options: {
      emailRedirectTo: `${process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000'}/auth/callback?next=/onboarding/draft`,
    },
  })

  if (error) return { error: error.message }
  return { success: true }
}

export async function signInMagicLinkAction(formData: FormData) {
  const email = formData.get('email') as string
  if (!email) return { error: 'Email is required.' }

  const supabase = createClient()
  const { error } = await supabase.auth.signInWithOtp({
    email,
    options: {
      emailRedirectTo: `${process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000'}/auth/callback`,
    },
  })

  if (error) return { error: error.message }
  return { success: true }
}

export async function signInPasswordAction(formData: FormData) {
  const email = formData.get('email') as string
  const password = formData.get('password') as string
  if (!email || !password) return { error: 'Email and password required.' }

  const supabase = createClient()
  const { error } = await supabase.auth.signInWithPassword({ email, password })
  if (error) return { error: error.message }

  redirect('/feed')
}

export async function signOutAction() {
  const supabase = createClient()
  await supabase.auth.signOut()
  redirect('/signin')
}

export async function createDraftAction(formData: FormData) {
  const activity = (formData.get('activity') as string)?.trim()
  const area = (formData.get('area') as string)?.trim()
  const timeWindow = (formData.get('time_window') as string)?.trim()
  const expiresAtDate = (formData.get('expires_at_date') as string)?.trim()

  if (!activity || !area || !timeWindow || !expiresAtDate) {
    return { error: 'All three fields are required.' }
  }
  const expiryResult = parseDraftExpiry(expiresAtDate)
  if (expiryResult.error) return { error: expiryResult.error }

  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: 'Not authenticated.' }

  const { error } = await supabase.from('date_drafts').insert({
    creator_id: user.id,
    activity,
    area,
    time_window: timeWindow,
    expires_at: expiryResult.expiry!.toISOString(),
  })

  if (error) return { error: 'Failed to post draft.' }

  revalidatePath('/onboarding/draft')
  revalidatePath('/feed')
  return { error: null }
}

export async function updateDraftAction(draftId: string, formData: FormData) {
  const activity = (formData.get('activity') as string)?.trim()
  const area = (formData.get('area') as string)?.trim()
  const timeWindow = (formData.get('time_window') as string)?.trim()
  const expiresAtDate = (formData.get('expires_at_date') as string)?.trim()

  if (!activity || !area || !timeWindow || !expiresAtDate) {
    return { error: 'All three fields are required.' }
  }
  const expiryResult = parseDraftExpiry(expiresAtDate)
  if (expiryResult.error) return { error: expiryResult.error }

  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: 'Not authenticated.' }

  const { error } = await supabase
    .from('date_drafts')
    .update({
      activity,
      area,
      time_window: timeWindow,
      expires_at: expiryResult.expiry!.toISOString(),
    })
    .eq('id', draftId)
    .eq('creator_id', user.id)
    .eq('status', 'open')

  if (error) return { error: 'Failed to update draft.' }

  revalidatePath('/onboarding/draft')
  revalidatePath('/feed')
  return { error: null }
}

export async function deleteDraftAction(draftId: string) {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: 'Not authenticated.' }

  const { error } = await supabase
    .from('date_drafts')
    .update({ status: 'expired' })
    .eq('id', draftId)
    .eq('creator_id', user.id)
    .eq('status', 'open')

  if (error) return { error: 'Failed to delete draft.' }

  revalidatePath('/onboarding/draft')
  revalidatePath('/feed')
  revalidatePath('/inbox')
  return { error: null }
}

export async function createRequestAction(draftId: string) {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Not authenticated')

  const { error } = await supabase.from('draft_requests').insert({
    draft_id: draftId,
    requester_id: user.id,
  })

  if (error) throw new Error(error.message)
  revalidatePath('/inbox')
  revalidatePath('/feed')
}

export async function acceptRequestAction(requestId: string, draftId: string) {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Not authenticated')

  const { data, error } = await supabase.rpc('accept_draft_request', {
    p_request_id: requestId,
    p_draft_id: draftId,
  })

  if (error) throw new Error(error.message)

  revalidatePath('/inbox')
  return data as string // returns the date_plan id
}

export async function passRequestAction(requestId: string) {
  const supabase = createClient()
  const { error } = await supabase
    .from('draft_requests')
    .update({ status: 'expired' })
    .eq('id', requestId)

  if (error) throw new Error(error.message)
  revalidatePath('/inbox')
}

export async function sendMessageAction(planId: string, body: string) {
  const trimmed = body.trim()
  if (!trimmed) return null

  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Not authenticated')

  const { data, error } = await supabase
    .from('messages')
    .insert({ date_plan_id: planId, sender_id: user.id, body: trimmed })
    .select()
    .single()

  if (error) throw new Error(error.message)
  return data
}

interface SpecificsPlaceInput {
  name: string
  formattedAddress: string
  placeId: string
  latitude: number
  longitude: number
}

export async function updateSpecificsAction(
  planId: string,
  place: SpecificsPlaceInput,
  date: string,
  time: string
) {
  const trimmedVenue = place.name.trim()
  const trimmedAddress = place.formattedAddress.trim()
  const trimmedPlaceId = place.placeId.trim()
  const trimmedDate = date.trim()
  const trimmedTime = time.trim()

  if (!trimmedVenue || !trimmedAddress || !trimmedPlaceId || !trimmedDate || !trimmedTime) {
    return { error: 'Choose a venue from the place results.' }
  }
  if (!Number.isFinite(place.latitude) || !Number.isFinite(place.longitude)) {
    return { error: 'Choose a venue with a valid location.' }
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(trimmedDate)) {
    return { error: 'Please choose a valid date.' }
  }
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(trimmedTime)) {
    return { error: 'Please choose a valid time.' }
  }

  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Not authenticated')

  const { error } = await supabase
    .from('date_plans')
    .update({
      confirmed_venue: trimmedVenue,
      confirmed_venue_address: trimmedAddress,
      confirmed_google_place_id: trimmedPlaceId,
      confirmed_latitude: place.latitude,
      confirmed_longitude: place.longitude,
      confirmed_date: trimmedDate,
      confirmed_time: trimmedTime,
    })
    .eq('id', planId)
    .or(`creator_id.eq.${user.id},matched_user_id.eq.${user.id}`)

  if (error) throw new Error(error.message)
  revalidatePath(`/dates/${planId}`)
  return { error: null }
}
