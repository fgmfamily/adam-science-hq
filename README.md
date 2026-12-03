# Adam's Science HQ (website version)

What each file is for:
- `index.html` — the whole app (P3, P4, P5 chapters, quizzes, notes, points). Never rename it: GitHub Pages opens this file first.
- `config.js` — the ONLY file you edit. Holds your Supabase address and public key (see the setup guide).
- `cloud.js` — the login + online-saving code (talks to Supabase). No need to open it.
- `sapimg.js` — the pictures for the SAP worksheet questions (one big file).
- `img/` — 452 chapter pictures. Keep the folder name `img`.
- `schema.sql` — paste into Supabase once. It creates the progress table and makes it private to each login.
- `README.md` — this note.

Safety notes:
- The "anon public" key in `config.js` is meant to be public. The rules in `schema.sql` are what protect the data.
- NEVER put the Supabase "service_role" key anywhere in these files.
- Progress is saved on the device AND in Supabase. If two devices are used at the same time, the one saved last wins.
