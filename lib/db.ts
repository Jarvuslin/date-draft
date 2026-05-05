import { createClient } from '@/lib/supabase/server'
import type {
  User,
  DateDraft,
  DraftWithCreator,
  IncomingRequest,
  OutgoingRequest,
  AcceptedPlan,
  DatePlanDetail,
  Message,
} from '@/types'

export async function getCurrentUser(): Promise<User | null> {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return null

  const { data } = await supabase
    .from('users')
    .select('*')
    .eq('id', user.id)
    .single()

  return data as User | null
}

export async function getOpenDrafts(userId: string): Promise<DraftWithCreator[]> {
  const supabase = createClient()
  const { data, error } = await supabase
    .from('date_drafts')
    .select(`
      id, creator_id, activity, area, time_window, status, expires_at, created_at,
      users!creator_id (first_name, age)
    `)
    .eq('status', 'open')
    .gt('expires_at', new Date().toISOString())
    .neq('creator_id', userId)
    .order('created_at', { ascending: false })

  if (error) throw error
  if (!data) return []

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return (data as any[]).map(d => ({
    id: d.id,
    creator_id: d.creator_id,
    activity: d.activity,
    area: d.area,
    time_window: d.time_window,
    status: d.status,
    expires_at: d.expires_at,
    created_at: d.created_at,
    first_name: d.users.first_name,
    age: d.users.age,
  }))
}

export async function getMyLiveDrafts(userId: string): Promise<DateDraft[]> {
  const supabase = createClient()
  const { data, error } = await supabase
    .from('date_drafts')
    .select('id, creator_id, activity, area, time_window, status, expires_at, created_at')
    .eq('creator_id', userId)
    .eq('status', 'open')
    .gt('expires_at', new Date().toISOString())
    .order('created_at', { ascending: false })

  if (error) throw error
  return (data ?? []) as DateDraft[]
}

export async function getMyLiveDraft(draftId: string, userId: string): Promise<DateDraft | null> {
  const supabase = createClient()
  const { data, error } = await supabase
    .from('date_drafts')
    .select('id, creator_id, activity, area, time_window, status, expires_at, created_at')
    .eq('id', draftId)
    .eq('creator_id', userId)
    .eq('status', 'open')
    .gt('expires_at', new Date().toISOString())
    .single()

  if (error || !data) return null
  return data as DateDraft
}

export async function getMyRequestedDraftIds(userId: string): Promise<string[]> {
  const supabase = createClient()
  const { data, error } = await supabase
    .from('draft_requests')
    .select('draft_id')
    .eq('requester_id', userId)
    .in('status', ['pending', 'accepted', 'expired'])

  if (error) throw error
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return (data as any[])?.map(d => d.draft_id) ?? []
}

export async function getIncomingRequests(userId: string): Promise<IncomingRequest[]> {
  const supabase = createClient()
  // Get draft IDs owned by this user first
  const { data: drafts } = await supabase
    .from('date_drafts')
    .select('id')
    .eq('creator_id', userId)

  if (!drafts || drafts.length === 0) return []
  const draftIds = drafts.map((d: { id: string }) => d.id)

  const { data, error } = await supabase
    .from('draft_requests')
    .select(`
      id, draft_id, requester_id, created_at,
      users!requester_id (first_name, age),
      date_drafts!draft_id (activity)
    `)
    .in('draft_id', draftIds)
    .eq('status', 'pending')
    .order('created_at', { ascending: false })

  if (error) throw error
  if (!data) return []

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return (data as any[]).map(d => ({
    id: d.id,
    draft_id: d.draft_id,
    draft_activity: d.date_drafts.activity,
    requester_id: d.requester_id,
    requester_name: d.users.first_name,
    requester_age: d.users.age,
    created_at: d.created_at,
  }))
}

export async function getOutgoingRequests(userId: string): Promise<OutgoingRequest[]> {
  const supabase = createClient()
  const { data, error } = await supabase
    .from('draft_requests')
    .select(`
      id, draft_id, status, created_at,
      date_drafts!draft_id (activity, area, time_window, creator_id),
      users!requester_id (first_name, age)
    `)
    .eq('requester_id', userId)
    .eq('status', 'pending')
    .order('created_at', { ascending: false })

  if (error) throw error
  if (!data) return []

  // Fetch creator info separately
  const creatorIds = Array.from(new Set((data as any[]).map((d: any) => d.date_drafts.creator_id)))
  const { data: creators } = await supabase
    .from('users')
    .select('id, first_name, age')
    .in('id', creatorIds)
  const creatorMap: Record<string, { first_name: string; age: number }> = {}
  if (creators) {
    for (const c of creators as any[]) {
      creatorMap[c.id] = { first_name: c.first_name, age: c.age }
    }
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return (data as any[]).map(d => {
    const creator = creatorMap[d.date_drafts.creator_id] ?? { first_name: '?', age: 0 }
    return {
      id: d.id,
      draft_id: d.draft_id,
      draft_activity: d.date_drafts.activity,
      draft_area: d.date_drafts.area,
      draft_time_window: d.date_drafts.time_window,
      creator_name: creator.first_name,
      creator_age: creator.age,
      status: d.status,
      created_at: d.created_at,
    }
  })
}

export async function getAcceptedPlans(userId: string): Promise<AcceptedPlan[]> {
  const supabase = createClient()
  const { data, error } = await supabase
    .from('date_plans')
    .select(`
      id, creator_id, matched_user_id, created_at,
      date_drafts!draft_id (activity, area, time_window)
    `)
    .or(`creator_id.eq.${userId},matched_user_id.eq.${userId}`)
    .order('created_at', { ascending: false })

  if (error) throw error
  if (!data) return []

  const otherIds = Array.from(new Set(
    (data as any[]).map(p => p.creator_id === userId ? p.matched_user_id : p.creator_id)
  ))

  const { data: others } = await supabase
    .from('users')
    .select('id, first_name, age')
    .in('id', otherIds)

  const otherMap: Record<string, { first_name: string; age: number }> = {}
  if (others) {
    for (const u of others as any[]) {
      otherMap[u.id] = { first_name: u.first_name, age: u.age }
    }
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return (data as any[]).map(p => {
    const otherId = p.creator_id === userId ? p.matched_user_id : p.creator_id
    const other = otherMap[otherId] ?? { first_name: '?', age: 0 }
    return {
      plan_id: p.id,
      draft_activity: p.date_drafts.activity,
      draft_area: p.date_drafts.area,
      draft_time_window: p.date_drafts.time_window,
      other_name: other.first_name,
      other_age: other.age,
      created_at: p.created_at,
    }
  })
}

export async function getDatePlan(planId: string): Promise<DatePlanDetail | null> {
  const supabase = createClient()
  const { data, error } = await supabase
    .from('date_plans')
    .select(`
      id, draft_id, creator_id, matched_user_id,
      confirmed_venue, confirmed_venue_address, confirmed_google_place_id, confirmed_latitude, confirmed_longitude,
      confirmed_date, confirmed_time, created_at,
      date_drafts!draft_id (activity, area, time_window)
    `)
    .eq('id', planId)
    .single()

  if (error || !data) return null
  const d = data as any

  // Fetch both users
  const { data: users } = await supabase
    .from('users')
    .select('id, first_name, age')
    .in('id', [d.creator_id, d.matched_user_id])

  const userMap: Record<string, { first_name: string; age: number }> = {}
  if (users) {
    for (const u of users as any[]) {
      userMap[u.id] = { first_name: u.first_name, age: u.age }
    }
  }

  return {
    id: d.id,
    draft_id: d.draft_id,
    draft_activity: d.date_drafts.activity,
    draft_area: d.date_drafts.area,
    draft_time_window: d.date_drafts.time_window,
    creator_id: d.creator_id,
    creator_name: userMap[d.creator_id]?.first_name ?? '?',
    creator_age: userMap[d.creator_id]?.age ?? 0,
    matched_user_id: d.matched_user_id,
    matched_user_name: userMap[d.matched_user_id]?.first_name ?? '?',
    matched_user_age: userMap[d.matched_user_id]?.age ?? 0,
    confirmed_venue: d.confirmed_venue,
    confirmed_venue_address: d.confirmed_venue_address,
    confirmed_google_place_id: d.confirmed_google_place_id,
    confirmed_latitude: d.confirmed_latitude,
    confirmed_longitude: d.confirmed_longitude,
    confirmed_date: d.confirmed_date,
    confirmed_time: d.confirmed_time,
    created_at: d.created_at,
  }
}

export async function getPlanMessages(planId: string): Promise<Message[]> {
  const supabase = createClient()
  const { data, error } = await supabase
    .from('messages')
    .select('*')
    .eq('date_plan_id', planId)
    .order('created_at', { ascending: true })

  if (error) throw error
  return (data ?? []) as Message[]
}

export async function getUserDraftCount(userId: string): Promise<number> {
  const supabase = createClient()
  const { count, error } = await supabase
    .from('date_drafts')
    .select('id', { count: 'exact', head: true })
    .eq('creator_id', userId)

  if (error) throw error
  return count ?? 0
}
