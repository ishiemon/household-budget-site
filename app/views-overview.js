// Overview: the month at a glance. Headline figures, sleek month-over-month
// delta strip, calculated insights, spending breakdown (donut and top
// categories), plan tracking (bars), weekly cash flow, upcoming bills with
// coverage indicator, and latest activity.

import { CURRENT_MONTH, TODAY, UPCOMING_BILLS, categoryById } from './data.js';
import { donutChart, budgetBars, weeklyChart, progressBar } from './charts.js';
import { esc, money, monthLabel, percent, percent1, prettyDate, shortMonthName, signedMoney, signedPercentDelta, signedPoints } from './format.js';
import { categoryRows, daysInMonth, monthComparison, monthTotals, monthTransactions, previousMonth, totalBudget, weeklyFlow } from './store.js';
import { pageHead, statCard } from './views-shared.js';

function insightCard({ eyebrow, pillText, pillTone, value, note, tone }) {
  return `<article class="insight ${tone}">
    <div class="insight-head">
      <span class="insight-eyebrow">${eyebrow}</span>
      <span class="insight-pill ${pillTone}">${pillText}</span>
    </div>
    <p class="insight-value">${value}</p>
    <p class="insight-note">${note}</p>
  </article>`;
}

function buildComparisonStrip(month) {
  const cmp = monthComparison(month);
  if (!cmp.prev) {
    return `<section class="mom-strip baseline" aria-label="Comparison to previous month">
      <span class="mom-title">Baseline month</span>
      <div class="mom-grid">
        <div class="mom-item"><span class="mom-label">Income</span><span class="mom-pill neutral">${money(cmp.current.income)}</span></div>
        <div class="mom-item"><span class="mom-label">Spending</span><span class="mom-pill neutral">${money(cmp.current.spent)}</span></div>
        <div class="mom-item"><span class="mom-label">Saved</span><span class="mom-pill neutral">${money(cmp.current.left)}</span></div>
      </div>
    </section>`;
  }

  const prevName = shortMonthName(cmp.prev);
  const metrics = [
    { label: 'Income', cur: cmp.current.income, prev: cmp.previous.income, delta: cmp.deltas.income, higherIsGood: true },
    { label: 'Spending', cur: cmp.current.spent, prev: cmp.previous.spent, delta: cmp.deltas.spent, higherIsGood: false },
    { label: 'Saved', cur: cmp.current.left, prev: cmp.previous.left, delta: cmp.deltas.left, higherIsGood: true },
  ];

  const itemsHtml = metrics.map((m) => {
    const sign = m.delta > 0 ? '+' : m.delta < 0 ? '-' : '';
    const absText = money(Math.abs(m.delta));
    const pctText = signedPercentDelta(m.cur, m.prev);
    const deltaLabel = m.delta === 0
      ? '$0'
      : `${sign}${absText}${pctText ? ` (${pctText})` : ''}`;
    let pillTone = 'neutral';
    if (m.delta !== 0) {
      const favorable = m.higherIsGood ? m.delta > 0 : m.delta < 0;
      pillTone = favorable ? 'up-good' : 'down-warn';
    }
    return `<div class="mom-item">
      <span class="mom-label">${m.label}</span>
      <span class="mom-pill ${pillTone}">${deltaLabel}</span>
      <span class="mom-prev">${prevName} ${money(m.prev)}</span>
    </div>`;
  }).join('');

  return `<section class="mom-strip" aria-label="Comparison to previous month">
    <span class="mom-title">vs ${monthLabel(cmp.prev)}</span>
    <div class="mom-grid">${itemsHtml}</div>
  </section>`;
}

function buildInsights(month, totals, rows, inProgress) {
  const savingsRate = totals.income > 0 ? totals.left / totals.income : 0;
  const prev = previousMonth(month);
  let ratePillText = 'First month';
  let ratePillTone = 'neutral';
  let rateNote = `${money(totals.left)} kept of ${money(totals.income)} in`;
  if (prev) {
    const prevTotals = monthTotals(prev);
    const prevRate = prevTotals.income > 0 ? prevTotals.left / prevTotals.income : 0;
    const rateDelta = savingsRate - prevRate;
    const prevName = shortMonthName(prev);
    ratePillText = `${signedPoints(rateDelta)} vs ${prevName}`;
    ratePillTone = rateDelta >= 0 ? 'up-good' : 'down-warn';
    rateNote = `${money(totals.left)} kept of ${money(totals.income)} · ${prevName} was ${percent1(prevRate)}`;
  }

  const savingsCard = insightCard({
    eyebrow: 'Savings rate',
    pillText: ratePillText,
    pillTone: ratePillTone,
    value: percent1(savingsRate),
    note: rateNote,
    tone: savingsRate >= 0 ? 'good' : 'warn',
  });

  const overRows = rows
    .filter((r) => r.spent > r.budget)
    .sort((a, b) => (b.spent - b.budget) - (a.spent - a.budget));

  let budgetCard;
  if (overRows.length > 0) {
    const top = overRows[0];
    const overrun = top.spent - top.budget;
    budgetCard = insightCard({
      eyebrow: 'Largest overrun',
      pillText: `${overRows.length} over plan`,
      pillTone: 'down-warn',
      value: `${top.category.label} · +${money(overrun)}`,
      note: `${money(top.spent)} spent on a ${money(top.budget)} plan (${percent(top.budget > 0 ? top.spent / top.budget : 0)})`,
      tone: 'warn',
    });
  } else {
    const funded = rows.filter((r) => r.budget > 0);
    const tightest = funded.slice().sort((a, b) => (b.spent / b.budget) - (a.spent / a.budget))[0];
    const smallestRoom = funded.slice().sort((a, b) => (a.budget - a.spent) - (b.budget - b.spent))[0];
    const extraRoom = smallestRoom && smallestRoom.category.id !== tightest.category.id
      ? ` · ${smallestRoom.category.label} ${money(smallestRoom.budget - smallestRoom.spent)} left`
      : '';
    budgetCard = insightCard({
      eyebrow: 'Budget watch',
      pillText: `All ${rows.length} on plan`,
      pillTone: 'up-good',
      value: tightest ? `${tightest.category.label} · ${percent(tightest.spent / tightest.budget)}` : 'On track',
      note: tightest ? `${money(tightest.budget - tightest.spent)} left of ${money(tightest.budget)}${extraRoom}` : 'No spending recorded yet',
      tone: 'good',
    });
  }

  let billCard;
  if (inProgress && UPCOMING_BILLS.length > 0) {
    const biggestBill = UPCOMING_BILLS.slice().sort((a, b) => b.amount - a.amount)[0];
    const billsTotal = UPCOMING_BILLS.reduce((sum, b) => sum + b.amount, 0);
    billCard = insightCard({
      eyebrow: 'Largest upcoming bill',
      pillText: `Due ${prettyDate(biggestBill.date)}`,
      pillTone: 'accent',
      value: money(biggestBill.amount),
      note: `${esc(biggestBill.label)} · ${money(billsTotal)} across ${UPCOMING_BILLS.length} bills`,
      tone: 'accent',
    });
  } else {
    const expenses = monthTransactions(month).filter((t) => t.amount < 0);
    const nonHousing = expenses.filter((t) => t.category !== 'housing');
    const pool = nonHousing.length > 0 ? nonHousing : expenses;
    const topTxn = pool.slice().sort((a, b) => a.amount - b.amount)[0];
    billCard = insightCard({
      eyebrow: nonHousing.length > 0 ? 'Largest non-rent expense' : 'Largest expense',
      pillText: topTxn ? prettyDate(topTxn.date) : 'No expenses',
      pillTone: 'accent',
      value: topTxn ? money(-topTxn.amount) : '$0',
      note: topTxn ? `${esc(topTxn.label)} · ${categoryById(topTxn.category).label}` : 'No spending recorded in this month',
      tone: 'accent',
    });
  }

  return [savingsCard, budgetCard, billCard].join('\n');
}

function buildTopCategoriesCard(rows, totalSpent, prevMonth) {
  const topRows = rows.filter((r) => r.spent > 0).slice(0, 5);
  if (!topRows.length) {
    return `<div class="card top-categories-card">
      <div class="card-head">
        <h2>Top categories</h2>
        <span class="card-meta">0 categories</span>
      </div>
      <p class="card-note">No spending recorded in this month yet.</p>
    </div>`;
  }

  const prevShort = prevMonth ? shortMonthName(prevMonth) : '';
  const topSum = topRows.reduce((sum, r) => sum + r.spent, 0);
  const topShare = totalSpent > 0 ? topSum / totalSpent : 0;
  const top3 = topRows.slice(0, 3);
  const top3Sum = top3.reduce((sum, r) => sum + r.spent, 0);
  const top3Share = totalSpent > 0 ? top3Sum / totalSpent : 0;

  const items = topRows.map((row, idx) => {
    const share = totalSpent > 0 ? row.spent / totalSpent : 0;
    const widthPct = Math.max(2, share * 100);
    let momHtml = '';
    if (row.spentDelta !== null && prevShort) {
      if (row.spentDelta === 0) {
        momHtml = `<span class="top-cat-delta flat">Same as ${prevShort}</span>`;
      } else {
        const sign = row.spentDelta > 0 ? '+' : '-';
        const cls = row.spentDelta > 0 ? 'up' : 'down';
        momHtml = `<span class="top-cat-delta ${cls}">${sign}${money(Math.abs(row.spentDelta))} vs ${prevShort}</span>`;
      }
    }
    return `<li class="top-cat-item">
      <div class="top-cat-row">
        <span class="top-cat-rank">${idx + 1}</span>
        <span class="dot" style="background:${row.category.color}"></span>
        <span class="top-cat-name">${row.category.label}</span>
        <span class="top-cat-count">${row.count} ${row.count === 1 ? 'entry' : 'entries'}</span>
        <span class="top-cat-amount">${money(row.spent)}</span>
        <span class="top-cat-pct">${percent1(share)}</span>
      </div>
      <div class="top-cat-bar-row">
        <div class="share-track" aria-hidden="true">
          <span class="share-fill" style="width:${widthPct.toFixed(1)}%;background:${row.category.color}"></span>
        </div>
        ${momHtml}
      </div>
    </li>`;
  }).join('\n');

  return `<div class="card top-categories-card">
    <div class="card-head">
      <h2>Top categories</h2>
      <span class="card-meta">Top ${topRows.length} · ${percent(topShare)} of spending</span>
    </div>
    <ul class="top-cats">${items}</ul>
    <p class="card-note">Top ${top3.length} categories: ${money(top3Sum)} (${percent1(top3Share)} of ${money(totalSpent)} total).</p>
  </div>`;
}

export function overviewView(state) {
  const month = state.month;
  const totals = monthTotals(month);
  const rows = categoryRows(month);
  const budget = totalBudget(month);
  const inProgress = month === CURRENT_MONTH;
  const prev = previousMonth(month);
  const dayOfMonth = inProgress ? Number(TODAY.slice(8, 10)) : daysInMonth(month);
  const daysLeft = daysInMonth(month) - dayOfMonth;
  const remainingBudget = Math.max(0, budget - totals.spent);
  const perDay = inProgress && daysLeft > 0 ? remainingBudget / daysLeft : 0;
  const savingsRate = totals.income > 0 ? totals.left / totals.income : 0;

  const stats = [
    statCard('Money in', money(totals.income), inProgress ? 'month to date' : 'full month', 'good'),
    statCard('Money out', money(totals.spent), `${percent(budget > 0 ? totals.spent / budget : 0)} of ${money(budget)} plan`),
    statCard('Left over', money(totals.left), totals.left >= 0 ? 'before savings goals' : 'over monthly income', totals.left >= 0 ? 'good' : 'warn'),
    statCard(
      inProgress ? 'Safe to spend' : 'Saved this month',
      inProgress ? money(perDay) : money(Math.max(0, totals.left)),
      inProgress ? `per day for last ${daysLeft} days` : `${percent(savingsRate)} of income kept`,
      'accent',
    ),
  ].join('\n');

  const comparisonStrip = buildComparisonStrip(month);
  const insights = buildInsights(month, totals, rows, inProgress);
  const activeCategories = rows.filter((r) => r.spent > 0);

  const legend = activeCategories
    .map((r) => `<li><span class="dot" style="background:${r.category.color}"></span>
      <span class="legend-name">${r.category.label}</span>
      <span class="legend-amount">${money(r.spent)}</span>
      <span class="legend-pct">${percent(totals.spent > 0 ? r.spent / totals.spent : 0)}</span></li>`)
    .join('\n');

  const weeks = weeklyFlow(month);
  const weeklyNetStrip = weeks.map((w) => {
    const net = w.income - w.spent;
    const cls = net > 0 ? 'good' : net < 0 ? 'out' : 'flat';
    const text = net === 0 ? '$0' : `${net > 0 ? '+' : '-'}${money(Math.abs(net))}`;
    return `<div class="weekly-net-cell">
      <span class="weekly-net-label">${w.label} net</span>
      <span class="weekly-net-val ${cls}">${text}</span>
    </div>`;
  }).join('');

  const topTwo = activeCategories.slice(0, 2);
  const donutFoot = topTwo.length >= 2
    ? `${topTwo[0].category.label} (${percent(totals.spent > 0 ? topTwo[0].spent / totals.spent : 0)}) and ${topTwo[1].category.label} (${percent(totals.spent > 0 ? topTwo[1].spent / totals.spent : 0)}) lead this month’s spending.`
    : 'Summed directly from this month’s expense entries.';

  const bills = UPCOMING_BILLS
    .map((b) => `<li>
        <span class="bill-date">${prettyDate(b.date)}</span>
        <span class="bill-label">${esc(b.label)}</span>
        <span class="bill-cat">${categoryById(b.category).label}</span>
        <span class="bill-amount">${money(b.amount)}</span>
      </li>`)
    .join('\n');
  const billsTotal = UPCOMING_BILLS.reduce((sum, b) => sum + b.amount, 0);
  const lastBillDate = UPCOMING_BILLS.length ? prettyDate(UPCOMING_BILLS[UPCOMING_BILLS.length - 1].date) : '';
  const afterBills = totals.left - billsTotal;
  const billsOfLeftShare = totals.left > 0 ? billsTotal / totals.left : 1;
  const coverageBlock = `<div class="bill-coverage">
    <div class="bill-coverage-head">
      <span>Scheduled bills vs leftover (${percent(Math.min(1, billsOfLeftShare))})</span>
      <strong class="${afterBills >= 0 ? 'under' : 'over'}">${afterBills >= 0 ? `${money(afterBills)} buffer left` : `${money(-afterBills)} short`}</strong>
    </div>
    ${progressBar(Math.min(1, billsOfLeftShare), afterBills >= 0 ? '#2e7d4f' : '#c0453e')}
    <p class="bill-coverage-sub">${inProgress
      ? `${money(billsTotal)} due through ${lastBillDate} against ${money(totals.left)} currently left over.`
      : `Current upcoming schedule from ${prettyDate(TODAY)} through ${lastBillDate} (${money(billsTotal)} total).`}</p>
  </div>`;

  const allTxns = monthTransactions(month);
  const recent = allTxns
    .slice(-6)
    .reverse()
    .map((t) => `<li>
        <span class="dot" style="background:${categoryById(t.category).color}"></span>
        <span class="txn-main"><span class="txn-label">${esc(t.label)}</span>
        <span class="txn-sub">${prettyDate(t.date)} · ${categoryById(t.category).label}</span></span>
        <span class="txn-amount ${t.amount >= 0 ? 'in' : ''}">${signedMoney(t.amount)}</span>
      </li>`)
    .join('\n');

  const printAction = '<button type="button" class="ghost-btn print-btn" data-print aria-label="Print monthly overview">Print summary</button>';

  return `
  ${pageHead(
    inProgress ? `${monthLabel(month)} so far` : monthLabel(month),
    inProgress
      ? `Month-to-date cash flow, plan progress, and bills through ${prettyDate(TODAY)}.`
      : `Full-month cash flow, category breakdown, and budget performance.`,
    printAction,
  )}
  <section class="stats">${stats}</section>
  ${comparisonStrip}
  <section class="insights" aria-label="Monthly insights">${insights}</section>

  <section class="grid-two">
    <div class="card">
      <div class="card-head">
        <h2>Where the money went</h2>
        <span class="card-meta">${activeCategories.length} categories</span>
      </div>
      <div class="donut-wrap">
        ${donutChart(rows, totals.spent)}
        <ul class="legend">${legend}</ul>
      </div>
      <p class="card-note compact">${donutFoot}</p>
    </div>
    <div class="card">
      <div class="card-head">
        <h2>Spending against the plan</h2>
        <span class="card-key">
          <span><i class="key-swatch key-plan"></i>Plan</span>
          <span><i class="key-swatch key-spent"></i>Spent</span>
          <span><i class="key-swatch key-over"></i>Over</span>
        </span>
      </div>
      ${budgetBars(rows)}
      <p class="card-note compact"><a href="#/plan">Adjust category targets on Budget plan →</a></p>
    </div>
  </section>

  <section class="grid-two">
    ${buildTopCategoriesCard(rows, totals.spent, prev)}
    <div class="card">
      <div class="card-head">
        <h2>Week by week</h2>
        <span class="card-key">
          <span><i class="key-swatch key-in"></i>In</span>
          <span><i class="key-swatch key-out"></i>Out</span>
        </span>
      </div>
      ${weeklyChart(weeks)}
      <div class="weekly-net-strip" aria-label="Weekly net cash flow">${weeklyNetStrip}</div>
    </div>
  </section>

  <section class="grid-two">
    <div class="card bills-card">
      <div class="card-head">
        <h2>Still to come</h2>
        <span class="card-meta">${UPCOMING_BILLS.length} scheduled · ${money(billsTotal)}</span>
      </div>
      <ul class="bills">${bills}</ul>
      ${coverageBlock}
    </div>
    <div class="card">
      <div class="card-head">
        <h2>Latest activity</h2>
        <span class="card-meta">${Math.min(6, allTxns.length)} of ${allTxns.length} entries</span>
      </div>
      <ul class="txns">${recent}</ul>
      <p class="card-note compact"><a href="#/activity">Search, filter, export CSV, or add entries →</a></p>
    </div>
  </section>`;
}
