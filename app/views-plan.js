// Budget plan: one row per expense category with what was spent so far,
// the planned amount as an editable field, month-over-month change,
// calendar pace marker, and the amount remaining.

import { CURRENT_MONTH, TODAY } from './data.js';
import { progressBar } from './charts.js';
import { money, monthLabel, percent, shortMonthName } from './format.js';
import { categoryRows, daysInMonth, monthTotals, previousMonth, totalBudget } from './store.js';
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
  const totalRemaining = Math.round((budget - totals.spent) * 100) / 100;
  const totalShare = budget > 0 ? totals.spent / budget : 0;

  const inProgress = month === CURRENT_MONTH;
  const daysTotal = daysInMonth(month);
  const dayOfMonth = inProgress ? Number(TODAY.slice(8, 10)) : daysTotal;
  const paceShare = inProgress && daysTotal > 0 ? dayOfMonth / daysTotal : null;

  let plannedNote = `across ${rows.length} categories`;
  if (budgetDeltaTotal !== null) {
    const sign = budgetDeltaTotal > 0 ? '+' : budgetDeltaTotal < 0 ? '-' : '';
    plannedNote = `${sign}${money(Math.abs(budgetDeltaTotal))} vs ${prevShort} · ${rows.length} categories`;
  }

  const spentNote = `${totalRemaining >= 0 ? `${money(totalRemaining)} remaining` : `${money(-totalRemaining)} over plan`} · ${percent(totalShare)} of plan`;

  const body = rows.map((row) => {
    const left = row.remaining;
    const share = row.budget > 0 ? row.spent / row.budget : 0;
    const status = left < 0
      ? `<span class="over">${money(-left)} over</span>`
      : `<span class="under">${money(left)} remaining</span>`;
    return `<tr>
      <td class="cat-cell">
        <span class="dot" style="background:${row.category.color}"></span>
        <span class="cat-label">${row.category.label}</span>
        <span class="cat-count">(${row.count})</span>
      </td>
      <td class="num spent-num">${money(row.spent)}<span class="mobile-pct">${percent(share)}</span></td>
      <td class="plan-cell"><div class="plan-edit-wrap">
        <span class="plan-edit">
          <input type="text" inputmode="decimal" value="${row.budget}" data-budget-input="${row.category.id}"
            aria-label="Planned amount for ${row.category.label}">
          <button type="button" data-budget-save="${row.category.id}">Set</button>
        </span>
        ${deltaChip(row.budgetDelta, prevShort)}
      </div></td>
      <td class="bar-cell">${progressBar(share, left < 0 ? '#c0453e' : row.category.color, paceShare)}
        <span class="bar-pct">${percent(share)}</span></td>
      <td class="num">${status}</td>
    </tr>`;
  }).join('\n');

  const totalStatus = totalRemaining < 0
    ? `<span class="over">${money(-totalRemaining)} over</span>`
    : `<span class="under">${money(totalRemaining)} remaining</span>`;

  const paceMeta = paceShare !== null ? `Day ${dayOfMonth} of ${daysTotal} (${percent(paceShare)} pace) · ` : '';
  const compareMeta = prev ? `Compared to ${prevShort} plan` : 'Starting baseline month';

  return `
  ${pageHead('Budget plan', `Monthly targets for ${monthLabel(month)}. Edit any category and press Set or Enter to recalculate.`)}
  <section class="stats">
    ${statCard('Planned spending', money(budget), plannedNote)}
    ${statCard('Spent so far', money(totals.spent), spentNote, 'accent')}
    ${statCard('Income this month', money(totals.income), 'paychecks and side income', 'good')}
    ${statCard('If the plan holds', money(plannedLeft), plannedLeft >= 0 ? 'left for savings goals' : 'plan exceeds monthly income', plannedLeft >= 0 ? 'good' : 'warn')}
  </section>
  <section class="card plan-card">
    <div class="card-head">
      <h2>Category targets</h2>
      <span class="card-meta">${paceMeta}${compareMeta}</span>
    </div>
    <div class="table-wrap">
      <table class="plan-table">
        <thead><tr><th>Category</th><th class="num">Spent so far</th><th>Plan for the month</th><th>Used</th><th class="num">Remaining</th></tr></thead>
        <tbody>${body}</tbody>
        <tfoot>
          <tr>
            <td class="cat-cell">Total (${rows.length} categories)</td>
            <td class="num spent-num">${money(totals.spent)}<span class="mobile-pct">${percent(totalShare)}</span></td>
            <td class="plan-cell"><div class="plan-edit-wrap"><strong>${money(budget)}</strong> ${deltaChip(budgetDeltaTotal, prevShort)}</div></td>
            <td class="bar-cell">${progressBar(totalShare, totalRemaining < 0 ? '#c0453e' : '#2e7d4f', paceShare)}
              <span class="bar-pct">${percent(totalShare)}</span></td>
            <td class="num">${totalStatus}</td>
          </tr>
        </tfoot>
      </table>
    </div>
  </section>`;
}
