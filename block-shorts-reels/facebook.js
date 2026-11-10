// Facebook is a single-page app, so check the path on a timer to catch
// in-app navigation. Reels redirect home; the homepage feed renders nothing.
function isHome() {
  return location.pathname === "/" || location.pathname === "/home.php";
}

function leaveReels() {
  if (/^\/(reel|reels)(\/|$)/.test(location.pathname)) {
    location.replace("https://www.facebook.com/");
  }
}

function sweep() {
  leaveReels();
  document.documentElement.classList.toggle("bsr-home", isHome());
}

sweep();
window.addEventListener("popstate", sweep);
setInterval(sweep, 300);
