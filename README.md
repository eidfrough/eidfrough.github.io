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
All text is in `src/i18n.js`. The "How to use this interface" animation is `src/Guide.jsx`, and its captions are `g1` to `g6`. The eligibility logic is in `src/logic.js`.

## Privacy
A student's answers stay in their own browser. There is no account or advertising.

## Usage numbers

`src/count.js` sends one anonymous request a day from each device to GoatCounter (site `scholarai-af`): `new`, `back` or `details`. Answers, searches and scholarship names are never sent. The owner's dashboard is `public/stats/index.html`, a separate page that students never download. It reads the numbers with a GoatCounter API key that stays in the owner's browser. In that browser only, the app shows an "Open my dashboard" link under the header. Everyone sees a small "For the site owner" link in the footer; without the key it shows only the setup steps.
