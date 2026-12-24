/* Explainers. Each .why button names its panel with popovertarget, so a tap or
   Enter works without this file. This adds hover, keyboard focus and placement.
   On a phone or a small touch screen the panel opens in place and pushes the rest of the page down. */
var inPlace = matchMedia('(max-width: 700px), (max-width: 860px) and (hover: none)');
document.querySelectorAll('.why').forEach(function (btn) {
  var tip = document.getElementById(btn.getAttribute('popovertarget'));
  var timer = null, pinned = false, returningFocus = false;

  function isOpen() { return tip.matches(':popover-open'); }
  function place() {
    var edge = 12, gap = 6, b = btn.getBoundingClientRect(), viewW = document.documentElement.clientWidth;
    var above = b.top - gap - edge, below = innerHeight - b.bottom - gap - edge;
    var goesBelow = tip.scrollHeight <= below || below >= above;
    tip.style.maxHeight = Math.max(goesBelow ? below : above, 120) + 'px';
    tip.style.left = scrollX + Math.max(edge, Math.min(b.left, viewW - tip.offsetWidth - edge)) + 'px';
    tip.style.top = scrollY + (goesBelow ? b.bottom + gap : b.top - gap - tip.offsetHeight) + 'px';
  }
  function open() {
    clearTimeout(timer);
    if (inPlace.matches || isOpen()) return;
    tip.classList.add('placed');
    tip.showPopover();
    place();
  }
  function close() { clearTimeout(timer); if (isOpen()) tip.hidePopover(); }
  function closeSoon() {
    clearTimeout(timer);
    if (pinned || btn.matches(':focus-visible') || tip.contains(document.activeElement)) return;
    timer = setTimeout(close, 250);
  }

  function showInPlace(on) { tip.hidden = !on; btn.setAttribute('aria-expanded', on); }
  function setLayout() {
    close();
    tip.classList.remove('placed');
    tip.removeAttribute('style');
    if (inPlace.matches) { tip.removeAttribute('popover'); showInPlace(false); }
    else { tip.setAttribute('popover', ''); tip.hidden = false; btn.removeAttribute('aria-expanded'); }
  }
  setLayout();
  inPlace.addEventListener('change', setLayout);

  btn.addEventListener('click', function (e) {
    e.preventDefault();
    if (inPlace.matches) { showInPlace(tip.hidden); return; }
    if (isOpen() && pinned) { close(); return; }
    open();
    pinned = true;
  });
  btn.addEventListener('focus', function () {
    if (!returningFocus && btn.matches(':focus-visible')) open();
  });
  btn.addEventListener('pointerenter', function (e) {
    if (e.pointerType !== 'mouse') return;
    clearTimeout(timer);
    timer = setTimeout(open, 120);
  });
  btn.addEventListener('pointerleave', closeSoon);
  tip.addEventListener('pointerenter', function () { clearTimeout(timer); });
  tip.addEventListener('pointerleave', closeSoon);
  [btn, tip].forEach(function (el) {
    el.addEventListener('keydown', function (e) {
      if (e.key !== 'Escape' || !inPlace.matches || tip.hidden) return;
      showInPlace(false);
      btn.focus();
    });
    el.addEventListener('focusout', function (e) {
      var to = e.relatedTarget;
      if (to && to !== btn && !tip.contains(to)) close();
    });
  });
  /* Escape inside the panel hands focus back to the button; that must not reopen it */
  tip.addEventListener('beforetoggle', function (e) {
    returningFocus = e.newState === 'closed' && tip.contains(document.activeElement);
  });
  tip.addEventListener('toggle', function (e) {
    returningFocus = false;
    if (e.newState === 'closed') pinned = false;
  });
});
