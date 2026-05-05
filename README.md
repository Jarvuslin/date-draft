# Date Draft

A demo prototype for a dating app where users post specific date plans, and the plan is the match.

## Prerequisites

- Node.js 18+
- A Supabase project
- Optional: a Google Places API key for venue autocomplete

## Setup

1. Install dependencies:

```bash
npm install
```

2. Configure environment:

```bash
cp .env.local.example .env.local
```

Fill in `.env.local` with your Supabase credentials. `SUPABASE_SERVICE_ROLE_KEY` is only required for the seed script. `GOOGLE_PLACES_API_KEY` is only required for place autocomplete/details.

3. Apply the database schema:

Run the SQL files in `supabase/migrations/` in numeric order from the Supabase SQL Editor:

```text
001_initial.sql
002_add_confirmed_date.sql
003_confirmed_time_as_time.sql
004_add_confirmed_place_details.sql
```

4. Seed the database:

```bash
npm run seed
```

This creates demo users and populates the feed, inbox, requests, accepted dates, and chat.

Demo login:

```text
Email: seed.mark@datedraft.local
Password: demo1234
```

5. Start the dev server:

```bash
npm run dev
```

Open `http://localhost:3000`.

## Included Assets

- App media used at runtime lives in `public/`, including the Date Draft logo and phone frame PNG.
- Reference screenshots live in `screen-shot-reference/`.
- Supabase schema migrations live in `supabase/migrations/`.

## Tech Stack

- Next.js 14 App Router
- TypeScript
- Tailwind CSS
- Supabase Auth, Postgres, and Realtime
- Google Places API for venue lookup
