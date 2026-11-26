// The household's own figures: categories, the monthly plan, three
// months of transactions, the bills that are coming, and savings goals.
// One household of three — two earners and a school-age child — in a
// rented flat. Amounts are dollars; expenses are negative in the lists.

export const CATEGORIES = [
  { id: 'paycheck', label: 'Paycheck', kind: 'income', color: '#2e7d4f' },
  { id: 'side-income', label: 'Side income', kind: 'income', color: '#57a773' },
  { id: 'groceries', label: 'Groceries', kind: 'expense', color: '#e07a3f' },
  { id: 'housing', label: 'Housing', kind: 'expense', color: '#8a5a33' },
  { id: 'utilities', label: 'Utilities & bills', kind: 'expense', color: '#c9a227' },
  { id: 'transport', label: 'Transport', kind: 'expense', color: '#4f7fa8' },
  { id: 'dining', label: 'Dining out', kind: 'expense', color: '#d1607a' },
  { id: 'health', label: 'Health', kind: 'expense', color: '#3fa8a0' },
  { id: 'home-family', label: 'Home & family', kind: 'expense', color: '#7a6fb0' },
  { id: 'fun', label: 'Fun & outings', kind: 'expense', color: '#b0526b' },
  { id: 'subscriptions', label: 'Subscriptions', kind: 'expense', color: '#6b8e5a' },
];

export function categoryById(id) {
  return CATEGORIES.find((c) => c.id === id) ?? CATEGORIES[2];
}

// The plan: what the household aims to spend in each expense category
// in a month. Editable on the Budget plan page.
export const START_BUDGETS = {
  groceries: 620,
  housing: 1520,
  utilities: 260,
  transport: 190,
  dining: 240,
  health: 170,
  'home-family': 210,
  fun: 180,
  subscriptions: 64,
};

// Monthly plans across the recorded months so month-over-month plan
// changes can be tracked alongside actual spending.
export const START_MONTHLY_BUDGETS = {
  '2026-09': {
    groceries: 600,
    housing: 1520,
    utilities: 240,
    transport: 180,
    dining: 220,
    health: 150,
    'home-family': 190,
    fun: 200,
    subscriptions: 64,
  },
  '2026-10': {
    groceries: 600,
    housing: 1520,
    utilities: 250,
    transport: 200,
    dining: 260,
    health: 160,
    'home-family': 230,
    fun: 180,
    subscriptions: 64,
  },
  '2026-11': { ...START_BUDGETS },
};

// The months the switcher can visit, oldest first. The last one is the
// month in progress, so its figures are month-to-date.
export const MONTHS = ['2026-09', '2026-10', '2026-11'];
export const CURRENT_MONTH = '2026-11';
export const TODAY = '2026-11-26';

// One row per transaction: [date, description, category id, amount].
// Income is positive, spending negative.
export const SEED_TRANSACTIONS = [
  // September 2026
  ['2026-09-01', 'Rent — Maple Court flat', 'housing', -1450],
  ['2026-09-01', 'Paycheck — Maya, design studio', 'paycheck', 2480],
  ['2026-09-03', 'Weekly shop — Green Basket', 'groceries', -118.4],
  ['2026-09-05', 'Electric bill — October estimate settled', 'utilities', -88.2],
  ['2026-09-06', 'Farmers market — fruit and eggs', 'groceries', -36.5],
  ['2026-09-08', 'Bus passes — two monthly', 'transport', -98],
  ['2026-09-10', 'Paycheck — Tom, depot shifts', 'paycheck', 1960],
  ['2026-09-12', 'Weekly shop — Green Basket', 'groceries', -124.9],
  ['2026-09-13', 'Dinner — noodle bar with friends', 'dining', -54],
  ['2026-09-15', 'Internet — fibre plan', 'utilities', -59],
  ['2026-09-16', 'School shoes for June', 'home-family', -62],
  ['2026-09-19', 'Weekly shop — Green Basket', 'groceries', -109.75],
  ['2026-09-20', 'Cinema — family matinee', 'fun', -38],
  ['2026-09-21', 'Pharmacy — prescriptions', 'health', -44.6],
  ['2026-09-22', 'Water and sewer bill', 'utilities', -47.3],
  ['2026-09-24', 'Freelance layout job — Maya', 'side-income', 320],
  ['2026-09-26', 'Weekly shop — Green Basket', 'groceries', -121.3],
  ['2026-09-27', 'Lunch out — bakery near the park', 'dining', -28.5],
  ['2026-09-28', 'Music and cloud storage plans', 'subscriptions', -31.98],
  ['2026-09-29', 'Train tickets — day trip to the coast', 'transport', -46],
  ['2026-09-30', 'Household basics — detergent, bulbs', 'home-family', -33.4],
  // October 2026
  ['2026-10-01', 'Rent — Maple Court flat', 'housing', -1450],
  ['2026-10-01', 'Paycheck — Maya, design studio', 'paycheck', 2480],
  ['2026-10-03', 'Weekly shop — Green Basket', 'groceries', -126.2],
  ['2026-10-05', 'Electric bill', 'utilities', -92.6],
  ['2026-10-07', 'Bus passes — two monthly', 'transport', -98],
  ['2026-10-09', 'Weekly shop — Green Basket', 'groceries', -115.8],
  ['2026-10-10', 'Paycheck — Tom, depot shifts', 'paycheck', 2015],
  ['2026-10-11', 'Birthday dinner — Tom', 'dining', -86],
  ['2026-10-14', 'Dentist — check-up and clean', 'health', -95],
  ['2026-10-15', 'Internet — fibre plan', 'utilities', -59],
  ['2026-10-16', 'Weekly shop — Green Basket', 'groceries', -131.45],
  ['2026-10-18', 'Winter coats — June and Tom', 'home-family', -148],
  ['2026-10-21', 'Museum tickets — science exhibition', 'fun', -42],
  ['2026-10-22', 'Water and sewer bill', 'utilities', -49.8],
  ['2026-10-23', 'Weekly shop — Green Basket', 'groceries', -119.6],
  ['2026-10-24', 'Car share — weekend hire', 'transport', -58],
  ['2026-10-25', 'Coffee and cake — Sunday walk', 'dining', -19.5],
  ['2026-10-27', 'Sold the old bookshelf', 'side-income', 45],
  ['2026-10-28', 'Music and cloud storage plans', 'subscriptions', -31.98],
  ['2026-10-29', 'Weekly shop — Green Basket', 'groceries', -108.3],
  ['2026-10-30', 'Halloween costume bits for June', 'home-family', -24.5],
  ['2026-10-31', 'Pharmacy — cold remedies', 'health', -18.9],
  // November 2026 (month to date, today is the 26th)
  ['2026-11-01', 'Rent — Maple Court flat', 'housing', -1450],
  ['2026-11-01', 'Paycheck — Maya, design studio', 'paycheck', 2480],
  ['2026-11-02', 'Weekly shop — Green Basket', 'groceries', -122.6],
  ['2026-11-04', 'Electric bill', 'utilities', -94.1],
  ['2026-11-05', 'Bus passes — two monthly', 'transport', -98],
  ['2026-11-07', 'Weekly shop — Green Basket', 'groceries', -117.25],
  ['2026-11-08', 'Lunch — ramen place by the station', 'dining', -32],
  ['2026-11-10', 'Paycheck — Tom, depot shifts', 'paycheck', 2085],
  ['2026-11-11', 'Dentist — filling for Maya', 'health', -120],
  ['2026-11-12', 'Internet — fibre plan', 'utilities', -59],
  ['2026-11-14', 'Weekly shop — Green Basket', 'groceries', -128.9],
  ['2026-11-15', 'Swimming — family session', 'fun', -27],
  ['2026-11-16', 'School trip contribution — June', 'home-family', -45],
  ['2026-11-18', 'Freelance layout job — Maya', 'side-income', 260],
  ['2026-11-19', 'Water and sewer bill', 'utilities', -48.6],
  ['2026-11-21', 'Weekly shop — Green Basket', 'groceries', -112.4],
  ['2026-11-22', 'Dinner — pizza night at home', 'dining', -41.5],
  ['2026-11-23', 'Pharmacy — prescriptions', 'health', -39.8],
  ['2026-11-24', 'Train fares — visiting grandparents', 'transport', -52],
  ['2026-11-25', 'Music and cloud storage plans', 'subscriptions', -31.98],
  ['2026-11-25', 'Kettle — the old one gave up', 'home-family', -54],
  ['2026-11-26', 'Farmers market — vegetables and bread', 'groceries', -29.75],
];

// Bills still to come, shown on the Overview so nothing surprises.
export const UPCOMING_BILLS = [
  { date: '2026-11-28', label: 'Electric bill — estimated', category: 'utilities', amount: 96 },
  { date: '2026-12-01', label: 'Rent — Maple Court flat', category: 'housing', amount: 1450 },
  { date: '2026-12-03', label: 'Internet — fibre plan', category: 'utilities', amount: 59 },
  { date: '2026-12-06', label: 'Home insurance — quarterly', category: 'home-family', amount: 132 },
];

// Savings goals: what the leftover is for. Contribute buttons on the
// Goals page move money here in $25 steps.
export const START_GOALS = [
  { id: 'emergency', label: 'Emergency fund', note: 'Three months of essentials, so a bad month is not a crisis.', target: 6000, saved: 3850, color: '#2e7d4f', startDate: '2026-01', targetDate: '2027-07' },
  { id: 'trip', label: 'Spring family trip', note: 'Four nights by the sea in April, trains included.', target: 1800, saved: 940, color: '#4f7fa8', startDate: '2026-06', targetDate: '2027-04' },
  { id: 'sofa', label: 'A sofa that fits the room', note: 'Replacing the one with the broken spring.', target: 900, saved: 410, color: '#e07a3f', startDate: '2026-05', targetDate: '2027-02' },
  { id: 'bike', label: "June's next bike", note: 'She has outgrown the current one — bought second-hand, sold on after.', target: 350, saved: 350, color: '#d1607a', startDate: '2026-07', targetDate: '2026-11' },
];
