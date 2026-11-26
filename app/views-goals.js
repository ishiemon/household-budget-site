// Savings goals: what the leftover is for. Each goal shows a progress
// ring, target timeline pace against November 2026, and a button that
// moves $25 into it (or the last slice, when less than $25 remains).

import { CURRENT_MONTH } from './data.js';
import { goalRing, progressBar } from './charts.js';
import { money, percent, shortMonthLabel } from './format.js';
import { monthTotals, monthsBetween } from './store.js';
import { pageHead, statCard } from './views-shared.js';

function goalStatus(goal, share, done) {
  const totalSpan = Math.max(1, monthsBetween(goal.startDate, goal.targetDate));
  const elapsed = Math.max(0, monthsBetween(goal.startDate, CURRENT_MONTH));
  const expectedShare = Math.min(1, elapsed / totalSpan);
  const monthsLeft = Math.max(0, monthsBetween(CURRENT_MONTH, goal.targetDate));
  if (done) {
    return { text: 'Funded', cls: 'funded', expectedShare, monthsLeft };
  }
  if (share + 0.001 >= expectedShare) {
    return { text: 'On track', cls: 'on-track', expectedShare, monthsLeft };
  }
  return { text: 'Behind pace', cls: 'behind', expectedShare, monthsLeft };
}

export function goalsView(state) {
  const totals = monthTotals(state.month);
  const savedTotal = state.goals.reduce((sum, g) => sum + g.saved, 0);
  const targetTotal = state.goals.reduce((sum, g) => sum + g.target, 0);

  let fundedCount = 0;
  let onTrackCount = 0;

  const cards = state.goals.map((goal) => {
    const share = goal.target > 0 ? goal.saved / goal.target : 0;
    const done = goal.saved >= goal.target;
    const remaining = Math.max(0, goal.target - goal.saved);
    const step = Math.min(25, remaining);
    const status = goalStatus(goal, share, done);
    if (done) fundedCount += 1;
    else if (status.cls === 'on-track') onTrackCount += 1;

    const monthlyNeeded = status.monthsLeft > 0 ? remaining / status.monthsLeft : remaining;
    const timelineMeta = done
      ? `Target ${shortMonthLabel(goal.targetDate)} · Reached`
      : status.monthsLeft > 0
        ? `Target ${shortMonthLabel(goal.targetDate)} · ${status.monthsLeft} mo left`
        : `Target ${shortMonthLabel(goal.targetDate)} · Due now`;

    return `<article class="goal">
      <div class="goal-top">
        ${goalRing(share, goal.color, goal.label)}
        <div class="goal-title-block">
          <div class="goal-head">
            <h3>${goal.label}</h3>
            <span class="goal-status ${status.cls}">${status.text}</span>
          </div>
          <p class="goal-meta">${timelineMeta}</p>
        </div>
      </div>
      <p class="goal-note">${goal.note}</p>
      <div class="goal-progress-wrap">
        ${progressBar(share, goal.color, done ? null : status.expectedShare)}
        ${done ? '' : `<span class="goal-pace-hint">Pace mark: ${percent(status.expectedShare)} by Nov</span>`}
      </div>
      <div class="goal-figures">
        <span><strong>${money(goal.saved)}</strong> of ${money(goal.target)}</span>
        <span>${done ? 'fully funded' : `${money(remaining)} to go${status.monthsLeft > 0 ? ` · ${money(monthlyNeeded)}/mo` : ''}`}</span>
      </div>
      ${done
        ? '<p class="goal-done">Done — this goal is fully funded.</p>'
        : `<button type="button" class="primary" data-contribute="${goal.id}">Add ${money(step)} to this goal</button>`}
    </article>`;
  }).join('\n');

  return `
  ${pageHead('Savings goals', 'The leftover is not an accident; it has jobs. What is left at the end of the month is shared between these goals, biggest risk first — the emergency fund before the holiday.')}
  <section class="stats">
    ${statCard('Saved across goals', money(savedTotal), `of ${money(targetTotal)} aimed for`, 'good')}
    ${statCard('Left over this month', money(totals.left), 'before it is shared out', 'accent')}
    ${statCard('Goals funded', `${fundedCount} of ${state.goals.length}`, `${onTrackCount} open on track vs Nov pace`)}
    ${statCard('Still to find', money(targetTotal - savedTotal), 'across every open goal')}
  </section>
  <section class="goal-grid">${cards}</section>
  <section class="card">
    <div class="card-head">
      <h2>How the household decides</h2>
      <span class="card-meta">Pace checked against ${shortMonthLabel(CURRENT_MONTH)}</span>
    </div>
    <p class="card-note wide">On the last day of the month, whatever is left after the bills still
    to come is split: half to the emergency fund until it holds three months of essentials, then
    the rest across the open goals in the order they are listed. A month that ends short borrows
    from the next month's fun money first, never from the emergency fund for anything that is
    not an emergency.</p>
  </section>`;
}
