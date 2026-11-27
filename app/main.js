// Hearth Ledger — the router and the wiring for every control.
// Hash routes: #/ overview, #/plan budget plan, #/activity transactions,
// #/goals savings goals. Every control on a page is wired here after the
// view renders: month switcher, print, CSV export, transaction search/chips,
// add-transaction form, remove buttons, plan editors and goal buttons.

import { categoryById } from './data.js';
import { parseAmount } from './format.js';
import {
  addTransaction,
  contribute,
  daysInMonth,
  monthTransactions,
  removeTransaction,
  resetActivityFilter,
  setActivityFilter,
  setBudget,
  setMonth,
  state,
  transactionsToCsv,
} from './store.js';
import { overviewView } from './views-overview.js';
import { planView } from './views-plan.js';
import { activityView, renderActivityListContent } from './views-activity.js';
import { goalsView } from './views-goals.js';

const ROUTES = {
  '/': { nav: 'overview', view: overviewView },
  '/plan': { nav: 'plan', view: planView },
  '/activity': { nav: 'activity', view: activityView },
  '/goals': { nav: 'goals', view: goalsView },
};

function currentRoute() {
  const hash = window.location.hash.replace(/^#/, '') || '/';
  return ROUTES[hash] ? hash : '/';
}

function render() {
  const route = ROUTES[currentRoute()];
  document.getElementById('app').innerHTML = route.view(state);
  for (const link of document.querySelectorAll('[data-nav]')) {
    link.classList.toggle('active', link.dataset.nav === route.nav);
  }
  wireControls();
  window.scrollTo(0, 0);
}

function wireRemoveButtons() {
  for (const btn of document.querySelectorAll('[data-remove]')) {
    btn.addEventListener('click', () => {
      removeTransaction(Number(btn.dataset.remove));
      render();
    });
  }
}

function refreshActivityList() {
  const listEl = document.querySelector('.txns.full');
  if (!listEl) return;
  const { listHtml, statusText, isFiltered } = renderActivityListContent(state);
  listEl.innerHTML = listHtml;

  const statusEl = document.getElementById('filter-status');
  if (statusEl) {
    statusEl.textContent = statusText;
    statusEl.hidden = !isFiltered;
  }
  const clearBtn = document.querySelector('.txn-filters [data-clear-filters]');
  if (clearBtn) clearBtn.hidden = !isFiltered;

  wireRemoveButtons();
  for (const inlineClear of listEl.querySelectorAll('[data-clear-filters]')) {
    inlineClear.addEventListener('click', clearActivityFilters);
  }
}

function syncFilterChipState() {
  const activeCat = state.activityFilter?.category ?? 'all';
  for (const chip of document.querySelectorAll('[data-filter-cat]')) {
    const active = chip.dataset.filterCat === activeCat;
    chip.classList.toggle('active', active);
    chip.setAttribute('aria-pressed', String(active));
  }
}

function clearActivityFilters() {
  resetActivityFilter();
  const searchInput = document.getElementById('txn-search');
  if (searchInput) searchInput.value = '';
  syncFilterChipState();
  refreshActivityList();
}

function downloadMonthCsv() {
  const csv = transactionsToCsv(state.month);
  const blob = new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `hearth-ledger-${state.month}.csv`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function wireControls() {
  for (const btn of document.querySelectorAll('[data-month-nav]')) {
    btn.addEventListener('click', () => {
      if (btn.dataset.monthNav) {
        setMonth(btn.dataset.monthNav);
        render();
      }
    });
  }

  for (const btn of document.querySelectorAll('[data-print]')) {
    btn.addEventListener('click', () => window.print());
  }

  for (const btn of document.querySelectorAll('[data-export-csv]')) {
    btn.addEventListener('click', downloadMonthCsv);
  }

  wireRemoveButtons();

  for (const btn of document.querySelectorAll('[data-budget-save]')) {
    const id = btn.dataset.budgetSave;
    const input = document.querySelector(`[data-budget-input="${id}"]`);
    const saveBudget = () => {
      const value = parseAmount(input.value);
      if (Number.isFinite(value)) {
        setBudget(id, value);
        render();
      } else {
        input.focus();
        input.select();
      }
    };
    btn.addEventListener('click', saveBudget);
    if (input) {
      input.addEventListener('keydown', (event) => {
        if (event.key === 'Enter') {
          event.preventDefault();
          saveBudget();
        }
      });
    }
  }

  for (const btn of document.querySelectorAll('[data-contribute]')) {
    btn.addEventListener('click', () => {
      contribute(btn.dataset.contribute, 25);
      render();
    });
  }

  const searchInput = document.getElementById('txn-search');
  if (searchInput) {
    searchInput.addEventListener('input', () => {
      setActivityFilter({ query: searchInput.value });
      refreshActivityList();
    });
  }

  for (const chip of document.querySelectorAll('[data-filter-cat]')) {
    chip.addEventListener('click', () => {
      setActivityFilter({ category: chip.dataset.filterCat });
      syncFilterChipState();
      refreshActivityList();
    });
  }

  for (const clearBtn of document.querySelectorAll('[data-clear-filters]')) {
    clearBtn.addEventListener('click', clearActivityFilters);
  }

  const form = document.getElementById('add-form');
  if (form) {
    const dateInput = form.elements.namedItem('date');
    const maxDay = String(daysInMonth(state.month)).padStart(2, '0');
    dateInput.value = defaultDate();
    dateInput.min = `${state.month}-01`;
    dateInput.max = `${state.month}-${maxDay}`;
    form.addEventListener('submit', (event) => {
      event.preventDefault();
      const error = document.getElementById('form-error');
      const fail = (message) => {
        error.textContent = message;
        error.hidden = false;
      };
      const date = dateInput.value;
      const label = form.elements.namedItem('label').value.trim();
      const category = form.elements.namedItem('category').value;
      const amount = parseAmount(form.elements.namedItem('amount').value);
      if (!date || !date.startsWith(state.month)) return fail('Pick a date in the month you are looking at.');
      if (!label) return fail('Say what the transaction was.');
      if (!Number.isFinite(amount) || amount <= 0) return fail('Enter an amount above zero, like 42 or 42.50.');
      const signed = categoryById(category).kind === 'income' ? amount : -amount;
      addTransaction({ date, label, category, amount: signed });
      resetActivityFilter();
      render();
    });
  }
}

// The add form starts on the month's last recorded day, or its 1st.
function defaultDate() {
  const rows = monthTransactions(state.month);
  return rows.length ? rows[rows.length - 1].date : `${state.month}-01`;
}

window.addEventListener('hashchange', render);
render();
