# Sallitna (سلّتنا) — project rules for Claude

## What this app is
A shared family grocery list. Arabic-first, add items by voice in dialect
(Saudi first, then Emirati/Kuwaiti/Egyptian/Levantine, plus Fusha/other). One list per household, live sync,
"I'm at the store" shopper mode, helpers (driver/maid) see the list in their language.

## About me
I'm a product designer, not a developer.
- Explain what you're about to do in simple words before any big change.
- Ask me before installing a new library or changing the project structure.
- Keep changes small. One feature per session.
- When done, tell me exactly how to test it on my phone.

## Folders
- `frontend/mobile` — the Expo app (run Expo/npm commands for the app here)
- `frontend/dashboard` — the admin website (uses the same public keys from `frontend/mobile/.env`)
- `backend/supabase` — migrations, security tests, seed data (run Supabase CLI commands from `backend/`)
- Shortcuts in the top-level `package.json`: `npm run app | dashboard | db:push | db:test | typecheck`
  (+ `db:push:test | db:test:test | functions:deploy | functions:deploy:test` for the test copy)
- Releasing (test copy → live, instant updates vs store versions): see `RELEASING.md`

## Stack
- Expo (current SDK) + TypeScript + expo-router
- Supabase: Postgres, Auth (email OTP — 6-digit code sent through Resend from sallitna.online), Realtime, Storage, Edge Functions
- npm as package manager

## Design (match the screens in /design)
- Arabic-first, RTL. Helpers may use English/Hindi (LTR).
  Never hardcode left/right — use start/end.
- Fonts: Readex Pro (Arabic + Latin), Noto Sans Devanagari (Hindi)
- Colors:
  ground #F6F4EF · surface #FFFFFF · ink #1D1B18 · muted #615C53
  line #E6E1D6 · accent #0E7A42 (the green of the app icon) · accent-tint #DDF1E3 · on-accent #FFFFFF
  (text on the green accent is white, never dark ink)
  success #2E7A4E · info #2F5D8A · danger #9B2C1F
- Radius: cards 26 (big list cards 36), buttons/pills 999. Touch targets at least 44px.
- Keep all colors/fonts/spacing in one theme file. No random values.
- All UI text goes in i18n files (ar, en, hi). No hardcoded strings.
- Text shown inside a list never hard-codes «العيلة» / «البيت» / «family»: use `{{group}}` («بلّغ {{group}}» →
  العيلة / صحابك / زمايلك / الكل) or `{{members}}`, or neutral words («القائمة»), so it fits every list type.
  (Only screens before a list exists — welcome, name your list, join — speak generally.)

## Security rules — never break these
- No API keys or secrets inside the app. Secrets live only in
  Supabase Edge Function environment variables.
- Every database table has Row Level Security: members can only
  read/write their own household's data.
- Never commit .env files.

## Working rules
- Plan first, show me the plan, then code.
- Don't touch working code that isn't part of the current task.
- At the end of every session, update PROGRESS.md with:
  what's done, what's next, known issues.

## Release workflow — never skip this
This app is live on the App Store. Every change follows this order, without exception:

1. Build and test locally first (development build on my phone). Never skip local testing.
2. Once I confirm a change works, bump the iOS buildNumber in app.json.
3. Commit the change to git with a clear message.
4. Run `eas build --platform ios --profile production` then `eas submit --platform ios`.
5. Tell me explicitly: "This build is now ready in TestFlight. Please test it there before we submit it for App Store review."
6. NEVER submit a build for App Store review (the "Submit for Review" step in App Store Connect) unless I explicitly say the TestFlight version is approved and ready to go live. That step is always my decision, never automatic.
7. If I ask for several small changes in a row, batch them into one TestFlight build instead of building after every single change, unless I say otherwise.

## Target data model
households, members (role: owner/member/helper, view_language, dialect),
items (qty, unit, status: open/in_cart/bought/not_found/removed,
added_by, added_via, claimed_by, trip_id), catalog + aliases (dialect
synonyms), trips, questions (shopper ↔ family), item_events (activity +
undo), voice_jobs (transcript, parse result, corrections).
