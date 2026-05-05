export interface User {
  id: string
  email: string
  first_name: string
  age: number
  created_at: string
}

export interface DateDraft {
  id: string
  creator_id: string
  activity: string
  area: string
  time_window: string
  status: 'open' | 'matched' | 'expired'
  expires_at: string
  created_at: string
}

export interface DraftWithCreator extends DateDraft {
  first_name: string
  age: number
}

export interface DraftRequest {
  id: string
  draft_id: string
  requester_id: string
  status: 'pending' | 'accepted' | 'expired'
  created_at: string
}

export interface DatePlan {
  id: string
  draft_id: string
  creator_id: string
  matched_user_id: string
  confirmed_venue: string | null
  confirmed_venue_address: string | null
  confirmed_google_place_id: string | null
  confirmed_latitude: number | null
  confirmed_longitude: number | null
  confirmed_date: string | null
  confirmed_time: string | null
  created_at: string
}

export interface Message {
  id: string
  date_plan_id: string
  sender_id: string
  body: string
  created_at: string
}

export interface IncomingRequest {
  id: string
  draft_id: string
  draft_activity: string
  requester_id: string
  requester_name: string
  requester_age: number
  created_at: string
}

export interface OutgoingRequest {
  id: string
  draft_id: string
  draft_activity: string
  draft_area: string
  draft_time_window: string
  creator_name: string
  creator_age: number
  status: 'pending'
  created_at: string
}

export interface AcceptedPlan {
  plan_id: string
  draft_activity: string
  draft_area: string
  draft_time_window: string
  other_name: string
  other_age: number
  created_at: string
}

export interface DatePlanDetail {
  id: string
  draft_id: string
  draft_activity: string
  draft_area: string
  draft_time_window: string
  creator_id: string
  creator_name: string
  creator_age: number
  matched_user_id: string
  matched_user_name: string
  matched_user_age: number
  confirmed_venue: string | null
  confirmed_venue_address: string | null
  confirmed_google_place_id: string | null
  confirmed_latitude: number | null
  confirmed_longitude: number | null
  confirmed_date: string | null
  confirmed_time: string | null
  created_at: string
}
