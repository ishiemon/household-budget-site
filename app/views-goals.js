// Savings goals: what the leftover is for. Each goal shows what it
// needs, what it holds, and a button that moves $25 into it (or the
// last slice, when less than $25 remains).

import { progressBar } from './charts.js';
import { money, percent } from './format.js';
import { monthTotals } from './store.js';
import { pageHead, statCard } from './views-shared.js';

export function goalsView(state) {
  const totals = monthTotals(state.month);
  const savedTotal = state.goals.reduce((sum, g) => sum + g.saved, 0);
  const targetTotal = state.goals.reduce((sum, g) => sum + g.target, 0);

  const cards = state.goals.map((goal) => {
    const share = goal.target > 0 ? goal.saved / goal.target : 0;
    const done = goal.saved >= goal.target;
    const remaining = goal.target - goal.saved;
    const step = Math.min(25, remaining);
    return `<article class="goal">
      <div class="goal-head">
        <h3><span class="dot" style="background:${goal.color}"></span> ${goal.label}</h3>
        <span class="goal-pct">${percent(share)}</span>
      </div>
      <p class="goal-note">${goal.note}</p>
      ${progressBar(share, goal.color)}
      <div class="goal-figures">
        <span><strong>${money(goal.saved)}</strong> saved</span>
        <span>${done ? 'fully funded' : `${money(remaining)} to go of ${money(goal.target)}`}</span>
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
    ${statCard('Goals funded', `${state.goals.filter((g) => g.saved >= g.target).length} of ${state.goals.length}`, 'fully funded so far')}
    ${statCard('Still to find', money(targetTotal - savedTotal), 'across every open goal')}
  </section>
  <section class="goal-grid">${cards}</section>
  <section class="card">
    <h2>How the household decides</h2>
    <p class="card-note wide">On the last day of the month, whatever is left after the bills still
    to come is split: half to the emergency fund until it holds three months of essentials, then
    the rest across the open goals in the order they are listed. A month that ends short borrows
    from the next month's fun money first, never from the emergency fund for anything that is
    not an emergency.</p>
  </section>`;
}
