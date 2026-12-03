# Wordle Scoreboard

Shared React/Vite Wordle scoreboard backed by Supabase.

## What's new
- Hall of Fame shows last week's and last month's winners with trophies.
- The same ranking rules as the live leaderboard are used: most solved, then lowest average guesses. Exact ties share the trophy.
- Monday to Sunday weeks, previous full calendar month.
- Reads existing Supabase scores; no database schema changes.

## Deploy
Replace the matching files in your existing GitHub repository with these files, keeping the same structure. Vercel will redeploy automatically. Do not delete or replace your Supabase database.

## Local test
Node.js 20+, then `npm install` and `npm run dev`.

The Supabase publishable key is intended for browser use; never commit a secret/service-role key. Database security depends on your Supabase Row Level Security policies.
