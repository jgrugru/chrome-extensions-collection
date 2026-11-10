// YouTube is a single-page app: clicking a Short never makes a network
// navigation, so the redirect rule alone misses it. Check the path on every
// in-app navigation and on a timer as a fallback.
function leaveShorts() {
  if (location.pathname.startsWith("/shorts")) {
    location.replace("https://www.youtube.com/");
  }
}

leaveShorts();
window.addEventListener("yt-navigate-start", leaveShorts);
window.addEventListener("yt-navigate-finish", leaveShorts);
window.addEventListener("popstate", leaveShorts);
setInterval(leaveShorts, 500);
