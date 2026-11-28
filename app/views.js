// DealHound v2 — one clear job: turn deals into HTML.
// No data is fetched and nothing is stored here; every view is a pure function
// of the deals it is handed, and every string is escaped before it is shown.

import { deals } from "./data.js";
import {
  discountPercent,
  dollarsSaved,
  formatChecked,
  formatMoney,
  sameProductElsewhere,
} from "./filters.js";

// Keep deal text safe to drop into HTML.
export function escapeHtml(text) {
  return String(text)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

// "TRUE LOW" -> "true-low", for the verdict badge's CSS class.
function verdictClass(verdict) {
  return `verdict-${verdict.toLowerCase().replace(/ /g, "-")}`;
}

// One deal card for the list: product, store, both prices, discount, verdict,
// check time and the store link — everything a shopper needs at a glance.
export function dealCard(deal) {
  const off = discountPercent(deal);
  const saved = dollarsSaved(deal);
  return `<li class="deal-card">
    <div class="deal-top">
      <span class="deal-store">${escapeHtml(deal.store)}</span>
      <span class="deal-category">${escapeHtml(deal.category)}</span>
    </div>
    <h2 class="deal-title"><a href="#/deal/${deal.id}">${escapeHtml(deal.title)}</a></h2>
    <p class="deal-prices">
      <span class="deal-price">${formatMoney(deal.price)}</span>
      <span class="deal-was">${formatMoney(deal.was)}</span>
      <span class="deal-off">-${off}%</span>
    </p>
    <p class="deal-save">You save ${formatMoney(saved)}</p>
    <span class="verdict ${verdictClass(deal.verdict)}">${escapeHtml(deal.verdict)}</span>
    <p class="deal-note">${escapeHtml(deal.note)}</p>
    <p class="deal-meta">Checked ${formatChecked(deal.checked)} &middot; ${escapeHtml(deal.source)}</p>
    <a class="deal-link" href="${escapeHtml(deal.url)}" target="_blank" rel="noopener">View at ${escapeHtml(deal.store)} &rarr;</a>
  </li>`;
}

// The full list view: a grid of cards, or a friendly empty state.
export function renderDealList(visible) {
  if (visible.length === 0) {
    return `<p class="empty">No deals match those filters. Loosen the discount or clear the search and try again.</p>`;
  }
  return `<ul class="deal-grid">${visible.map(dealCard).join("")}</ul>`;
}

// The five headline numbers above the filters.
export function renderStats(stats) {
  const cells = [
    [`${stats.total}`, "deals checked"],
    [`${stats.trueLows}`, "true lows"],
    [`${stats.avgDiscount}%`, "average discount"],
    [formatMoney(stats.totalSaved), "total savings"],
    [`${stats.categories}`, "categories"],
  ];
  return cells
    .map(([value, label]) => `<div class="stat"><b>${value}</b><span>${label}</span></div>`)
    .join("");
}

// One line above the list, so a filtered view says what it is showing.
export function renderResultLine(visible, total, state) {
  const bits = [];
  if (state.query) bits.push(`matching “${state.query}”`);
  if (state.category && state.category !== "All") bits.push(`in ${state.category}`);
  if (state.store && state.store !== "All") bits.push(`at ${state.store}`);
  if (state.minDiscount) bits.push(`${state.minDiscount}% off or more`);
  const suffix = bits.length ? ` ${bits.join(" ")}` : "";
  return `Showing ${visible.length} of ${total} deals${suffix}.`;
}

// The deal detail page: every field, the evidence, and the same product
// compared across stores when another listing exists.
export function renderDealDetail(deal) {
  const off = discountPercent(deal);
  const saved = dollarsSaved(deal);
  const others = sameProductElsewhere(deal);
  let compare = "";
  if (others.length > 0) {
    const rows = [deal, ...others]
      .sort((a, b) => a.price - b.price)
      .map((row, index) => {
        const best = index === 0 ? ' <span class="best">Lowest</span>' : "";
        const current = row.id === deal.id ? ' class="current"' : "";
        return `<tr${current}><td>${escapeHtml(row.store)}</td><td>${formatMoney(row.price)}</td><td>-${discountPercent(row)}%</td><td>${escapeHtml(row.verdict)}${best}</td><td><a href="${escapeHtml(row.url)}" target="_blank" rel="noopener">View &rarr;</a></td></tr>`;
      })
      .join("");
    compare = `<section class="compare">
      <h2>Same product, compared across stores</h2>
      <table>
        <thead><tr><th>Store</th><th>Price</th><th>Off</th><th>Verdict</th><th></th></tr></thead>
        <tbody>${rows}</tbody>
      </table>
    </section>`;
  }
  return `<article class="detail">
    <a class="back-link" href="#/">&larr; All deals</a>
    <h1>${escapeHtml(deal.title)}</h1>
    <p class="detail-sub">${escapeHtml(deal.store)} &middot; ${escapeHtml(deal.category)}</p>
    <p class="detail-prices">
      <span class="detail-price">${formatMoney(deal.price)}</span>
      <span class="detail-was">${formatMoney(deal.was)}</span>
      <span class="detail-off">-${off}%</span>
    </p>
    <p class="detail-save">You save ${formatMoney(saved)}</p>
    <span class="verdict ${verdictClass(deal.verdict)}">${escapeHtml(deal.verdict)}</span>
    <dl>
      <dt>Why it is a deal</dt><dd>${escapeHtml(deal.note)}</dd>
      <dt>Checked</dt><dd>${formatChecked(deal.checked)}</dd>
      <dt>Source</dt><dd>${escapeHtml(deal.source)}</dd>
    </dl>
    <a class="deal-link" href="${escapeHtml(deal.url)}" target="_blank" rel="noopener">View at ${escapeHtml(deal.store)} &rarr;</a>
    ${compare}
  </article>`;
}

// A detail page for an unknown id: say so and point back to the list.
export function renderNotFound(id) {
  return `<article class="detail">
    <a class="back-link" href="#/">&larr; All deals</a>
    <h1>No deal called “${escapeHtml(id)}”</h1>
    <p class="detail-sub">It may have sold out or the link may be mistyped. The full board is one click away.</p>
  </article>`;
}

// Find a deal by its id, or undefined when there is none.
export function findDeal(id) {
  return deals.find((deal) => deal.id === id);
}
