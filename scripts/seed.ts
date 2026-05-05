/**
 * Date Draft seed script — run with: npm run seed
 *
 * Requires SUPABASE_SERVICE_ROLE_KEY in .env.local (or env).
 * Idempotent: deletes seed users by email prefix before re-inserting.
 *
 * Seeds Mark as the demo protagonist with rich state across all screens.
 */

import { createClient } from '@supabase/supabase-js'
import * as fs from 'fs'
import * as path from 'path'
import { appendVibe, type Vibe } from '../lib/vibes'

// Load env files: .env.local takes priority over .env
for (const name of ['.env', '.env.local']) {
  const envPath = path.join(__dirname, '..', name)
  if (fs.existsSync(envPath)) {
    const lines = fs.readFileSync(envPath, 'utf-8').split('\n')
    for (const line of lines) {
      const [key, ...rest] = line.split('=')
      if (key && rest.length > 0 && !process.env[key.trim()]) {
        process.env[key.trim()] = rest.join('=').trim()
      }
    }
  }
}

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL!
const SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY!

if (!SUPABASE_URL || !SERVICE_ROLE_KEY) {
  console.error('Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in .env.local')
  process.exit(1)
}

const supabase = createClient(SUPABASE_URL, SERVICE_ROLE_KEY, {
  auth: { autoRefreshToken: false, persistSession: false },
})

const SEED_EMAILS = [
  'seed.mark@datedraft.local',
  // Legacy emails — kept so old seed users get cleaned up on re-seed
  'seed.maya@datedraft.local',
  'seed.juno@datedraft.local',
  'seed.harper@datedraft.local',
  // Current female cast
  'seed.sophie@datedraft.local',
  'seed.priya@datedraft.local',
  'seed.elena@datedraft.local',
  'seed.iris@datedraft.local',
  'seed.nora@datedraft.local',
]

async function cleanSeedData() {
  console.log('Cleaning previous seed data…')

  // Look up existing seed auth users
  const { data: existingUsers } = await supabase.auth.admin.listUsers()
  const seedAuthUsers = existingUsers?.users?.filter(u => SEED_EMAILS.includes(u.email ?? '')) ?? []

  // Delete public.users rows (cascades to drafts, requests, plans, messages)
  if (seedAuthUsers.length > 0) {
    const ids = seedAuthUsers.map(u => u.id)
    await supabase.from('users').delete().in('id', ids)
    for (const user of seedAuthUsers) {
      await supabase.auth.admin.deleteUser(user.id)
    }
  }
}

async function createAuthUser(email: string, password?: string): Promise<string> {
  const { data, error } = await supabase.auth.admin.createUser({
    email,
    password: password ?? crypto.randomUUID(),
    email_confirm: true,
  })
  if (error || !data.user) throw new Error(`Failed to create auth user ${email}: ${error?.message}`)
  return data.user.id
}

function daysAgo(n: number): string {
  return new Date(Date.now() - n * 86_400_000).toISOString()
}

function minutesAgo(n: number): string {
  return new Date(Date.now() - n * 60_000).toISOString()
}

async function seed() {
  await cleanSeedData()
  console.log('Creating seed users…')

  // Create auth users — Mark (demo) is the only man; the rest are unambiguously women aged 22–25.
  const markId   = await createAuthUser('seed.mark@datedraft.local',   'demo1234')
  const sophieId = await createAuthUser('seed.sophie@datedraft.local')
  const priyaId  = await createAuthUser('seed.priya@datedraft.local')
  const elenaId  = await createAuthUser('seed.elena@datedraft.local')
  const irisId   = await createAuthUser('seed.iris@datedraft.local')
  const noraId   = await createAuthUser('seed.nora@datedraft.local')

  // Insert public.users rows
  const { error: usersErr } = await supabase.from('users').insert([
    { id: markId,   email: 'seed.mark@datedraft.local',   first_name: 'Mark',   age: 22 },
    { id: sophieId, email: 'seed.sophie@datedraft.local', first_name: 'Sophie', age: 22 },
    { id: priyaId,  email: 'seed.priya@datedraft.local',  first_name: 'Priya',  age: 21 },
    { id: elenaId,  email: 'seed.elena@datedraft.local',  first_name: 'Elena',  age: 20 },
    { id: irisId,   email: 'seed.iris@datedraft.local',   first_name: 'Iris',   age: 22 },
    { id: noraId,   email: 'seed.nora@datedraft.local',   first_name: 'Nora',   age: 24 },
  ])
  if (usersErr) throw new Error(`Insert users: ${usersErr.message}`)

  console.log('Creating Mark\'s drafts…')

  async function insertOpenDraft(opts: {
    label: string
    creator_id: string
    activity: string
    vibe: Vibe
    area: string
    time_window: string
    created_at: string
  }) {
    const { data, error } = await supabase
      .from('date_drafts')
      .insert({
        creator_id: opts.creator_id,
        activity: appendVibe(opts.activity, opts.vibe),
        area: opts.area,
        time_window: opts.time_window,
        status: 'open',
        created_at: opts.created_at,
      })
      .select('id')
      .single()
    if (error || !data) throw new Error(`${opts.label}: ${error?.message}`)
    return data
  }

  // Mark's open drafts — one incoming request each. Each picks a different vibe so the feed has variety.
  const markDraft = await insertOpenDraft({
    label: 'Mark draft 1',
    creator_id: markId,
    activity: 'Sunset walk along the harbour, then negronis at Cabana.',
    vibe: 'Casual first date',
    area: 'Harbourfront',
    time_window: 'Saturday late afternoon',
    created_at: daysAgo(1),
  })

  const markDraft2 = await insertOpenDraft({
    label: 'Mark draft 2',
    creator_id: markId,
    activity: 'Dig through records at Sonic Boom, then spicy miso ramen — drop in tonight.',
    vibe: 'Spontaneous tonight',
    area: 'Annex',
    time_window: 'Friday evening',
    created_at: daysAgo(2),
  })

  const markDraft3 = await insertOpenDraft({
    label: 'Mark draft 3',
    creator_id: markId,
    activity: 'Hand-pulled noodle class at Nella, dinner is what we make.',
    vibe: 'Thoughtful date',
    area: 'Little Italy',
    time_window: 'Thursday evening',
    created_at: daysAgo(3),
  })

  const markDraft4 = await insertOpenDraft({
    label: 'Mark draft 4',
    creator_id: markId,
    activity: 'Indie double feature at the Revue, then fries at Skyline.',
    vibe: 'Low-pressure meet',
    area: 'Roncesvalles',
    time_window: 'Sunday evening',
    created_at: daysAgo(4),
  })

  console.log('Creating feed drafts…')

  // Featured (newest) — Sophie
  const sophieRooftop = await insertOpenDraft({
    label: 'Sophie rooftop',
    creator_id: sophieId,
    activity: 'Rooftop cocktails at Lavelle, watch the city light up.',
    vibe: 'Flirty evening',
    area: 'King West',
    time_window: 'Friday after 8',
    created_at: new Date().toISOString(), // RIGHT NOW — "Posted today"
  })

  // Mark requests this — appears in Pending tab
  const priyaPottery = await insertOpenDraft({
    label: 'Priya pottery',
    creator_id: priyaId,
    activity: 'Wheel-throwing class at Clay Room, glaze something ugly.',
    vibe: 'Thoughtful date',
    area: 'Kensington Market',
    time_window: 'Saturday afternoon',
    created_at: daysAgo(1),
  })

  // Mark requests this — appears in Pending tab
  const elenaAGO = await insertOpenDraft({
    label: 'Elena AGO',
    creator_id: elenaId,
    activity: 'New Yayoi Kusama room at the AGO, dumplings at Mother after.',
    vibe: 'Thoughtful date',
    area: 'Downtown',
    time_window: 'Friday evening',
    created_at: daysAgo(2),
  })

  // Mark requests this — appears in Pending tab
  const irisRun = await insertOpenDraft({
    label: 'Iris run',
    creator_id: irisId,
    activity: 'Easy 5k along the Don Valley, breakfast tacos at Grand Electric.',
    vibe: 'Low-pressure meet',
    area: 'Riverdale',
    time_window: 'Saturday morning',
    created_at: daysAgo(3),
  })

  // Covers the Dress-up dinner vibe in the feed.
  await insertOpenDraft({
    label: 'Nora dress-up dinner',
    creator_id: noraId,
    activity: "Tasting menu at Alo, get dressed up — let's take it slow.",
    vibe: 'Dress-up dinner',
    area: 'Queen West',
    time_window: 'Saturday night',
    created_at: minutesAgo(90),
  })

  console.log('Creating incoming requests on Mark\'s drafts…')

  // One unique requester per Mark draft keeps accept flows independent.
  await supabase.from('draft_requests').insert([
    { draft_id: markDraft.id,  requester_id: sophieId, status: 'pending', created_at: daysAgo(1) },
    { draft_id: markDraft2.id, requester_id: priyaId,  status: 'pending', created_at: minutesAgo(180) },
    { draft_id: markDraft3.id, requester_id: noraId,   status: 'pending', created_at: minutesAgo(120) },
    { draft_id: markDraft4.id, requester_id: irisId,   status: 'pending', created_at: minutesAgo(45) },
  ])

  console.log('Creating Mark\'s outgoing requests…')

  // Mark → Sophie's rooftop (the featured card)
  await supabase.from('draft_requests').insert({
    draft_id: sophieRooftop.id,
    requester_id: markId,
    status: 'pending',
    created_at: minutesAgo(30),
  })

  // Mark → Elena's AGO exhibit
  await supabase.from('draft_requests').insert({
    draft_id: elenaAGO.id,
    requester_id: markId,
    status: 'pending',
    created_at: daysAgo(2),
  })

  // Mark → Iris's morning run
  await supabase.from('draft_requests').insert({
    draft_id: irisRun.id,
    requester_id: markId,
    status: 'pending',
    created_at: minutesAgo(60),
  })

  // Mark → Priya's pottery — round out the Pending tab to 4 varied items
  await supabase.from('draft_requests').insert({
    draft_id: priyaPottery.id,
    requester_id: markId,
    status: 'pending',
    created_at: minutesAgo(20),
  })

  console.log('Creating accepted match: Mark + Nora (jazz night)…')

  // Older closed draft for the accepted match — distinct activity/area from anything in the live feed
  const { data: noraJazz, error: oldErr } = await supabase
    .from('date_drafts')
    .insert({
      creator_id: noraId,
      activity: appendVibe('Jazz night at The Rex, late drinks at Reposado.', 'Flirty evening'),
      area: 'Entertainment District',
      time_window: 'Last Saturday',
      status: 'matched',
      created_at: daysAgo(10),
    })
    .select('id')
    .single()
  if (oldErr || !noraJazz) throw new Error(`Nora jazz draft: ${oldErr?.message}`)

  // Mark requested it → accepted
  const { data: acceptedReq, error: accReqErr } = await supabase
    .from('draft_requests')
    .insert({
      draft_id: noraJazz.id,
      requester_id: markId,
      status: 'accepted',
      created_at: daysAgo(7),
    })
    .select('id')
    .single()
  if (accReqErr || !acceptedReq) throw new Error(`Accepted request: ${accReqErr?.message}`)

  // Create the date plan
  const { data: datePlan, error: planErr } = await supabase
    .from('date_plans')
    .insert({
      draft_id: noraJazz.id,
      creator_id: noraId,       // Nora drafted it
      matched_user_id: markId,  // Mark said yes
      confirmed_venue: 'The Rex on Queen West',
      confirmed_date: daysAgo(1).slice(0, 10),
      confirmed_time: '9:00 PM',
      created_at: daysAgo(7),
    })
    .select('id')
    .single()
  if (planErr || !datePlan) throw new Error(`Date plan: ${planErr?.message}`)

  console.log(`  Date plan ID: ${datePlan.id}`)

  // Seed chat messages (alternating Nora / Mark)
  const chatMessages = [
    { sender_id: noraId, body: 'so down for this — the rex on saturdays is unreal', minutes: 7 * 24 * 60 - 10 },
    { sender_id: markId, body: 'agreed. who\'s on the bill that night, do you know?',   minutes: 7 * 24 * 60 - 8 },
    { sender_id: noraId, body: 'the swinging blackjacks i think? trio set',          minutes: 7 * 24 * 60 - 6 },
    { sender_id: markId, body: 'love them. want to grab a drink at reposado after?',  minutes: 7 * 24 * 60 - 4 },
    { sender_id: noraId, body: 'yes please. tequila flight on me',                   minutes: 7 * 24 * 60 - 2 },
    { sender_id: markId, body: 'deal. saturday 9 it is',                              minutes: 7 * 24 * 60 - 1 },
  ]

  await supabase.from('messages').insert(
    chatMessages.map(m => ({
      date_plan_id: datePlan.id,
      sender_id: m.sender_id,
      body: m.body,
      created_at: minutesAgo(m.minutes),
    }))
  )

  console.log('')
  console.log('✓ Seed complete!')
  console.log('')
  console.log('Demo login:')
  console.log('  Email:    seed.mark@datedraft.local')
  console.log('  Password: demo1234')
  console.log('')
  console.log(`Date plan for demo:  /dates/${datePlan.id}`)
}

seed().catch(err => {
  console.error('Seed failed:', err)
  process.exit(1)
})
