const api = globalThis.browser ?? globalThis.chrome;
const element = (id) => document.getElementById(id);
const time = (ms) => new Date(ms).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });

async function render() {
  const { running, message, lastSearch, nextRun } = await api.storage.local.get(null);
  element("status").textContent = message || (running ? "Running" : "Paused");
  element("last").textContent = lastSearch ? time(lastSearch) : "never";
  element("next").textContent = running && nextRun ? time(nextRun) : "paused";
  element("toggle").textContent = running ? "Pause" : "Start";
}

for (const id of ["toggle", "searchNow"]) {
  element(id).addEventListener("click", () => api.runtime.sendMessage(id));
}
api.storage.onChanged.addListener(render);
render();
