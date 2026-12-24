// Tilts cards toward the pointer or finger. Skipped when the user asks for reduced motion.
(function () {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  var SELECTOR = ".stat, .auth .card";
  var current = null;
  function reset() {
    if (!current) return;
    current.style.removeProperty("--rx");
    current.style.removeProperty("--ry");
    current = null;
  }
  function tilt(e) {
    var card = e.target.closest && e.target.closest(SELECTOR);
    if (card !== current) reset();
    if (!card) return;
    current = card;
    var box = card.getBoundingClientRect();
    // Large cards (forms) tilt less so they stay easy to use.
    var max = box.height > 200 ? 4 : 12;
    var x = (e.clientX - box.left) / box.width - 0.5;
    var y = (e.clientY - box.top) / box.height - 0.5;
    card.style.setProperty("--rx", (-y * max).toFixed(2) + "deg");
    card.style.setProperty("--ry", (x * max).toFixed(2) + "deg");
  }
  addEventListener("pointermove", tilt, { passive: true });
  addEventListener("pointerdown", tilt, { passive: true });
  addEventListener("pointerup", function (e) { if (e.pointerType === "touch") reset(); });
  addEventListener("pointercancel", reset);
  document.documentElement.addEventListener("pointerleave", reset);
})();
