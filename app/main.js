// Hearth Ledger — the router and the wiring for every control.
// Hash routes: #/ overview, #/plan budget plan, #/activity transactions,
// #/goals savings goals. Every control on a page is wired here after the
// view renders: month switcher, add-transaction form, remove buttons,
// plan editors and goal contribution buttons.

import { categoryById } from './data.js';
import { parseAmount } from './format.js';
import { addTransaction, contribute, removeTransaction, setBudget, setMonth, state } from './store.js';
import { overviewView } from './views-overview.js';
import { planView } from './views-plan.js';
import { activityView } from './views-activity.js';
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

function wireControls() {
  for (const btn of document.querySelectorAll('[data-month-nav]')) {
    btn.addEventListener('click', () => {
      if (btn.dataset.monthNav) {
        setMonth(btn.dataset.monthNav);
        render();
      }
    });
  }

  for (const btn of document.querySelectorAll('[data-remove]')) {
    btn.addEventListener('click', () => {
      removeTransaction(Number(btn.dataset.remove));
      render();
    });
  }

  for (const btn of document.querySelectorAll('[data-budget-save]')) {
    btn.addEventListener('click', () => {
      const id = btn.dataset.budgetSave;
      const input = document.querySelector(`[data-budget-input="${id}"]`);
      const value = parseAmount(input.value);
      if (Number.isFinite(value)) {
        setBudget(id, value);
        render();
      } else {
        input.focus();
        input.select();
      }
    });
  }

  for (const btn of document.querySelectorAll('[data-contribute]')) {
    btn.addEventListener('click', () => {
      contribute(btn.dataset.contribute, 25);
      render();
    });
  }

  const form = document.getElementById('add-form');
  if (form) {
    const dateInput = form.elements.namedItem('date');
    dateInput.value = defaultDate();
    dateInput.min = `${state.month}-01`;
    dateInput.max = `${state.month}-31`;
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
      render();
    });
  }
}

// The add form starts on the month's last recorded day, or its 1st.
function defaultDate() {
  return `${state.month}-15`;
}

window.addEventListener('hashchange', render);
render();
