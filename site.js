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
