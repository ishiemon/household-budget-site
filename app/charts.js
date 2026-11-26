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
  const rInner = 64;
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
        `fill="${row.category.color}"><title>${row.category.label}: ${money(row.spent)} (${percent(total > 0 ? row.spent / total : 0)})</title></path>`,
      );
    }
    angle = end;
  }
  if (!paths.length) {
    paths.push(`<circle cx="${cx}" cy="${cy}" r="${(rOuter + rInner) / 2}" fill="none" stroke="#e3e7e1" stroke-width="${rOuter - rInner}"/>`);
  }
  return `<svg class="donut" viewBox="0 0 220 220" role="img" aria-label="Spending by category, total ${money(total)}">
    ${paths.join('\n')}
    <text x="${cx}" y="${cy - 8}" class="donut-total">${money(total)}</text>
    <text x="${cx}" y="${cy + 16}" class="donut-label">total spent</text>
  </svg>`;
}

// Horizontal paired bars: what was planned (pale) against what was
// spent (solid, red when over). rows: [{category, spent, budget}].
export function budgetBars(rows) {
  const width = 640;
  const rowH = 34;
  const labelW = 118;
  const valueW = 118;
  const barW = width - labelW - valueW;
  const max = Math.max(1, ...rows.map((r) => Math.max(r.spent, r.budget)));
  const body = rows.map((row, i) => {
    const y = i * rowH;
    const spentW = Math.max(2, (row.spent / max) * barW);
    const budgetW = Math.max(2, (row.budget / max) * barW);
    const over = row.spent > row.budget;
    return `<g>
      <text x="0" y="${y + 15}" class="bar-name">${row.category.label}</text>
      <rect x="${labelW}" y="${y + 3}" width="${budgetW.toFixed(1)}" height="7" rx="3.5" class="bar-plan"/>
      <rect x="${labelW}" y="${y + 14}" width="${spentW.toFixed(1)}" height="9" rx="4.5" fill="${over ? '#c0453e' : row.category.color}"/>
      <text x="${labelW + barW + 10}" y="${y + 22}" class="bar-value">${money(row.spent)} <tspan class="bar-of">of ${money(row.budget)}</tspan></text>
    </g>`;
  }).join('\n');
  return `<svg class="bars" viewBox="0 0 ${width} ${rows.length * rowH}" role="img" aria-label="Spending against the plan, by category">${body}</svg>`;
}

// Grouped columns of income (green) and spending (terracotta) per week.
export function weeklyChart(weeks) {
  const width = 640;
  const height = 210;
  const base = 178;
  const max = Math.max(100, ...weeks.map((w) => Math.max(w.income, w.spent)));
  const slot = width / weeks.length;
  const body = weeks.map((week, i) => {
    const cx = slot * i + slot / 2;
    const inH = (week.income / max) * 140;
    const outH = (week.spent / max) * 140;
    return `<g>
      <rect x="${(cx - 34).toFixed(1)}" y="${(base - inH).toFixed(1)}" width="30" height="${inH.toFixed(1)}" rx="4" class="col-in"/>
      <rect x="${(cx + 4).toFixed(1)}" y="${(base - outH).toFixed(1)}" width="30" height="${outH.toFixed(1)}" rx="4" class="col-out"/>
      <text x="${cx}" y="${base - inH - 8}" class="col-value">${money(week.income)}</text>
      <text x="${cx}" y="${base - outH - 8}" class="col-value col-value-out">${money(week.spent)}</text>
      <text x="${cx}" y="${base + 22}" class="col-name">${week.label}</text>
    </g>`;
  }).join('\n');
  return `<svg class="weekly" viewBox="0 0 ${width} ${height}" role="img" aria-label="Income and spending by week">
    <line x1="0" y1="${base}" x2="${width}" y2="${base}" class="axis"/>
    ${body}</svg>`;
}

// A small progress bar used in lists (plan page, goals page).
export function progressBar(share, color) {
  const clamped = Math.max(0, Math.min(1, share));
  return `<span class="progress"><span class="progress-fill" style="width:${(clamped * 100).toFixed(1)}%;background:${color}"></span></span>`;
}
