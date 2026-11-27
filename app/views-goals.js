// Savings goals: unified overall savings summary header across all goals,
// followed by individual goal cards with progress rings, pace markers,
// and $25 contribution actions.

import { CURRENT_MONTH } from './data.js';
import { goalRing, progressBar } from './charts.js';
import { money, percent, percent1, shortMonthLabel } from './format.js';
import { goalsSummary, monthTotals, monthsBetween } from './store.js';
import { pageHead } from './views-shared.js';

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
  const summary = goalsSummary(state.goals);

  let onTrackCount = 0;

  const cards = state.goals.map((goal) => {
    const share = goal.target > 0 ? goal.saved / goal.target : 0;
    const done = goal.saved >= goal.target;
    const remaining = Math.max(0, goal.target - goal.saved);
    const step = Math.min(25, remaining);
    const status = goalStatus(goal, share, done);
    if (!done && status.cls === 'on-track') onTrackCount += 1;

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
        ${done ? '' : `<span class="goal-pace-hint">Pace mark: ${percent(status.expectedShare)} by ${shortMonthLabel(CURRENT_MONTH).split(' ')[0]}</span>`}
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

  const segmentsHtml = state.goals.map((goal) => {
    const widthPct = summary.targetTotal > 0 ? (goal.saved / summary.targetTotal) * 100 : 0;
    const goalShare = goal.target > 0 ? goal.saved / goal.target : 0;
    return `<span class="goals-summary-seg" style="width:${widthPct.toFixed(2)}%;background:${goal.color}" title="${goal.label}: ${money(goal.saved)} of ${money(goal.target)} (${percent(goalShare)})"></span>`;
  }).join('');

  const legendHtml = state.goals.map((goal) => {
    const goalShare = goal.target > 0 ? goal.saved / goal.target : 0;
    return `<span class="goals-legend-item"><span class="dot" style="background:${goal.color}"></span>${goal.label} <strong>${money(goal.saved)}</strong> (${percent(goalShare)})</span>`;
  }).join('');

  return `
  ${pageHead('Savings goals', 'Dedicated funds for monthly leftover, prioritized from emergency reserve to planned family milestones.')}
  <section class="card goals-summary" aria-label="Overall savings progress">
    <div class="goals-summary-top">
      <div class="goals-summary-main">
        <span class="goals-summary-eyebrow">Overall savings progress</span>
        <p class="goals-summary-headline"><strong class="stat-value">${money(summary.savedTotal)}</strong> saved of <strong>${money(summary.targetTotal)}</strong> total target</p>
      </div>
      <div class="goals-summary-kpis">
        <div class="goals-kpi">
          <span class="goals-kpi-label">Left over this month</span>
          <strong class="goals-kpi-val accent">${money(totals.left)}</strong>
        </div>
        <div class="goals-kpi">
          <span class="goals-kpi-label">Still to find</span>
          <strong class="goals-kpi-val">${money(summary.remainingTotal)}</strong>
        </div>
        <div class="goals-kpi">
          <span class="goals-kpi-label">Status</span>
          <strong class="goals-kpi-val">${summary.fundedCount} of ${summary.totalCount} funded</strong>
          <span class="goals-kpi-sub">${onTrackCount} open on track</span>
        </div>
      </div>
      <div class="goals-summary-pct-wrap">
        <span class="goals-summary-pct">${percent1(summary.overallShare)}</span>
        <span class="goals-summary-pct-label">funded</span>
      </div>
    </div>
    <div class="goals-summary-bar" role="img" aria-label="Combined savings progress: ${percent1(summary.overallShare)} (${money(summary.savedTotal)} of ${money(summary.targetTotal)})">
      ${segmentsHtml}
    </div>
    <div class="goals-summary-legend">${legendHtml}</div>
  </section>

  <section class="goal-grid">${cards}</section>
  <section class="card">
    <div class="card-head">
      <h2>Allocation priority</h2>
      <span class="card-meta">Pace checked against ${shortMonthLabel(CURRENT_MONTH)}</span>
    </div>
    <p class="card-note wide">At month-end, leftover cash after upcoming bills is split: half to the emergency fund until it reaches three months of essentials, and the remainder across open goals in priority order.</p>
  </section>`;
}
