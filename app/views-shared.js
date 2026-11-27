// Pieces every section shares: the month switcher and the page head.

import { MONTHS } from './data.js';
import { monthLabel } from './format.js';
import { state } from './store.js';

// Prev / next buttons with the month's name between them. Buttons at
// the ends of the recorded range are disabled rather than dead.
export function monthSwitcher() {
  const index = MONTHS.indexOf(state.month);
  const prev = MONTHS[index - 1];
  const next = MONTHS[index + 1];
  return `<div class="month-switch" role="group" aria-label="Choose a month">
    <button type="button" class="month-btn" data-month-nav="${prev ?? ''}" ${prev ? '' : 'disabled'} aria-label="Previous month">‹</button>
    <span class="month-name">${monthLabel(state.month)}</span>
    <button type="button" class="month-btn" data-month-nav="${next ?? ''}" ${next ? '' : 'disabled'} aria-label="Next month">›</button>
  </div>`;
}

// The heading block at the top of each section: a title, one line that
// says what the page does, optional page-level action, and the month switcher.
export function pageHead(title, lede, extraAction = '') {
  return `<div class="page-head">
    <div>
      <h1>${title}</h1>
      <p class="lede">${lede}</p>
    </div>
    <div class="page-actions">
      ${extraAction}
      ${monthSwitcher()}
    </div>
  </div>`;
}

// One labelled figure in a summary strip.
export function statCard(label, value, note, tone = '') {
  return `<div class="stat ${tone}">
    <span class="stat-label">${label}</span>
    <span class="stat-value">${value}</span>
    <span class="stat-note">${note}</span>
  </div>`;
}
