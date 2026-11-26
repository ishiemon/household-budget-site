// Overview: the month at a glance. Headline figures, where the money
// went (donut), how spending tracks the plan (bars), the week's rhythm
// (cash flow), the bills still coming, and the latest transactions.

import { CURRENT_MONTH, TODAY, UPCOMING_BILLS, categoryById } from './data.js';
import { donutChart, budgetBars, weeklyChart } from './charts.js';
import { esc, money, monthLabel, percent, prettyDate, signedMoney } from './format.js';
import { categoryRows, daysInMonth, monthTotals, monthTransactions, totalBudget, weeklyFlow } from './store.js';
import { pageHead, statCard } from './views-shared.js';

export function overviewView(state) {
  const month = state.month;
  const totals = monthTotals(month);
  const rows = categoryRows(month);
  const budget = totalBudget();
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

  const legend = rows
    .filter((r) => r.spent > 0)
    .map((r) => `<li><span class="dot" style="background:${r.category.color}"></span>
      <span class="legend-name">${r.category.label}</span>
      <span class="legend-value">${money(r.spent)} · ${percent(totals.spent > 0 ? r.spent / totals.spent : 0)}</span></li>`)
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

  <section class="grid-two">
    <div class="card">
      <h2>Where the money went</h2>
      <div class="donut-wrap">
        ${donutChart(rows, totals.spent)}
        <ul class="legend">${legend}</ul>
      </div>
      <p class="card-note">Housing is the rent, paid on the 1st. After it, groceries are the
      biggest lever the household actually controls week to week.</p>
    </div>
    <div class="card">
      <h2>Spending against the plan</h2>
      ${budgetBars(rows.slice(0, 6))}
      <p class="card-note">Pale bar: the plan for the month. Solid bar: what has actually gone.
      Anything red is over its plan — see the <a href="#/plan">Budget plan</a> to adjust it.</p>
    </div>
  </section>

  <section class="grid-two">
    <div class="card">
      <h2>Week by week</h2>
      ${weeklyChart(weeklyFlow(month))}
      <p class="card-note">Green is money in, terracotta is money out. The rent lands in
      week 1 with the first paycheck, which is why that week always looks heavy.</p>
    </div>
    <div class="card">
      <h2>Still to come</h2>
      <ul class="bills">${bills}</ul>
      <p class="card-note">${money(billsTotal)} of known bills between now and 6 December.
      The leftover above already has to cover these — the plan leaves room for them.</p>
      <h2 class="second">Latest activity</h2>
      <ul class="txns">${recent}</ul>
      <p class="card-note"><a href="#/activity">See every transaction, or add one →</a></p>
    </div>
  </section>`;
}
