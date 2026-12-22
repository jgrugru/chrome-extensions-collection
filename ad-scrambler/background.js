import {
  blockMs, closeDecision, idleSeconds, intervalMinutes, lateMs, nextQuery, randomBetween, searchURL, status, tabSeconds,
} from "./lib.js";

const api = globalThis.browser ?? globalThis.chrome;

// One handler at a time, so two events can never open two tabs.
let queue = Promise.resolve();
const serial = (task) => (queue = queue.then(task).catch((error) =>
  api.storage.local.set({ message: `Error: ${error.message}` })));

// storage.local survives restarts. storage.session does not (nor a reload), so it holds the manual pause
// and the open tab: tab ids are reused after a restart, so an old id must never be trusted.
const currentStatus = async () => status({
  ...(await api.storage.session.get("paused")), ...(await local("blockedUntil")),
});
const local = (keys) => api.storage.local.get(keys);
const pendingTab = async () => (await api.storage.session.get("pending")).pending;

async function schedule() {
  const delayInMinutes = randomBetween(intervalMinutes);
  // Periodic only so the alarm still exists while its handler runs; each firing replaces it.
  await api.alarms.create("search", { delayInMinutes, periodInMinutes: intervalMinutes.max });
  await api.storage.local.set({ nextRun: Date.now() + delayInMinutes * 60000 });
}

async function unschedule() {
  await api.alarms.clear("search");
  await api.storage.local.remove("nextRun");
}

// Alarms are lost on browser restart and reload. A fresh delay means no catch-up.
// The alarm keeps running while blocked, so searches resume by themselves.
async function ensureScheduled() {
  const { paused } = await api.storage.session.get("paused");
  if (paused || (await api.alarms.get("search"))) return;
  await api.storage.local.set({ message: "" });
  await schedule();
}

async function search() {
  if ((await currentStatus()) === "blocked") return;
  const pending = await pendingTab();
  if (pending) {
    if (Date.now() < pending.closeAt + 60000) return;
    await api.storage.session.remove("pending");
  }
  if (!(await api.permissions.contains({ origins: ["*://www.google.com/*"] }))) {
    await api.storage.local.set({ message: "Allow access to www.google.com in the add-on's permissions" });
    return;
  }
  const windows = (await api.windows.getAll({ windowTypes: ["normal"] })).filter((w) => !w.incognito);
  const target = windows.find((w) => w.focused) ?? windows[0];
  if (!target) {
    await api.storage.local.set({ message: "Skipped: no regular window open" });
    return;
  }

  const persona = await (await fetch(api.runtime.getURL("persona.json"))).json();
  const { recent = [] } = await local("recent");
  const next = nextQuery(persona, recent);
  const tab = await api.tabs.create({ url: searchURL(next.query), active: false, windowId: target.id });
  const delay = randomBetween(tabSeconds) * 1000;
  const closeAt = Date.now() + delay;
  await api.storage.session.set({ pending: { id: tab.id, query: next.query, closeAt } });
  await api.alarms.create("close", { when: closeAt });
  await api.storage.local.set({ recent: next.recent, lastSearch: Date.now(), message: "" });
  // Not available in Chrome; the tab then just stays in the background.
  await api.tabs.hide?.(tab.id).catch(() => {});
}

async function closeTab() {
  const pending = await pendingTab();
  if (!pending) return;
  await api.storage.session.remove("pending");
  const tab = await api.tabs.get(pending.id).catch(() => null);
  const decision = closeDecision(tab, pending.query);
  if (decision === "close") {
    await api.tabs.remove(tab.id);
    return;
  }
  // Left open, so make sure the user can see it.
  if (tab) await api.tabs.show?.(tab.id).catch(() => {});
  if (decision === "blocked") {
    await api.storage.local.set({ blockedUntil: Date.now() + blockMs, message: "" });
  }
}

async function scheduledSearch(alarm) {
  const state = await currentStatus();
  if (state === "paused") return;
  await schedule();
  if (state === "blocked") return;
  if (Date.now() - alarm.scheduledTime > lateMs) return;
  // Anything but "active" (idle or locked) counts as away.
  if ((await api.idle.queryState(idleSeconds)) !== "active") {
    await api.storage.local.set({ message: "Skipped: you're away" });
    return;
  }
  await search();
}

async function toggle() {
  const { paused } = await api.storage.session.get("paused");
  await api.storage.session.set({ paused: !paused });
  await api.storage.local.set({ message: "" });
  await (paused ? schedule() : unschedule());
}

async function searchNow() {
  await search();
  if ((await currentStatus()) === "running") await schedule();
}

api.alarms.onAlarm.addListener((alarm) =>
  serial(() => (alarm.name === "close" ? closeTab() : scheduledSearch(alarm))));
api.runtime.onMessage.addListener((message) => {
  serial(message === "toggle" ? toggle : searchNow);
});
// Registering these wakes the background at browser start and after install.
api.runtime.onStartup.addListener(() => serial(ensureScheduled));
api.runtime.onInstalled.addListener(() => serial(ensureScheduled));
serial(ensureScheduled);
