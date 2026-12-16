# Words of Wisdom

A private, comic-style diary. The calendar is the home screen; the red starburst adds an entry.

## Set up (once)

1. Create a free project at [supabase.com](https://supabase.com).
2. In Supabase, open **SQL Editor**, paste all of `supabase/schema.sql`, and press **Run**.
3. Copy `.env.example` to `.env` and fill it in:
   - `SUPABASE_URL`: Project Settings > Data API
   - `SUPABASE_SECRET_KEY`: Project Settings > API Keys > secret key
4. Run it:

```bash
npm install
npm run dev
```

Open http://localhost:3000 and draw a **W** across the dots to unlock.

```
●  ·  ●      start top left, go down to the bottom left,
●  ●  ●      up to the centre, down to the bottom right,
●  ·  ●      then up to the top right
```

To use another shape, set `APP_PATTERN` in `.env` (dots are numbered 1-9, row by row).
A W is easy to guess for an app with this name, so change it if the entries are private.

## Put it on your phone

1. Push this folder to a private GitHub repository (`.env` is ignored by git).
2. Import the repository at [vercel.com](https://vercel.com) and add the same variables
   under **Environment Variables**.
3. Open the Vercel address on your phone, then use **Add to Home Screen**.

`vercel.json` pings the database daily so the free Supabase project is not paused.

## Limits

- Per entry: 5000 letters, 4 photos, 1 video (first 30 seconds).
- Photos are shrunk to about 150 KB or less; videos to 480p, about 2.8 MB for 30 seconds.
- 5 wrong shapes lock that device's connection for 15 minutes.
- Changing `APP_PATTERN` signs out every device.

## Commands

```bash
npm test          # unit tests
npm run typecheck
npm run build
```
