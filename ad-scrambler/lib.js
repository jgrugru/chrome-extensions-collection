export const intervalMinutes = { min: 10, max: 20 };
export const tabSeconds = { min: 20, max: 40 };
export const idleSeconds = 300;
export const recentLimit = 50;
// An alarm firing later than this was missed (sleep), so the run is skipped.
export const lateMs = 2 * 60 * 1000;

// How long to stay stopped after Google shows its CAPTCHA page.
export const blockMs = 24 * 60 * 60 * 1000;

// Runs by default. A CAPTCHA block (kept across restarts) outranks a manual pause (cleared by a restart).
export function status({ paused, blockedUntil = 0 }, now = Date.now()) {
  if (now < blockedUntil) return "blocked";
  return paused ? "paused" : "running";
}

export const randomBetween = ({ min, max }, random = Math.random) => min + random() * (max - min);

export function nextQuery(persona, recent, random = Math.random) {
  const all = persona.templates.flatMap((template) => persona.topics.map((topic) => template.replace("{topic}", topic)));
  const fresh = all.filter((query) => !recent.includes(query));
  const pool = fresh.length ? fresh : all;
  const query = pool[Math.floor(random() * pool.length)];
  return { query, recent: [...recent, query].slice(-recentLimit) };
}

export const searchURL = (query) => `https://www.google.com/search?q=${encodeURIComponent(query)}`;

function parse(url) {
  try {
    return new URL(url);
  } catch {
    return null;
  }
}

export function isSearch(url, query) {
  const parts = parse(url);
  return parts?.hostname === "www.google.com" && parts.pathname === "/search" && parts.searchParams.get("q") === query;
}

// Google's CAPTCHA page carries the blocked search in its "continue" parameter.
function isBlocked(url, query) {
  const parts = parse(url);
  return parts?.hostname === "www.google.com" && parts.pathname.startsWith("/sorry/")
    && isSearch(parts.searchParams.get("continue"), query);
}

export function closeDecision(tab, query) {
  if (!tab || tab.incognito) return "leave";
  const url = tab.url || tab.pendingUrl;
  if (isBlocked(url, query)) return "blocked";
  return isSearch(url, query) ? "close" : "leave";
}
