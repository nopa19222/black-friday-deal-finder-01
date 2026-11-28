// Bargain Lantern — renders the deal finder from deals.js.
// Everything runs from local files: no fetch, no network, no tracking.

import { DEALS, SOURCES, CATEGORIES, STORES, VERDICT_LABELS, CHECKED_ON } from './deals.js';

const grid = document.getElementById('deal-grid');
const countLine = document.getElementById('result-count');
const emptyState = document.getElementById('empty-state');
const searchInput = document.getElementById('search');
const chipsBox = document.getElementById('category-chips');
const storeSelect = document.getElementById('store-filter');
const discountSelect = document.getElementById('discount-filter');
const sortSelect = document.getElementById('sort');

const state = { query: '', category: 'All', store: 'All', minDiscount: 0, sort: 'discount' };

export function discountOf(deal) {
  return Math.round((1 - deal.sale / deal.was) * 100);
}

export function savingOf(deal) {
  return deal.was - deal.sale;
}

export function formatMoney(amount) {
  const cents = Number.isInteger(amount) ? 0 : 2;
  return '$' + amount.toLocaleString('en-US', { minimumFractionDigits: cents, maximumFractionDigits: 2 });
}

function escapeHtml(text) {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function dealCard(deal) {
  const pct = discountOf(deal);
  const saved = savingOf(deal);
  const source = SOURCES[deal.source];
  const verdictLabel = VERDICT_LABELS[deal.verdict];
  const alsoAt = deal.alsoAt
    ? '<p class="also-at">Also at ' +
      deal.alsoAt.map((a) => escapeHtml(a.store) + ': ' + formatMoney(a.price)).join(', ') +
      ' (via ' + escapeHtml(SOURCES[deal.alsoAtSource].name) + ') — ' +
      (deal.alsoAt[0].price < deal.sale
        ? 'cheaper there'
        : deal.alsoAt[0].price === deal.sale
          ? 'the same price'
          : 'this one is cheaper') +
      '.</p>'
    : '';
  return (
    '<article class="card">' +
    '<div class="card-top"><span class="eyebrow">' + escapeHtml(deal.category) + '</span>' +
    '<span class="store-badge">' + escapeHtml(deal.store) + '</span></div>' +
    '<h3>' + escapeHtml(deal.name) + '</h3>' +
    '<div class="price-row"><span class="sale-price">' + formatMoney(deal.sale) + '</span>' +
    '<span class="was-price">' + formatMoney(deal.was) + '</span>' +
    '<span class="off-badge">-' + pct + '%</span></div>' +
    '<p class="save-line">You save ' + formatMoney(saved) + ' off the list price.</p>' +
    '<span class="verdict verdict-' + deal.verdict + '">' + escapeHtml(verdictLabel) + '</span>' +
    '<p class="evidence">' + escapeHtml(deal.note) + '</p>' +
    alsoAt +
    '<p class="checked">Checked ' + CHECKED_ON + ' · Price read at ' + escapeHtml(deal.store) +
    ' via <a href="' + source.url + '" target="_blank" rel="noopener">' + escapeHtml(source.name) + '</a>.</p>' +
    '<a class="view-deal" href="' + source.url + '" target="_blank" rel="noopener">View deal at ' +
    escapeHtml(deal.store) + ' &nearr;</a>' +
    '</article>'
  );
}

function filteredDeals() {
  const q = state.query.trim().toLowerCase();
  let list = DEALS.filter((deal) => {
    if (state.category !== 'All' && deal.category !== state.category) return false;
    if (state.store !== 'All' && deal.store !== state.store) return false;
    if (discountOf(deal) < state.minDiscount) return false;
    if (q && !(deal.name + ' ' + deal.store + ' ' + deal.category).toLowerCase().includes(q)) return false;
    return true;
  });
  const by = {
    discount: (a, b) => discountOf(b) - discountOf(a) || savingOf(b) - savingOf(a),
    saving: (a, b) => savingOf(b) - savingOf(a) || discountOf(b) - discountOf(a),
    'price-asc': (a, b) => a.sale - b.sale,
    'price-desc': (a, b) => b.sale - a.sale,
    name: (a, b) => a.name.localeCompare(b.name),
  }[state.sort];
  return list.sort(by);
}

function renderStats() {
  const totalSaved = DEALS.reduce((sum, deal) => sum + savingOf(deal), 0);
  const maxPct = Math.max(...DEALS.map(discountOf));
  const storeCount = new Set(DEALS.map((deal) => deal.store)).size;
  document.getElementById('stats').innerHTML =
    '<div class="stat"><b>' + DEALS.length + '</b><span>deals checked today</span></div>' +
    '<div class="stat"><b>' + storeCount + '</b><span>stores compared</span></div>' +
    '<div class="stat"><b>-' + maxPct + '%</b><span>biggest discount</span></div>' +
    '<div class="stat"><b>' + formatMoney(totalSaved) + '</b><span>total savings on list</span></div>';
}

function renderTopPicks() {
  const picks = [...DEALS]
    .sort((a, b) => {
      const rank = { 'new-low': 0, strong: 1, good: 2, routine: 3 };
      return rank[a.verdict] - rank[b.verdict] || discountOf(b) - discountOf(a);
    })
    .slice(0, 3);
  document.getElementById('top-picks').innerHTML = picks
    .map(
      (deal) =>
        '<div class="pick"><span class="pick-verdict">' + escapeHtml(VERDICT_LABELS[deal.verdict]) + '</span>' +
        '<h3>' + escapeHtml(deal.name) + '</h3>' +
        '<p>' + escapeHtml(deal.store) + ' · ' + escapeHtml(deal.note) + '</p>' +
        '<div class="pick-price">' + formatMoney(deal.sale) + '<s>' + formatMoney(deal.was) + '</s></div></div>',
    )
    .join('');
}

function renderSources() {
  document.getElementById('source-list').innerHTML = Object.values(SOURCES)
    .map(
      (source) =>
        '<li><a href="' + source.url + '" target="_blank" rel="noopener">' + escapeHtml(source.name) + '</a></li>',
    )
    .join('');
}

function render() {
  const list = filteredDeals();
  grid.innerHTML = list.map(dealCard).join('');
  emptyState.hidden = list.length > 0;
  countLine.textContent =
    list.length === DEALS.length
      ? 'Showing all ' + DEALS.length + ' deals — sorted by ' + sortSelect.options[sortSelect.selectedIndex].text.toLowerCase() + '.'
      : 'Showing ' + list.length + ' of ' + DEALS.length + ' deals.';
}

function buildChips() {
  chipsBox.innerHTML = CATEGORIES.map(
    (cat) =>
      '<button type="button" class="chip" data-category="' + escapeHtml(cat) + '" aria-pressed="' +
      (cat === state.category) + '">' + escapeHtml(cat) + '</button>',
  ).join('');
  chipsBox.querySelectorAll('.chip').forEach((chip) => {
    chip.addEventListener('click', () => {
      state.category = chip.dataset.category;
      buildChips();
      render();
    });
  });
}

function buildStoreSelect() {
  storeSelect.innerHTML = STORES.map(
    (store) => '<option value="' + escapeHtml(store) + '">' + escapeHtml(store === 'All' ? 'All stores' : store) + '</option>',
  ).join('');
}

searchInput.addEventListener('input', () => {
  state.query = searchInput.value;
  render();
});
storeSelect.addEventListener('change', () => {
  state.store = storeSelect.value;
  render();
});
discountSelect.addEventListener('change', () => {
  state.minDiscount = Number(discountSelect.value);
  render();
});
sortSelect.addEventListener('change', () => {
  state.sort = sortSelect.value;
  render();
});

buildChips();
buildStoreSelect();
renderStats();
renderTopPicks();
renderSources();
render();
