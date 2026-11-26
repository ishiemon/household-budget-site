// The budget's working state and the arithmetic every view shares.
// State lives in memory only: the seed figures from data.js, plus any
// transaction a visitor adds, any plan amount they edit, and any goal
// contribution they make while the page is open.

import { CATEGORIES, MONTHS, SEED_TRANSACTIONS, START_BUDGETS, START_GOALS, START_MONTHLY_BUDGETS } from './data.js';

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
};

export function setMonth(key) {
  if (MONTHS.includes(key)) {
    state.month = key;
    state.budgets = state.budgetsByMonth[key];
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
// planned amount beside it and the prior month's plan for comparison.
export function categoryRows(month = state.month) {
  const spentBy = new Map();
  for (const t of monthTransactions(month)) {
    if (t.amount < 0) spentBy.set(t.category, (spentBy.get(t.category) ?? 0) + -t.amount);
  }
  const currentBudgets = monthBudgets(month);
  const prev = previousMonth(month);
  const prevBudgets = prev ? monthBudgets(prev) : null;
  return CATEGORIES
    .filter((c) => c.kind === 'expense')
    .map((c) => {
      const budget = currentBudgets[c.id] ?? 0;
      const prevBudget = prevBudgets ? (prevBudgets[c.id] ?? 0) : null;
      const budgetDelta = prevBudget === null ? null : Math.round((budget - prevBudget) * 100) / 100;
      return {
        category: c,
        spent: Math.round((spentBy.get(c.id) ?? 0) * 100) / 100,
        budget,
        prevBudget,
        budgetDelta,
      };
    })
    .sort((a, b) => b.spent - a.spent);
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
