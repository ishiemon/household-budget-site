// Overview: the month at a glance. Headline figures, calculated insights,
// where the money went (donut), how spending tracks the plan (bars),
// the week's rhythm (cash flow), the bills still coming, and latest activity.

import { CURRENT_MONTH, TODAY, UPCOMING_BILLS, categoryById } from './data.js';
import { donutChart, budgetBars, weeklyChart } from './charts.js';
import { esc, money, monthLabel, percent, percent1, prettyDate, shortMonthName, signedMoney, signedPoints } from './format.js';
import { categoryRows, daysInMonth, monthTotals, monthTransactions, previousMonth, totalBudget, weeklyFlow } from './store.js';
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
      ? ` · ${smallestRoom.category.label} has ${money(smallestRoom.budget - smallestRoom.spent)} left`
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

export function overviewView(state) {
  const month = state.month;
  const totals = monthTotals(month);
  const rows = categoryRows(month);
  const budget = totalBudget(month);
  const inProgress = month === CURRENT_MONTH;
  const dayOfMonth = inProgress ? Number(TODAY.slice(8, 10)) : daysInMonth(month);
  const daysLeft = daysInMonth(month) - dayOfMonth;
  const remainingBudget = Math.max(0, budget - totals.spent);
  const perDay = inProgress && daysLeft > 0 ? remainingBudget / daysLeft : 0;
  const savingsRate = totals.income > 0 ? totals.left / totals.income : 0;

  const stats = [
    statCard('Money in', money(totals.income), inProgress ? 'month to date' : 'the whole month', 'good'),
    statCard('Money out', money(totals.spent), `${percent(budget > 0 ? totals.spent / budget : 0)} of the ${money(budget)} plan`),
    statCard('Left over', money(totals.left), totals.left >= 0 ? 'before savings goals' : 'over the month’s income', totals.left >= 0 ? 'good' : 'warn'),
    statCard(
      inProgress ? 'Safe to spend' : 'Saved this month',
      inProgress ? money(perDay) : money(Math.max(0, totals.left)),
      inProgress ? `a day for the last ${daysLeft} days, staying on plan` : `${percent(savingsRate)} of money in was kept`,
      'accent',
    ),
  ].join('\n');

  const insights = buildInsights(month, totals, rows, inProgress);
  const activeCategories = rows.filter((r) => r.spent > 0);

  const legend = activeCategories
    .map((r) => `<li><span class="dot" style="background:${r.category.color}"></span>
      <span class="legend-name">${r.category.label}</span>
      <span class="legend-amount">${money(r.spent)}</span>
      <span class="legend-pct">${percent(totals.spent > 0 ? r.spent / totals.spent : 0)}</span></li>`)
    .join('\n');

  const bills = UPCOMING_BILLS
    .map((b) => `<li>
        <span class="bill-date">${prettyDate(b.date)}</span>
        <span class="bill-label">${esc(b.label)}</span>
        <span class="bill-cat">${categoryById(b.category).label}</span>
        <span class="bill-amount">${money(b.amount)}</span>
      </li>`)
    .join('\n');
  const billsTotal = UPCOMING_BILLS.reduce((sum, b) => sum + b.amount, 0);

  const recent = monthTransactions(month)
    .slice(-6)
    .reverse()
    .map((t) => `<li>
        <span class="dot" style="background:${categoryById(t.category).color}"></span>
        <span class="txn-main"><span class="txn-label">${esc(t.label)}</span>
        <span class="txn-sub">${prettyDate(t.date)} · ${categoryById(t.category).label}</span></span>
        <span class="txn-amount ${t.amount >= 0 ? 'in' : ''}">${signedMoney(t.amount)}</span>
      </li>`)
    .join('\n');

  return `
  ${pageHead(
    inProgress ? `${monthLabel(month)} so far` : monthLabel(month),
    'One household, one month: what came in, what went out, and what is still to come — every figure below is added up from the transactions themselves.',
  )}
  <section class="stats">${stats}</section>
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
      <p class="card-note">Housing is the rent, paid on the 1st. After it, groceries are the
      biggest lever the household actually controls week to week.</p>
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
      ${budgetBars(rows.slice(0, 6))}
      <p class="card-note">Pale bar: the plan for the month. Solid bar: what has actually gone.
      Anything red is over its plan — see the <a href="#/plan">Budget plan</a> to adjust it.</p>
    </div>
  </section>

  <section class="grid-two">
    <div class="card">
      <div class="card-head">
        <h2>Week by week</h2>
        <span class="card-key">
          <span><i class="key-swatch key-in"></i>In</span>
          <span><i class="key-swatch key-out"></i>Out</span>
        </span>
      </div>
      ${weeklyChart(weeklyFlow(month))}
      <p class="card-note">Green is money in, terracotta is money out. The rent lands in
      week 1 with the first paycheck, which is why that week always looks heavy.</p>
    </div>
    <div class="card">
      <div class="card-head">
        <h2>Still to come</h2>
        <span class="card-meta">${UPCOMING_BILLS.length} scheduled</span>
      </div>
      <ul class="bills">${bills}</ul>
      <p class="card-note">${money(billsTotal)} of known bills between now and 6 December.
      The leftover above already has to cover these — the plan leaves room for them.</p>
      <div class="card-head second">
        <h2>Latest activity</h2>
        <span class="card-meta">Last 6 entries</span>
      </div>
      <ul class="txns">${recent}</ul>
      <p class="card-note"><a href="#/activity">See every transaction, or add one →</a></p>
    </div>
  </section>`;
}
