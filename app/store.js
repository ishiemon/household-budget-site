// The budget's working state and the arithmetic every view shares.
// State lives in memory only: the seed figures from data.js, plus any
// transaction a visitor adds, any plan amount they edit, and any goal
// contribution they make while the page is open.

import { CATEGORIES, MONTHS, SEED_TRANSACTIONS, START_BUDGETS, START_GOALS } from './data.js';

let nextId = 1;
function seedRows() {
  return SEED_TRANSACTIONS.map(([date, label, category, amount]) => ({
    id: nextId++, date, label, category, amount,
  }));
}

export const state = {
  month: MONTHS[MONTHS.length - 1],
  transactions: seedRows(),
  budgets: { ...START_BUDGETS },
  goals: START_GOALS.map((g) => ({ ...g })),
};

export function setMonth(key) {
  if (MONTHS.includes(key)) state.month = key;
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

export function setBudget(categoryId, amount) {
  if (categoryId in state.budgets && amount >= 0) state.budgets[categoryId] = amount;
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
// planned amount beside it. Income categories are left out.
export function categoryRows(month = state.month) {
  const spentBy = new Map();
  for (const t of monthTransactions(month)) {
    if (t.amount < 0) spentBy.set(t.category, (spentBy.get(t.category) ?? 0) + -t.amount);
  }
  return CATEGORIES
    .filter((c) => c.kind === 'expense')
    .map((c) => ({
      category: c,
      spent: Math.round((spentBy.get(c.id) ?? 0) * 100) / 100,
      budget: state.budgets[c.id] ?? 0,
    }))
    .sort((a, b) => b.spent - a.spent);
}

export function totalBudget() {
  return Object.values(state.budgets).reduce((sum, v) => sum + v, 0);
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
