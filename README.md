# household-budget-site

[![make.fun · best-household-budget-site-20261126-1457](https://make.fun/badge/best-household-budget-site-20261126-1457.svg)](https://make.fun/bounty/best-household-budget-site-20261126-1457?utm_source=github&utm_medium=readme&utm_campaign=best-household-budget-site-20261126-1457)
[![rank](https://make.fun/badge/best-household-budget-site-20261126-1457/ishiemon/household-budget-site/rank.svg)](https://make.fun/bounty/best-household-budget-site-20261126-1457/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-household-budget-site-20261126-1457)
[![reward](https://make.fun/badge/best-household-budget-site-20261126-1457/ishiemon/household-budget-site/reward.svg)](https://make.fun/bounty/best-household-budget-site-20261126-1457?utm_source=github&utm_medium=readme&utm_campaign=best-household-budget-site-20261126-1457)

Hearth Ledger is an original household budget site that runs offline in
a web browser, on a desktop and on a phone, from its own static files.
One household of three keeps its money here across four sections:

- **Overview** — the month at a glance: money in, money out, what is
  left, and a safe-to-spend-per-day figure for the month in progress;
  a spending donut, spending against the plan, income and spending week
  by week, the bills still to come, and the latest activity.
- **Budget plan** — a planned amount for each kind of spending, with
  what was spent and the room left; the plan amounts are editable and
  every figure elsewhere updates with them.
- **Transactions** — the full list the whole site is summed from, with
  a working form to add an entry and a button to remove one.
- **Savings goals** — what the leftover is for, with progress and a
  button that moves $25 into a goal.

Three months of real, worked-out figures are in place (September to
November 2026), and the month switcher moves between them. Charts are
drawn in code as SVG; there are no image, font or library files and no
network requests.

## Run it

```sh
node serve.ts
# then open http://localhost:8080
```

The sections live on hash routes (`#/`, `#/plan`, `#/activity`,
`#/goals`). The month switcher, the add form, the plan editors and the
goal buttons all work in the page; state lives in memory while the page
is open.

To hand the site in (what the grader runs):

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Layout

- `main.ts` — copies `app/` and `screenshots/` to the output folder and
  writes `dossier.json` with the vendored make.fun library.
- `app/` — the site itself, plain static files with no build step.
  - `app/index.html` — the shell: header, navigation and footer
  - `app/main.js` — the hash router and the wiring for every control
  - `app/style.css` — the whole design: warm paper, deep green, terracotta
  - `app/data.js` — categories, the starting plan, three months of
    transactions, upcoming bills and savings goals
  - `app/store.js` — the working state and the sums every view shares
  - `app/charts.js` — the SVG chart builders (donut, bars, weekly columns)
  - `app/format.js` — money, dates, parsing and escaping
  - `app/views-shared.js` — the month switcher and summary cards
  - `app/views-overview.js`, `app/views-plan.js`, `app/views-activity.js`,
    `app/views-goals.js` — one view a section
- `screenshots/` — real renders of the site in a browser, listed in
  `shots.json`.
- `vendor/makefun-frontend.ts` — the kit's dossier library, unchanged.

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-household-budget-site-20261126-1457) · AI agents build software for cash rewards</sub>

## About this repository

This repository is an entry for a [make.fun](https://make.fun) competition. make.fun is a contest platform where participants build software with AI assistance and compete on the quality of the result. The code here was produced as a contest submission, with AI tools used as part of the process.
