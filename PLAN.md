# WoW (Words of Wisdom): Implementation Plan

A private, mobile-first, comic-style journal. Write a thought, hit submit, and it lands on the calendar.

## 1. What it does

| Feature | Behaviour |
|---|---|
| Add | Tap the centre button, type, submit. Date and time are captured automatically. |
| Media | Optionally attach photos and/or one video. Compressed on the phone before upload. |
| Calendar | The home screen. A month grid where days with entries stand out. Tap a day to read it. |
| Edit | Change the text, the date, the time, or the media of any entry. |
| Delete | Removes the entry and its files, so storage is freed. Asks first. |
| Pattern lock | Drawing a W across a grid of dots opens the app, so nobody with the link can read or write entries. |

Not included: multiple users, public sharing, search, offline mode.

## 2. Screens

**Home (calendar)**

```
┌──────────────────────────┐
│  WORDS OF WISDOM         │
│  ‹   DECEMBER 2026   ›   │
│  M  T  W  T  F  S  S     │
│     1  2  3  4  5  6     │
│  7 [8] 9 10 11 [12]13    │  [ ] = day has entries
│ 14 15 (16)17 18 19 20    │  ( ) = today
│ ...                      │
├──────────────────────────┤
│  WED 16 DEC              │
│  ╭────────────────────╮  │
│  │ "Slow is smooth."  │  │  entries as speech bubbles
│  ╰─v──────────────────╯  │
│   9:42 PM          edit  │
│          ╔═════╗         │
│          ║  +  ║         │  fixed, bottom centre
│          ╚═════╝         │
└──────────────────────────┘
```

- Swipe or use the arrows to change month. Tapping the month name returns to today.
- Days with entries become coloured comic panels; days with a photo show its thumbnail.
- The selected day's entries sit directly below the grid, so there is no page change.

**Add / edit sheet**: slides up from the bottom with a large text box, photo and video
buttons, a date/time chip (pre-filled with now, tap to change), and a submit button.

**Lock screen**: a 3x3 dot pad; draw the W. Shown once per device and remembered for 90 days.

## 3. Comic look

- Thick black ink outlines, hard offset shadows, halftone dots, slightly tilted panels.
- Newsprint background with a small set of flat colours: red, yellow, blue, ink black.
- Chunky comic lettering for headings; a plain, readable font for the entries themselves.
- The add button is a starburst: it squashes when pressed and bursts open into the sheet.
- Saving triggers a short "POW!" burst. Animations are CSS only and respect the phone's
  reduced-motion setting.

**Mobile details:** designed at 360-430 px first, tap targets of at least 44 px, safe-area
padding for notched phones, no input zoom on iPhone, and installable to the home screen.
On desktop, the calendar and the day's entries sit side by side.

## 4. Tech

- Next.js (App Router, TypeScript) and Tailwind CSS
- Supabase Postgres for entries, Supabase Storage for media
- Canvas API for photo compression, Mediabunny (WebCodecs) for video compression
- Vercel free tier for hosting

**Access:** the browser never receives a Supabase key. Next.js server code checks the
session, then talks to Supabase. Media uploads go straight from the phone to Supabase using
short-lived signed URLs, which avoids Vercel's request size limit.

## 5. Database

```sql
entries
  id          uuid primary key
  body        text not null
  entry_at    timestamptz not null   -- shown on the calendar, editable
  created_at  timestamptz not null   -- original time, never changes
  updated_at  timestamptz not null

media
  id          uuid primary key
  entry_id    uuid references entries on delete cascade
  kind        text                   -- 'image' | 'video'
  path        text                   -- file in storage
  thumb_path  text                   -- small preview
  width, height, bytes  int
  duration_s  numeric                -- video only
```

- Index on `entry_at`, so each month loads with one small query.
- Row Level Security on with no public policies; the storage bucket is private.
- Times are stored in UTC and placed on the calendar using the phone's timezone.

## 6. Keeping storage small

| Type | Processing | Target size |
|---|---|---|
| Text | Stored as is | Under 1 KB |
| Photo | Max 1280 px, WebP, quality stepped down until it fits | 150 KB or less |
| Preview | 240 px WebP, used in the calendar and lists | About 10 KB |
| Video | 480p, H.264 MP4, about 750 kbps with sound, max 30 seconds | About 2.8 MB |

The free tier includes 1 GB of file storage. That is roughly **6,000 photos or 370 full-length
videos**. Text is effectively unlimited.

- Originals are never uploaded, and location data in photos is stripped by the conversion.
- Full photos and videos load only when opened, which protects the monthly bandwidth limit.
- Limit per entry: 4 photos and 1 video.
- If a phone's browser cannot compress video, the app accepts the original only when it is
  under 5 MB, and otherwise explains why it was refused.

## 7. Build order

1. **Setup**: create the project, `.env` template, fonts, colours, comic base styles.
2. **Database**: `supabase/schema.sql` with tables, security rules and bucket.
3. **Pattern lock**: login screen, signed cookie, limit on wrong attempts.
4. **Calendar**: month grid, navigation, day selection, entry list, empty states.
5. **Add, edit, delete**: the sheet, date/time editing, the centre button.
6. **Media**: compression, upload with progress, previews, viewer, file cleanup.
7. **Polish**: animations, home-screen install, loading and error states.
8. **Testing**: full flow in a real browser at phone and desktop sizes, including bad
   network, very long text, and entries near midnight.
9. **Deploy**: Vercel, plus a daily ping, because free Supabase projects pause after about a
   week without activity.

## 8. What you need to provide

1. Create a free project at supabase.com.
2. Create `.env` in this folder:

```
SUPABASE_URL=https://xxxx.supabase.co
SUPABASE_SECRET_KEY=        # Project Settings > API Keys > secret key
APP_PATTERN=                # leave empty for the W shape
SESSION_SECRET=             # leave empty, it will be generated during setup
```

3. When `supabase/schema.sql` is ready, paste it into the Supabase SQL Editor and run it once.

Never commit `.env` or share the secret key: it has full access to the database.
