import { status } from "./lib.js";

const api = globalThis.browser ?? globalThis.chrome;
const element = (id) => document.getElementById(id);
const time = (ms) => new Date(ms).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });

async function render() {
  const { message, lastSearch, nextRun, blockedUntil } = await api.storage.local.get(null);
  const { paused } = await api.storage.session.get("paused");
  const state = status({ paused, blockedUntil });
  const resume = blockedUntil && new Date(blockedUntil).toLocaleString([], { weekday: "short", hour: "numeric", minute: "2-digit" });
  element("status").textContent = {
    blocked: `Stopped: Google showed a CAPTCHA page. Resumes ${resume}.`,
    paused: "Paused until you resume or restart the browser",
    running: message || "Running",
  }[state];
  element("last").textContent = lastSearch ? time(lastSearch) : "never";
  element("next").textContent = state === "running" && nextRun ? time(nextRun) : state;
  element("toggle").textContent = state === "paused" ? "Resume" : "Pause";
  element("toggle").disabled = element("searchNow").disabled = state === "blocked";
}

for (const id of ["toggle", "searchNow"]) {
  element(id).addEventListener("click", () => api.runtime.sendMessage(id));
}
api.storage.onChanged.addListener(render);
render();
