export const VIBES = [
  'Casual first date',
  'Flirty evening',
  'Thoughtful date',
  'Low-pressure meet',
  'Dress-up dinner',
  'Spontaneous tonight',
] as const

export type Vibe = typeof VIBES[number]

const TAG_PATTERN = /\s*⟦vibe:([^⟧]+)⟧\s*$/

export function appendVibe(activity: string, vibe: Vibe): string {
  return `${activity.trim()} ⟦vibe:${vibe}⟧`
}

export function extractVibe(activity: string): Vibe | null {
  const match = activity.match(TAG_PATTERN)
  if (!match) return null
  const candidate = match[1]
  return (VIBES as readonly string[]).includes(candidate) ? (candidate as Vibe) : null
}

export function displayActivity(activity: string): string {
  return activity.replace(TAG_PATTERN, '').trim()
}
