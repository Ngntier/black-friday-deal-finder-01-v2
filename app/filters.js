// DealHound v2 — one clear job: filter, sort and summarise the deals.
// Every function here is pure: it takes deals and a state object and returns
// new data, so the views stay dumb and the math stays testable.

import { deals } from "./data.js";

// Discount percent for one deal, from its two prices. Rounded to a whole number.
export function discountPercent(deal) {
  if (!deal.was || deal.was <= deal.price) return 0;
  return Math.round((1 - deal.price / deal.was) * 100);
}

// Dollars saved on one deal.
export function dollarsSaved(deal) {
  return Math.round((deal.was - deal.price) * 100) / 100;
}

// The board's headline numbers, computed from the full deal list.
export function boardStats(all) {
  const list = all ?? deals;
  const total = list.length;
  const trueLows = list.filter((d) => d.verdict === "TRUE LOW").length;
  const avgDiscount =
    total === 0 ? 0 : Math.round(list.reduce((sum, d) => sum + discountPercent(d), 0) / total);
  const totalSaved = list.reduce((sum, d) => sum + dollarsSaved(d), 0);
  const categories = new Set(list.map((d) => d.category)).size;
  return { total, trueLows, avgDiscount, totalSaved, categories };
}

// The distinct values a filter dropdown offers, in first-seen order.
export function distinctValues(field) {
  const seen = [];
  for (const deal of deals) {
    if (!seen.includes(deal[field])) seen.push(deal[field]);
  }
  return seen;
}

// Does one deal pass the current filter state?
export function dealMatches(deal, state) {
  const query = (state.query ?? "").trim().toLowerCase();
  if (query) {
    const haystack = `${deal.title} ${deal.store} ${deal.category}`.toLowerCase();
    if (!haystack.includes(query)) return false;
  }
  if (state.category && state.category !== "All" && deal.category !== state.category) return false;
  if (state.store && state.store !== "All" && deal.store !== state.store) return false;
  if (state.minDiscount && discountPercent(deal) < state.minDiscount) return false;
  return true;
}

// Verdict strength, strongest first, for the "true lows first" sort.
const VERDICT_RANK = { "TRUE LOW": 0, "GREAT DEAL": 1, "GOOD DEAL": 2, ROUTINE: 3 };

// Apply the filter state, then sort. Default order: best discount first.
export function applyFilters(state) {
  const filtered = deals.filter((deal) => dealMatches(deal, state));
  const by = state.sort ?? "discount";
  const sorted = [...filtered];
  if (by === "discount") {
    sorted.sort((a, b) => discountPercent(b) - discountPercent(a) || dollarsSaved(b) - dollarsSaved(a));
  } else if (by === "saving") {
    sorted.sort((a, b) => dollarsSaved(b) - dollarsSaved(a) || discountPercent(b) - discountPercent(a));
  } else if (by === "price") {
    sorted.sort((a, b) => a.price - b.price || discountPercent(b) - discountPercent(a));
  } else if (by === "verdict") {
    sorted.sort(
      (a, b) =>
        VERDICT_RANK[a.verdict] - VERDICT_RANK[b.verdict] || discountPercent(b) - discountPercent(a),
    );
  }
  return sorted;
}

// Other listings of the same product at another store, for the compare table.
export function sameProductElsewhere(deal) {
  if (!deal.match) return [];
  return deals.filter((other) => other.match === deal.match && other.id !== deal.id);
}

// A short, readable check time: "28 Nov 2026, 07:30 UTC".
export function formatChecked(iso) {
  const date = new Date(iso);
  const day = String(date.getUTCDate()).padStart(2, "0");
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const month = months[date.getUTCMonth()];
  const year = date.getUTCFullYear();
  const hours = String(date.getUTCHours()).padStart(2, "0");
  const minutes = String(date.getUTCMinutes()).padStart(2, "0");
  return `${day} ${month} ${year}, ${hours}:${minutes} UTC`;
}

// "$1,299.99" style money, with cents only when they are not .00.
export function formatMoney(amount) {
  const text = amount.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  return `$${text.replace(/\.00$/, "")}`;
}
