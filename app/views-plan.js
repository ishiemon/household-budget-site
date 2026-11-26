// Budget plan: one row per expense category with what was spent, the
// planned amount as an editable field, month-over-month change, and the
// room left. Saving a new plan amount updates the Overview and totals.

import { progressBar } from './charts.js';
import { money, monthLabel, percent, shortMonthName } from './format.js';
import { categoryRows, monthTotals, previousMonth, totalBudget } from './store.js';
import { pageHead, statCard } from './views-shared.js';

function deltaChip(delta, prevShort) {
  if (delta === null) return '<span class="delta-chip flat">Baseline</span>';
  if (delta > 0) return `<span class="delta-chip up">+${money(delta)} vs ${prevShort}</span>`;
  if (delta < 0) return `<span class="delta-chip down">-${money(-delta)} vs ${prevShort}</span>`;
  return `<span class="delta-chip flat">$0 vs ${prevShort}</span>`;
}

export function planView(state) {
  const month = state.month;
  const rows = categoryRows(month);
  const totals = monthTotals(month);
  const budget = totalBudget(month);
  const prev = previousMonth(month);
  const prevShort = prev ? shortMonthName(prev) : '';
  const prevBudgetTotal = prev ? totalBudget(prev) : null;
  const budgetDeltaTotal = prevBudgetTotal === null ? null : Math.round((budget - prevBudgetTotal) * 100) / 100;
  const plannedLeft = totals.income - budget;

  let plannedNote = `across ${rows.length} categories`;
  if (budgetDeltaTotal !== null) {
    const sign = budgetDeltaTotal > 0 ? '+' : budgetDeltaTotal < 0 ? '-' : '';
    plannedNote = `${sign}${money(Math.abs(budgetDeltaTotal))} vs ${prevShort} · ${rows.length} categories`;
  }

  const body = rows.map((row) => {
    const left = row.budget - row.spent;
    const share = row.budget > 0 ? row.spent / row.budget : 0;
    const status = left < 0
      ? `<span class="over">${money(-left)} over</span>`
      : `<span class="under">${money(left)} left</span>`;
    return `<tr>
      <td class="cat-cell"><span class="dot" style="background:${row.category.color}"></span> ${row.category.label}</td>
      <td class="num">${money(row.spent)}</td>
      <td class="plan-cell"><div class="plan-edit-wrap">
        <span class="plan-edit">
          <input type="text" inputmode="decimal" value="${row.budget}" data-budget-input="${row.category.id}"
            aria-label="Planned amount for ${row.category.label}">
          <button type="button" data-budget-save="${row.category.id}">Set</button>
        </span>
        ${deltaChip(row.budgetDelta, prevShort)}
      </div></td>
      <td class="bar-cell">${progressBar(share, left < 0 ? '#c0453e' : row.category.color)}
        <span class="bar-pct">${percent(share)}</span></td>
      <td class="num">${status}</td>
    </tr>`;
  }).join('\n');

  return `
  ${pageHead('Budget plan', `The plan for ${monthLabel(month)}: a monthly amount for each kind of spending, set by the household and changed whenever life changes. Type a new amount and press Set — the Overview updates with it.`)}
  <section class="stats">
    ${statCard('Planned spending', money(budget), plannedNote)}
    ${statCard('Spent so far', money(totals.spent), `${percent(budget > 0 ? totals.spent / budget : 0)} of the plan`, 'accent')}
    ${statCard('Income this month', money(totals.income), 'paychecks and side income', 'good')}
    ${statCard('If the plan holds', money(plannedLeft), plannedLeft >= 0 ? 'left for savings goals' : 'the plan spends more than came in', plannedLeft >= 0 ? 'good' : 'warn')}
  </section>
  <section class="card">
    <div class="card-head">
      <h2>Category targets</h2>
      <span class="card-meta">${prev ? `Compared to ${prevShort} plan` : 'Starting baseline month'}</span>
    </div>
    <div class="table-wrap">
      <table class="plan-table">
        <thead><tr><th>Category</th><th class="num">Spent</th><th>Plan for the month</th><th>Used</th><th class="num">Room</th></tr></thead>
        <tbody>${body}</tbody>
      </table>
    </div>
    <p class="card-note">The plan is a guide the household set for itself, not a limit anyone enforces:
    rent and bills are what they are, so the flexible rows — groceries, dining, fun — are where a
    tight month is actually absorbed. Raising a plan here is honest budgeting, not cheating.</p>
  </section>`;
}
