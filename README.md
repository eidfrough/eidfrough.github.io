# ScholarAI

Helps students, especially from Afghanistan, find scholarships and see whether they are eligible. English and Dari.
Live at https://eidfrough.github.io/scholarai/

## Update the scholarships each cycle (no coding needed)
1. On GitHub, open `scholarai/data/scholarships.json` on the `main` branch and press the pencil.
2. Find the scholarship by name. Change `cycles`, for example:
   `"cycles": [{ "intake": "2028/29", "opens": "2028-01-10", "closes": "2028-02-20" }]`
   Dates are always year-month-day. "Open", "Opening soon", "Closed" and the days left are worked out from these dates.
3. Change `checked` for that scholarship and `updated` at the top, then commit. The site updates in a minute or two.
4. Copy the same file to `public/data/` on the `scholarai-source` branch, or the next build will bring back the old list.

## What updates by itself
- Open, opening soon, closed and days left come from the saved dates.
- When a round ends, the app works out the next one from the same dates a year later. It says "Usually opens", "Usually open now" or "Next: about ...", never "Open now", until the real dates are saved. This repeats every year.
- `from: "02"` in a cycle means it usually opens in February. `once: true` on a scholarship means it does not repeat. A cycle with only `intake` means open, closing date not given; it counts as open for 45 days after `checked`.

## Free daily check (GitHub Actions, no AI, no cost)
- `.github/workflows/scholarai-check.yml` on `main` runs `tools/check.mjs` every day. It reads each official page and saves a new round only when one clear date fits the usual time of year, or a later closing date when the page says "extended". Such rounds have `auto: true`, and the app tells students to confirm them.
- Unclear dates are ignored. The app then keeps showing the usual months. Nobody is notified and nothing needs doing.
- `tools/pages.json` gives a better page to read when the main link does not show dates.

## Checking the list
- `node tools/due.mjs` lists what to check now, most urgent first.
- `node tools/validate.mjs old.json new.json` refuses unsafe changes (wrong dates, removed or new entries, changed visa warnings, links to another site). Run it before every commit of the list.

If the site shows "The list did not load", the file has a typing mistake (often a missing comma). Undo the commit.

## What the fields mean
- `levels`: H high school, B bachelor's, M master's, P PhD, L language course
- `fund`: full, partial, tuition, varies
- `expected: true` inside a cycle: these are the usual dates, not announced yet. Remove it when the official dates are out
- `natOk`: countries we have confirmed even when the full list is not known. `liveHome`: the student must live in one of the listed countries
- `state` (only when there are no `cycles`): rolling, varies, unknown
- `nat`: "all", or `only` / `not` with country codes. `othersAsk` or `ask` shows "Check first" when the list is not fully confirmed
- `age`: lowest and highest age for each level. `grade`: `pct` (out of 100) or `gpa` (out of 4). `work`: years
- `live`: countries the student must live in. `women`, `refugee`, `afghan`: true when it applies
- `apply`: online, embassy, admission, nomination
- `src`: "official" if read on the funder's site, "reported" if it came from another site
- `visa` at the top: warnings by host country and nationality. Review these often

Add only what the official page says. Leave a rule out if you cannot confirm it.

## Change the design
Node.js 20 or newer: `npm install`, `npm run dev`, then `npm run build`. Replace the `scholarai/` folder on `main` with the contents of `dist/`.
All text is in `src/i18n.js`. The "How to use this interface" animation is `src/Guide.jsx`, and its captions are `g1` to `g7`. The eligibility logic is in `src/logic.js`.

## The phone app
`src/Install.jsx` is the "App" button on phones. `public/app.webmanifest` holds the app's name and colours, and `public/icons/` its icon. The app is this same site, so it updates with it. No store, account or fee. A link that ends in `?app` (or `?app=fa`) opens the "Add to my phone" window by itself.

## My letter
`src/letter/` is the page that helps a student write a motivation letter. It is a separate file that is downloaded only when somebody opens it, and everything except the "Write my letter" and "Improve it" buttons works without any service.
- `rules.js`: what each funder asks for, its rule about AI, and the official page it was read on. Add a scholarship only after reading its official page, and update `SEEN`. If a scholarship asks for a letter only in its form, add its id to `LETTER_IN_FORM` in `src/App.jsx` too. The list of countries where each AI service is offered is at the end.
- `review.js`: the letter check. It looks only at words, on the student's device, and gives a reason for every point. There is no score.
- `LetterGuide.jsx`: the animation "How to use this feature". Captions are `f1` to `f10` in `texts.js`; `src/Guide.jsx` plays it.
- `voice.jsx`: speaking instead of typing, with the browser's own speech tool (Chrome, Edge, Safari). Free, no key. Browsers have Persian, not Dari on its own.
- `translate.js`: numbers the Dari answers for Google Translate and puts the English back in place. The student copies and pastes; the site calls no translation service.
- The instruction that turns a spoken story into a letter is `instruction()` in `Letter.jsx`.
- `texts.js`: all its words in English and Dari. `Letter.jsx`: the page.
- `api.js`: calls the letter service described below, only after the student agrees and presses a button.
- Answers and letters are saved only in the student's browser (`scholarai:letter`). Nothing is sent until the student agrees. Scholarships that forbid AI have no AI button.

## The letter service
`worker/` is a small free Cloudflare Worker (`https://letter.scholarai-af.workers.dev`) that turns answers into a letter with Cloudflare Workers AI. `core.js` has the instructions to the AI; `worker.js` has the limits.
- Limits: one letter and three improvements for each device a day, more for a shared connection, and a daily limit for the whole site. They are the constants `YOU`, `NET` and `BUDGET`.
- Cost: none. It runs on the Workers Free plan with no payment method. When the free daily amount is used up it stops until the next day; it cannot create a bill unless somebody upgrades the plan.
- Privacy: it stores no answers and no letters, and its logs are off. It keeps only anonymous counters, with codes that change every day, and deletes them after the day. Long numbers and e-mail addresses are removed before the AI sees the text.
- It answers only requests from this site, and refuses the scholarships that forbid AI.
- To switch it off: in the Cloudflare dashboard, open Workers, choose `letter`, and delete it. The rest of the site keeps working.

## Privacy
A student's answers stay in their own browser. The only exception is the letter service: after the student agrees, the answers for one letter pass through it to the AI and are not stored. There is no account or advertising.

## Usage numbers

`src/count.js` sends one anonymous request a day from each device to GoatCounter (site `scholarai-af`): `new`, `back` or `details`. Answers, searches and scholarship names are never sent. The owner's dashboard is `public/stats/index.html`, a separate page that students never download. It reads the numbers with a GoatCounter API key that stays in the owner's browser. In that browser only, the app shows an "Open my dashboard" link under the header. Nobody else sees a link to it; without the key that page shows only the setup steps.

## Speed
- The list shows its first ten rows at once and the rest a moment later (`Rows` in `App.jsx`). Finished dates and country names are kept, not made again.
- `src/fonts/` holds Manrope and Vazirmatn (SIL Open Font License 1.1) cut down to the letters the site uses. A letter that is not in them shows in the phone's own font.

## Pages for Google
Google cannot see the addresses with `#` as separate pages. So `tools/search-pages.mjs` makes one plain page for every scholarship and some list pages, in English (`en/`) and Dari (`fa/`), and `sitemap.xml`. `npm run build` runs it, and the free daily check runs it again so the dates stay correct. It only writes in those places and never changes the app. `robots.txt` in the main folder of the website tells search engines where the site map is.
