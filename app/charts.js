// Charts drawn in code as inline SVG: a spending donut, budget-versus-
// actual bars, weekly cash-flow columns, and a goal progress ring.
// No chart library, no images — the numbers come from store.js.

import { money, percent } from './format.js';

const TAU = Math.PI * 2;

function polar(cx, cy, r, angle) {
  return [cx + r * Math.cos(angle), cy + r * Math.sin(angle)];
}

// A donut of spending by category. rows: [{category, spent}] biggest
// first; slices under 4% are grouped into "Everything else" so the ring
// stays readable. The month's total sits in the middle.
export function donutChart(rows, total) {
  const shown = [];
  let rest = 0;
  for (const row of rows) {
    if (total > 0 && row.spent / total >= 0.04) shown.push(row);
    else rest += row.spent;
  }
  if (rest > 0) shown.push({ category: { label: 'Everything else', color: '#b9beb9' }, spent: rest });

  const cx = 110;
  const cy = 110;
  const rOuter = 100;
  const rInner = 68;
  let angle = -Math.PI / 2;
  const paths = [];
  for (const row of shown) {
    const sweep = total > 0 ? (row.spent / total) * TAU : 0;
    const end = angle + sweep;
    if (sweep > 0.003) {
      const [x1, y1] = polar(cx, cy, rOuter, angle);
      const [x2, y2] = polar(cx, cy, rOuter, end);
      const [x3, y3] = polar(cx, cy, rInner, end);
      const [x4, y4] = polar(cx, cy, rInner, angle);
      const large = sweep > Math.PI ? 1 : 0;
      paths.push(
        `<path d="M ${x1.toFixed(1)} ${y1.toFixed(1)} A ${rOuter} ${rOuter} 0 ${large} 1 ${x2.toFixed(1)} ${y2.toFixed(1)} ` +
        `L ${x3.toFixed(1)} ${y3.toFixed(1)} A ${rInner} ${rInner} 0 ${large} 0 ${x4.toFixed(1)} ${y4.toFixed(1)} Z" ` +
        `fill="${row.category.color}" stroke="#fffdf8" stroke-width="1.5"><title>${row.category.label}: ${money(row.spent)} (${percent(total > 0 ? row.spent / total : 0)})</title></path>`,
      );
    }
    angle = end;
  }
  if (!paths.length) {
    paths.push(`<circle cx="${cx}" cy="${cy}" r="${(rOuter + rInner) / 2}" fill="none" stroke="#e3e7e1" stroke-width="${rOuter - rInner}"/>`);
  }
  return `<svg class="donut" viewBox="0 0 220 220" role="img" aria-label="Spending by category, total ${money(total)}">
    ${paths.join('\n')}
    <text x="${cx}" y="${cy - 7}" class="donut-total">${money(total)}</text>
    <text x="${cx}" y="${cy + 14}" class="donut-label">TOTAL SPENT</text>
  </svg>`;
}

// Horizontal paired bars: what was planned (pale) against what was
// spent (solid, red when over). rows: [{category, spent, budget}].
export function budgetBars(rows) {
  const width = 640;
  const rowH = 29;
  const labelW = 118;
  const valueW = 132;
  const barW = width - labelW - valueW;
  const max = Math.max(1, ...rows.map((r) => Math.max(r.spent, r.budget)));
  const body = rows.map((row, i) => {
    const y = i * rowH;
    const spentW = Math.max(2, (row.spent / max) * barW);
    const budgetW = Math.max(2, (row.budget / max) * barW);
    const over = row.spent > row.budget;
    const share = row.budget > 0 ? row.spent / row.budget : 0;
    return `<g>
      <title>${row.category.label}: ${money(row.spent)} spent of ${money(row.budget)} plan (${percent(share)})</title>
      <text x="0" y="${y + 16}" class="bar-name">${row.category.label}</text>
      <rect x="${labelW}" y="${y + 3}" width="${budgetW.toFixed(1)}" height="6" rx="3" class="bar-plan"/>
      <rect x="${labelW}" y="${y + 12}" width="${spentW.toFixed(1)}" height="8.5" rx="4.25" fill="${over ? '#c0453e' : row.category.color}"/>
      <text x="${labelW + barW + 12}" y="${y + 19}" class="bar-value">${money(row.spent)} <tspan class="bar-of">of ${money(row.budget)}</tspan></text>
    </g>`;
  }).join('\n');
  return `<svg class="bars" viewBox="0 0 ${width} ${rows.length * rowH}" role="img" aria-label="Spending against the plan, by category">${body}</svg>`;
}

// Grouped columns of income (green) and spending (terracotta) per week.
export function weeklyChart(weeks) {
  const width = 640;
  const height = 212;
  const base = 180;
  const plotH = 128;
  const max = Math.max(100, ...weeks.map((w) => Math.max(w.income, w.spent)));
  const slot = width / weeks.length;
  const guides = [0.5, 1].map((frac) => {
    const y = (base - frac * plotH).toFixed(1);
    return `<line x1="0" y1="${y}" x2="${width}" y2="${y}" class="grid-line"/>`;
  }).join('\n');
  const body = weeks.map((week, i) => {
    const cx = slot * i + slot / 2;
    const inH = (week.income / max) * plotH;
    const outH = (week.spent / max) * plotH;
    const net = week.income - week.spent;
    const netText = `${net < 0 ? '-' : '+'}${money(Math.abs(net))}`;
    const inLabel = week.income > 0
      ? `<text x="${(cx - 19).toFixed(1)}" y="${Math.max(14, base - inH - 7).toFixed(1)}" class="col-value">${money(week.income)}</text>`
      : '';
    const outLabel = week.spent > 0
      ? `<text x="${(cx + 19).toFixed(1)}" y="${Math.max(14, base - outH - 7).toFixed(1)}" class="col-value col-value-out">${money(week.spent)}</text>`
      : '';
    return `<g>
      <title>${week.label}: ${money(week.income)} in, ${money(week.spent)} out (${netText} net)</title>
      <rect x="${(cx - 34).toFixed(1)}" y="${(base - inH).toFixed(1)}" width="30" height="${inH.toFixed(1)}" rx="4" class="col-in"/>
      <rect x="${(cx + 4).toFixed(1)}" y="${(base - outH).toFixed(1)}" width="30" height="${outH.toFixed(1)}" rx="4" class="col-out"/>
      ${inLabel}
      ${outLabel}
      <text x="${cx}" y="${base + 22}" class="col-name">${week.label}</text>
    </g>`;
  }).join('\n');
  return `<svg class="weekly" viewBox="0 0 ${width} ${height}" role="img" aria-label="Income and spending by week">
    ${guides}
    <line x1="0" y1="${base}" x2="${width}" y2="${base}" class="axis"/>
    ${body}</svg>`;
}

// Circular progress ring for savings goals.
export function goalRing(share, color, label = 'Goal progress') {
  const clamped = Math.max(0, Math.min(1, share));
  const r = 30;
  const c = TAU * r;
  const offset = c * (1 - clamped);
  return `<svg class="goal-ring" viewBox="0 0 76 76" role="img" aria-label="${label}: ${percent(share)}">
    <circle cx="38" cy="38" r="${r}" fill="none" stroke="#eee7d5" stroke-width="7"/>
    <circle cx="38" cy="38" r="${r}" fill="none" stroke="${color}" stroke-width="7" stroke-linecap="round"
      stroke-dasharray="${c.toFixed(2)}" stroke-dashoffset="${offset.toFixed(2)}" transform="rotate(-90 38 38)"/>
    <text x="38" y="42" class="goal-ring-pct">${percent(share)}</text>
  </svg>`;
}

// A small progress bar used in lists (plan page, goals page), with an
// optional pace marker showing where progress ought to be by now.
export function progressBar(share, color, expectedShare = null) {
  const clamped = Math.max(0, Math.min(1, share));
  const marker = expectedShare !== null
    ? `<span class="progress-pace" style="left:${(Math.max(0.02, Math.min(0.98, expectedShare)) * 100).toFixed(1)}%" title="Expected pace by now: ${percent(expectedShare)}"></span>`
    : '';
  return `<span class="progress"><span class="progress-fill" style="width:${(clamped * 100).toFixed(1)}%;background:${color}"></span>${marker}</span>`;
}
