/* Navigation menu. Links are always in the DOM; the button only appears
   where the row does not fit, so wide screens keep direct access. */
(function () {
  var nav = document.querySelector("nav.site");
  if (!nav) return;
  var btn = nav.querySelector(".menubtn");
  var panel = nav.querySelector(".menu");
  if (!btn || !panel) return;

  function set(open) {
    btn.setAttribute("aria-expanded", open ? "true" : "false");
    panel.classList.toggle("open", open);
    btn.setAttribute("aria-label", open ? "Close menu" : "Open menu");
  }
  set(false);

  btn.addEventListener("click", function (e) {
    e.stopPropagation();
    set(btn.getAttribute("aria-expanded") !== "true");
  });

  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && btn.getAttribute("aria-expanded") === "true") {
      set(false); btn.focus();
    }
  });

  document.addEventListener("click", function (e) {
    if (btn.getAttribute("aria-expanded") === "true" && !nav.contains(e.target)) set(false);
  });

  // a resize into the wide layout should not leave the panel stuck open
  var mq = window.matchMedia("(min-width: 720px)");
  (mq.addEventListener ? mq.addEventListener.bind(mq, "change") : mq.addListener.bind(mq))(function () {
    if (mq.matches) set(false);
  });
})();

/* Theme. Three states: follow the system, force light, force dark.
   Applied before paint by an inline snippet in <head> so there is no flash. */
(function () {
  var nav = document.querySelector("nav.site");
  if (!nav) return;
  var btn = nav.querySelector(".themebtn");
  if (!btn) return;
  var root = document.documentElement;

  function current() { try { return localStorage.getItem("theme") || "auto"; } catch (e) { return "auto"; } }
  function apply(mode) {
    if (mode === "auto") root.removeAttribute("data-theme");
    else root.setAttribute("data-theme", mode);
    var sysDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
    var isDark = mode === "dark" || (mode === "auto" && sysDark);
    btn.setAttribute("aria-pressed", isDark ? "true" : "false");
    btn.setAttribute("aria-label",
      mode === "auto" ? "Theme: following your system. Switch to " + (isDark ? "light" : "dark")
                      : "Theme: " + mode + ". Switch to " + (isDark ? "light" : "dark"));
    btn.setAttribute("title", btn.getAttribute("aria-label"));
  }
  apply(current());

  btn.addEventListener("click", function () {
    var sysDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
    var isDark = root.getAttribute("data-theme") === "dark" ||
                 (!root.hasAttribute("data-theme") && sysDark);
    var next = isDark ? "light" : "dark";
    // choosing the system's own value returns control to the system
    if ((next === "dark") === sysDark) next = "auto";
    try { localStorage.setItem("theme", next); } catch (e) {}
    apply(next);
  });

  var mq = window.matchMedia("(prefers-color-scheme: dark)");
  (mq.addEventListener ? mq.addEventListener.bind(mq, "change") : mq.addListener.bind(mq))(function () {
    if (current() === "auto") apply("auto");
  });
})();
