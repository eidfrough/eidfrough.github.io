# ScholarAI

Check scholarship rules, organise evidence and write applications in your own words.
Live at https://eidfrough.github.io/scholarai/

## Run it
Needs Node.js 20 or newer.

    npm install
    npm run dev

## Publish a change
1. Edit the source on this branch (`scholarai-source`).
2. Run `npm run build`.
3. Replace the contents of the `scholarai/` folder on the `main` branch with the contents of `dist/`.

## Add or update a scholarship
Edit `src/data/scholarships.js`. Read the funder's own page first, record only what it says, list anything you could not confirm under `unconfirmed`, and update `checked`. "No AI rule found" never means that AI is allowed.

## How it works
- React and Vite, built to static files. There is no server, account, database, analytics or AI service.
- Work is saved in the visitor's browser (`localStorage`), with a backup file they can download and restore.
- The writing checks in `src/lib/logic.js` are simple rules.

Accounts, syncing between devices and AI coaching would need a backend. Never put an API key in this code, because everything here is public.
