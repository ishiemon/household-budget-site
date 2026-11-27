// Transactions: the month's full list, newest first, with search and
// category filters, offline CSV export, a working add form, and a remove
// button on every row. Filtering only narrows the visible list; every
// total on this page and across the site stays computed from the full month.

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

export function filterTransactions(rows, filter) {
  const query = (filter?.query ?? '').trim().toLowerCase();
  const cat = filter?.category ?? 'all';
  return rows.filter((t) => {
    if (cat !== 'all' && t.category !== cat) return false;
    if (!query) return true;
    const catLabel = categoryById(t.category).label.toLowerCase();
    const label = t.label.toLowerCase();
    const datePretty = prettyDate(t.date).toLowerCase();
    const amt = signedMoney(t.amount).toLowerCase();
    const rawAmt = Math.abs(t.amount).toFixed(2);
    return (
      label.includes(query)
      || catLabel.includes(query)
      || t.date.includes(query)
      || datePretty.includes(query)
      || amt.includes(query)
      || rawAmt.includes(query)
    );
  });
}

export function renderActivityListContent(state) {
  const allRows = monthTransactions(state.month).slice().reverse();
  const filter = state.activityFilter ?? { query: '', category: 'all' };
  const queryTrimmed = (filter.query ?? '').trim();
  const activeCat = filter.category ?? 'all';
  const isFiltered = queryTrimmed.length > 0 || activeCat !== 'all';
  const visibleRows = isFiltered ? filterTransactions(allRows, filter) : allRows;

  const listHtml = visibleRows.length
    ? visibleRows.map((t) => `<li>
        <span class="dot" style="background:${categoryById(t.category).color}"></span>
        <span class="txn-main"><span class="txn-label">${esc(t.label)}</span>
        <span class="txn-sub">${prettyDate(t.date)} · ${categoryById(t.category).label}</span></span>
        <span class="txn-amount ${t.amount >= 0 ? 'in' : ''}">${signedMoney(t.amount)}</span>
        <button type="button" class="remove" data-remove="${t.id}" aria-label="Remove ${esc(t.label)}">Remove</button>
      </li>`).join('\n')
    : isFiltered
      ? `<li class="empty">No transactions match the current filter in ${monthLabel(state.month)}. <button type="button" class="inline-link-btn" data-clear-filters>Show all ${allRows.length} entries</button></li>`
      : `<li class="empty">Nothing recorded in ${monthLabel(state.month)} yet. Add the first entry with the form above.</li>`;

  let statusText = '';
  if (isFiltered) {
    const parts = [];
    if (activeCat !== 'all') parts.push(categoryById(activeCat).label);
    if (queryTrimmed) parts.push(`“${queryTrimmed}”`);
    statusText = `Showing ${visibleRows.length} of ${allRows.length} entries (${parts.join(' · ')}) — month totals above reflect all ${allRows.length}.`;
  }

  return { listHtml, statusText, isFiltered, totalCount: allRows.length, visibleCount: visibleRows.length };
}

export function activityView(state) {
  const allRows = monthTransactions(state.month).slice().reverse();
  const totals = monthTotals(state.month);
  const filter = state.activityFilter ?? { query: '', category: 'all' };
  const activeCat = filter.category ?? 'all';
  const { listHtml, statusText, isFiltered } = renderActivityListContent(state);

  const countByCat = new Map();
  for (const t of allRows) {
    countByCat.set(t.category, (countByCat.get(t.category) ?? 0) + 1);
  }
  const activeCats = CATEGORIES.filter((c) => countByCat.has(c.id));
  const chipsHtml = [
    `<button type="button" class="filter-chip ${activeCat === 'all' ? 'active' : ''}" data-filter-cat="all" aria-pressed="${activeCat === 'all'}">All <span class="chip-count">${allRows.length}</span></button>`,
    ...activeCats.map((c) => {
      const pressed = activeCat === c.id;
      return `<button type="button" class="filter-chip ${pressed ? 'active' : ''}" data-filter-cat="${c.id}" aria-pressed="${pressed}"><span class="dot" style="background:${c.color}"></span>${c.label} <span class="chip-count">${countByCat.get(c.id)}</span></button>`;
    }),
  ].join('');

  return `
  ${pageHead('Transactions', `All income and spending recorded in ${monthLabel(state.month)}, newest first.`)}
  <section class="stats">
    ${statCard('Entries', String(allRows.length), 'in this month')}
    ${statCard('Money in', money(totals.income), '', 'good')}
    ${statCard('Money out', money(totals.spent), '', 'accent')}
    ${statCard('Net', money(totals.left), totals.left >= 0 ? 'kept this month' : 'more out than in', totals.left >= 0 ? 'good' : 'warn')}
  </section>

  <section class="card add-card">
    <div class="card-head">
      <h2>Add a transaction</h2>
      <span class="card-meta">Spending counts as out · Paycheck / Side income counts as in</span>
    </div>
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
  </section>

  <section class="card">
    <div class="card-head">
      <h2>${monthLabel(state.month)} entries</h2>
      <button type="button" class="ghost-btn csv-btn" id="export-csv" data-export-csv aria-label="Export ${monthLabel(state.month)} transactions as CSV">Export CSV</button>
    </div>
    <div class="txn-filters">
      <div class="txn-search-row">
        <input type="search" id="txn-search" class="txn-search" placeholder="Search descriptions, categories, dates, or amounts…" value="${esc(filter.query ?? '')}" aria-label="Search transactions">
        <button type="button" class="clear-filter-btn" data-clear-filters ${isFiltered ? '' : 'hidden'}>Clear filters</button>
      </div>
      <div class="filter-chips" role="group" aria-label="Filter by category">${chipsHtml}</div>
      <p class="filter-status" id="filter-status" ${isFiltered ? '' : 'hidden'}>${esc(statusText)}</p>
    </div>
    <ul class="txns full">${listHtml}</ul>
  </section>`;
}
