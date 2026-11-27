// The budget's working state and the arithmetic every view shares.
// State lives in memory only: the seed figures from data.js, plus any
// transaction a visitor adds, any plan amount they edit, and any goal
// contribution they make while the page is open.

import { CATEGORIES, MONTHS, SEED_TRANSACTIONS, START_BUDGETS, START_GOALS, START_MONTHLY_BUDGETS, categoryById } from './data.js';
import { csvCell } from './format.js';

let nextId = 1;
function seedRows() {
  return SEED_TRANSACTIONS.map(([date, label, category, amount]) => ({
    id: nextId++, date, label, category, amount,
  }));
}

function seedMonthlyBudgets() {
  const byMonth = {};
  for (const m of MONTHS) {
    byMonth[m] = { ...(START_MONTHLY_BUDGETS[m] ?? START_BUDGETS) };
  }
  return byMonth;
}

const initialBudgetsByMonth = seedMonthlyBudgets();
const initialMonth = MONTHS[MONTHS.length - 1];

export const state = {
  month: initialMonth,
  transactions: seedRows(),
  budgetsByMonth: initialBudgetsByMonth,
  budgets: initialBudgetsByMonth[initialMonth],
  goals: START_GOALS.map((g) => ({ ...g })),
  activityFilter: { query: '', category: 'all' },
};

export function setActivityFilter(patch) {
  state.activityFilter = { ...state.activityFilter, ...patch };
}

export function resetActivityFilter() {
  state.activityFilter = { query: '', category: 'all' };
}

export function setMonth(key) {
  if (MONTHS.includes(key)) {
    state.month = key;
    state.budgets = state.budgetsByMonth[key];
    resetActivityFilter();
  }
}

export function previousMonth(month = state.month) {
  const idx = MONTHS.indexOf(month);
  return idx > 0 ? MONTHS[idx - 1] : null;
}

export function monthBudgets(month = state.month) {
  return state.budgetsByMonth[month] ?? state.budgets;
}

export function monthTransactions(month = state.month) {
  return state.transactions
    .filter((t) => t.date.startsWith(month))
    .sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : a.id - b.id));
}

export function addTransaction({ date, label, category, amount }) {
  const row = { id: nextId++, date, label, category, amount };
  state.transactions.push(row);
  return row;
}

export function removeTransaction(id) {
  state.transactions = state.transactions.filter((t) => t.id !== id);
}

export function setBudget(categoryId, amount, month = state.month) {
  const target = monthBudgets(month);
  if (categoryId in target && amount >= 0) target[categoryId] = amount;
}

export function contribute(goalId, amount) {
  const goal = state.goals.find((g) => g.id === goalId);
  if (goal) goal.saved = Math.min(goal.target, goal.saved + amount);
}

// Totals for one month: income in, spending out (positive), and the
// difference left over.
export function monthTotals(month = state.month) {
  let income = 0;
  let spent = 0;
  for (const t of monthTransactions(month)) {
    if (t.amount >= 0) income += t.amount;
    else spent += -t.amount;
  }
  return { income, spent, left: income - spent };
}

// Spending per expense category for one month, biggest first, with the
// planned amount beside it and the prior month's plan and spending for comparison.
export function categoryRows(month = state.month) {
  const spentBy = new Map();
  const countBy = new Map();
  for (const t of monthTransactions(month)) {
    if (t.amount < 0) {
      spentBy.set(t.category, (spentBy.get(t.category) ?? 0) + -t.amount);
      countBy.set(t.category, (countBy.get(t.category) ?? 0) + 1);
    }
  }
  const currentBudgets = monthBudgets(month);
  const prev = previousMonth(month);
  const prevBudgets = prev ? monthBudgets(prev) : null;
  const prevSpentBy = new Map();
  if (prev) {
    for (const t of monthTransactions(prev)) {
      if (t.amount < 0) prevSpentBy.set(t.category, (prevSpentBy.get(t.category) ?? 0) + -t.amount);
    }
  }
  return CATEGORIES
    .filter((c) => c.kind === 'expense')
    .map((c) => {
      const spent = Math.round((spentBy.get(c.id) ?? 0) * 100) / 100;
      const budget = currentBudgets[c.id] ?? 0;
      const prevBudget = prevBudgets ? (prevBudgets[c.id] ?? 0) : null;
      const budgetDelta = prevBudget === null ? null : Math.round((budget - prevBudget) * 100) / 100;
      const prevSpent = prev ? Math.round((prevSpentBy.get(c.id) ?? 0) * 100) / 100 : null;
      const spentDelta = prevSpent === null ? null : Math.round((spent - prevSpent) * 100) / 100;
      const remaining = Math.round((budget - spent) * 100) / 100;
      return {
        category: c,
        spent,
        count: countBy.get(c.id) ?? 0,
        budget,
        prevBudget,
        budgetDelta,
        prevSpent,
        spentDelta,
        remaining,
      };
    })
    .sort((a, b) => b.spent - a.spent);
}

// Month-over-month totals comparison (income, spending, saved/left over).
export function monthComparison(month = state.month) {
  const current = monthTotals(month);
  const prev = previousMonth(month);
  if (!prev) {
    return { current, prev: null, previous: null, deltas: null };
  }
  const previous = monthTotals(prev);
  return {
    current,
    prev,
    previous,
    deltas: {
      income: Math.round((current.income - previous.income) * 100) / 100,
      spent: Math.round((current.spent - previous.spent) * 100) / 100,
      left: Math.round((current.left - previous.left) * 100) / 100,
    },
  };
}

// Overall savings summary across all goals.
export function goalsSummary(goals = state.goals) {
  const savedTotal = Math.round(goals.reduce((sum, g) => sum + g.saved, 0) * 100) / 100;
  const targetTotal = Math.round(goals.reduce((sum, g) => sum + g.target, 0) * 100) / 100;
  const remainingTotal = Math.round(Math.max(0, targetTotal - savedTotal) * 100) / 100;
  const overallShare = targetTotal > 0 ? savedTotal / targetTotal : 0;
  const fundedCount = goals.filter((g) => g.saved >= g.target).length;
  return {
    savedTotal,
    targetTotal,
    remainingTotal,
    overallShare,
    fundedCount,
    totalCount: goals.length,
  };
}

// Export a month's transactions (chronological) as RFC 4180 CSV.
export function transactionsToCsv(month = state.month) {
  const rows = monthTransactions(month);
  const lines = ['Date,Description,Category,Type,Amount'];
  for (const t of rows) {
    const cat = categoryById(t.category);
    const type = t.amount >= 0 ? 'Income' : 'Expense';
    lines.push([
      csvCell(t.date),
      csvCell(t.label),
      csvCell(cat.label),
      csvCell(type),
      csvCell(t.amount.toFixed(2)),
    ].join(','));
  }
  return lines.join('\r\n');
}

export function totalBudget(month = state.month) {
  return Object.values(monthBudgets(month)).reduce((sum, v) => sum + v, 0);
}

// Income and spending grouped by week of the month (1–7, 8–14, 15–21,
// 22–end), for the cash-flow chart.
export function weeklyFlow(month = state.month) {
  const weeks = [
    { label: 'Week 1', income: 0, spent: 0 },
    { label: 'Week 2', income: 0, spent: 0 },
    { label: 'Week 3', income: 0, spent: 0 },
    { label: 'Week 4', income: 0, spent: 0 },
  ];
  for (const t of monthTransactions(month)) {
    const day = Number(t.date.slice(8, 10));
    const slot = weeks[Math.min(3, Math.floor((day - 1) / 7))];
    if (t.amount >= 0) slot.income += t.amount;
    else slot.spent += -t.amount;
  }
  return weeks;
}

// Days in a "2026-11" month, and how many of them are left after today
// (for the month in progress) — used by the safe-to-spend figure.
export function daysInMonth(key) {
  const [year, month] = key.split('-').map(Number);
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

// Signed count of whole months from fromYm ("YYYY-MM") to toYm ("YYYY-MM").
export function monthsBetween(fromYm, toYm) {
  const [y1, m1] = fromYm.split('-').map(Number);
  const [y2, m2] = toYm.split('-').map(Number);
  return (y2 - y1) * 12 + (m2 - m1);
}
