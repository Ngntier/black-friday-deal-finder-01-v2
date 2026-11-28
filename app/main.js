// DealHound v2 — one clear job: wire the page together.
// It fills the filter dropdowns, keeps the filter state, renders the list or a
// deal detail page from the hash route, and reads the query string so a link can
// open the board already filtered (handy for sharing one category or store).

import { deals } from "./data.js";
import {
  applyFilters,
  boardStats,
  distinctValues,
} from "./filters.js";
import {
  findDeal,
  renderDealDetail,
  renderDealList,
  renderNotFound,
  renderResultLine,
  renderStats,
} from "./views.js";

const app = document.getElementById("app");
const statsBox = document.getElementById("stats");
const resultLine = document.getElementById("resultLine");
const searchInput = document.getElementById("q");
const categorySelect = document.getElementById("category");
const storeSelect = document.getElementById("store");
const minDiscountSelect = document.getElementById("minDiscount");
const sortSelect = document.getElementById("sort");
const resetButton = document.getElementById("resetFilters");
const filtersBar = document.querySelector(".filters");

// Start from the query string, so ?category=TVs&store=Best+Buy opens filtered.
function stateFromQuery() {
  const params = new URLSearchParams(window.location.search);
  return {
    query: params.get("q") ?? "",
    category: params.get("category") ?? "All",
    store: params.get("store") ?? "All",
    minDiscount: Number(params.get("min") ?? 0),
    sort: params.get("sort") ?? "discount",
  };
}

const state = stateFromQuery();

// One option per distinct value, plus the "All" catch-all at the top.
function fillSelect(select, values, current) {
  select.innerHTML = "";
  const all = document.createElement("option");
  all.value = "All";
  all.textContent = "All";
  select.append(all);
  for (const value of values) {
    const option = document.createElement("option");
    option.value = value;
    option.textContent = value;
    select.append(option);
  }
  select.value = values.includes(current) ? current : "All";
}

function readStateFromControls() {
  state.query = searchInput.value;
  state.category = categorySelect.value;
  state.store = storeSelect.value;
  state.minDiscount = Number(minDiscountSelect.value);
  state.sort = sortSelect.value;
}

function render() {
  const visible = applyFilters(state);
  resultLine.textContent = renderResultLine(visible, deals.length, state);
  const hash = window.location.hash;
  if (hash.startsWith("#/deal/")) {
    const id = decodeURIComponent(hash.slice("#/deal/".length));
    const deal = findDeal(id);
    app.innerHTML = deal ? renderDealDetail(deal) : renderNotFound(id);
    resultLine.textContent = deal ? `Deal detail: ${deal.title}.` : `No deal found.`;
    return;
  }
  app.innerHTML = renderDealList(visible);
}

function rerenderFromControls() {
  readStateFromControls();
  render();
}

function resetFilters() {
  state.query = "";
  state.category = "All";
  state.store = "All";
  state.minDiscount = 0;
  state.sort = "discount";
  searchInput.value = "";
  categorySelect.value = "All";
  storeSelect.value = "All";
  minDiscountSelect.value = "0";
  sortSelect.value = "discount";
  render();
}

// Fill the board once, then keep it live as the shopper types and picks.
statsBox.innerHTML = renderStats(boardStats(deals));
fillSelect(categorySelect, distinctValues("category"), state.category);
fillSelect(storeSelect, distinctValues("store"), state.store);
searchInput.value = state.query;
minDiscountSelect.value = String([0, 30, 40, 50, 60].includes(state.minDiscount) ? state.minDiscount : 0);
sortSelect.value = ["discount", "saving", "price", "verdict"].includes(state.sort)
  ? state.sort
  : "discount";

searchInput.addEventListener("input", rerenderFromControls);
categorySelect.addEventListener("change", rerenderFromControls);
storeSelect.addEventListener("change", rerenderFromControls);
minDiscountSelect.addEventListener("change", rerenderFromControls);
sortSelect.addEventListener("change", rerenderFromControls);
resetButton.addEventListener("click", resetFilters);
window.addEventListener("hashchange", render);

// The filter bar belongs to the list, not the detail page.
function syncFilterBar() {
  filtersBar.style.display = window.location.hash.startsWith("#/deal/") ? "none" : "";
}
window.addEventListener("hashchange", syncFilterBar);
syncFilterBar();
render();
