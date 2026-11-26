// Transactions: the month's full list, newest first, with a working
// add form and a remove button on every row. Adding or removing a row
// updates the Overview, the plan and the charts, because every figure
// in the site is summed from this list.

import { CATEGORIES, categoryById } from './data.js';
import { esc, money, monthLabel, prettyDate, signedMoney } from './format.js';
import { monthTotals, monthTransactions } from './store.js';
import { pageHead, statCard } from './views-shared.js';

function categoryOptions() {
  const expenses = CATEGORIES.filter((c) => c.kind === 'expense');
  const incomes = CATEGORIES.filter((c) => c.kind === 'income');
  const render = (c) => `<option value="${c.id}">${c.label}</option>`;
  return `<optgroup label="Spending">${expenses.map(render).join('')}</optgroup>
    <optgroup label="Money in">${incomes.map(render).join('')}</optgroup>`;
}

export function activityView(state) {
  const rows = monthTransactions(state.month).slice().reverse();
  const totals = monthTotals(state.month);

  const list = rows.length
    ? rows.map((t) => `<li>
        <span class="dot" style="background:${categoryById(t.category).color}"></span>
        <span class="txn-main"><span class="txn-label">${esc(t.label)}</span>
        <span class="txn-sub">${prettyDate(t.date)} · ${categoryById(t.category).label}</span></span>
        <span class="txn-amount ${t.amount >= 0 ? 'in' : ''}">${signedMoney(t.amount)}</span>
        <button type="button" class="remove" data-remove="${t.id}" aria-label="Remove ${esc(t.label)}">Remove</button>
      </li>`).join('\n')
    : `<li class="empty">Nothing recorded in ${monthLabel(state.month)} yet. Add the first entry with the form above.</li>`;

  return `
  ${pageHead('Transactions', `Everything that moved in ${monthLabel(state.month)}, newest first. This list is the whole truth of the site: add a forgotten receipt here and every total, chart and plan figure moves with it.`)}
  <section class="stats">
    ${statCard('Entries', String(rows.length), 'in this month')}
    ${statCard('Money in', money(totals.income), '', 'good')}
    ${statCard('Money out', money(totals.spent), '', 'accent')}
    ${statCard('Net', money(totals.left), totals.left >= 0 ? 'kept this month' : 'more out than in', totals.left >= 0 ? 'good' : 'warn')}
  </section>

  <section class="card">
    <h2>Add a transaction</h2>
    <form id="add-form" class="add-form" novalidate>
      <label>Date
        <input type="date" name="date" required>
      </label>
      <label class="grow">What was it?
        <input type="text" name="label" placeholder="e.g. Weekly shop — Green Basket" maxlength="80" required>
      </label>
      <label>Category
        <select name="category">${categoryOptions()}</select>
      </label>
      <label>Amount ($)
        <input type="text" name="amount" inputmode="decimal" placeholder="0.00" required>
      </label>
      <button type="submit" class="primary">Add entry</button>
    </form>
    <p class="form-error" id="form-error" role="alert" hidden></p>
    <p class="card-note">Pick a spending category and the amount counts as money out; pick a
    “money in” category and it counts as income. The date must fall in the month you are
    looking at, so the entry lands where you expect it.</p>
  </section>

  <section class="card">
    <ul class="txns full">${list}</ul>
  </section>`;
}
