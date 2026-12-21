// The tab bar stays where it was on screen when a tab is clicked, so the page never jumps back up to the logo: the hero
// page's own tabs (Hero, Realm, Shop, Sacrifice, Enchant) don't scroll at all, and a tab that opens another page (Wiki,
// Achievements, Hall of Fame and back) puts the tab bar back at the same height. Loaded on every page.
// A short tab, or one still loading, would be too short to stay scrolled down, so the page is held at least as tall as
// the place it is scrolled to plus one screen (it never grows past what the visitor was already looking at).
(() => {
  const KEY = 'chatRaidPanel.navTop';
  const bar = () => document.querySelector('.navtabs');
  const hold = y => { document.body.style.minHeight = Math.ceil(y + innerHeight) + 'px'; };
  // Capture: this runs before the tab's own click, while the old tab is still showing.
  addEventListener('click', e => {
    const t = e.target.closest && e.target.closest('.navtabs a[href], .navtabs [data-tab]');
    if (!t || e.button || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;   // a new tab or window starts at the top
    if (t.dataset.tab) { hold(scrollY); return; }   // a tab on the same page: just keep the page tall enough to stay put
    try { sessionStorage.setItem(KEY, JSON.stringify({ top: bar().getBoundingClientRect().top, at: Date.now() })); } catch (err) { /* no storage */ }
  }, true);
  // arriving by a tab: put the tab bar back where it was
  let saved = null;
  try { saved = JSON.parse(sessionStorage.getItem(KEY) || 'null'); sessionStorage.removeItem(KEY); } catch (err) { /* no storage */ }
  if (!saved || !(Date.now() - saved.at < 10000) || !bar()) return;
  // The browser may still scroll by itself as the page opens (an #address), so it is set again for a moment, until the
  // visitor scrolls themselves.
  let stop = false; const until = performance.now() + 1500;
  for (const ev of ['wheel', 'touchstart', 'keydown', 'mousedown']) addEventListener(ev, () => { stop = true; }, { once: true, passive: true });
  const place = () => {
    if (stop) return;
    const want = Math.max(0, Math.round(scrollY + bar().getBoundingClientRect().top - saved.top));
    if (Math.abs(scrollY - want) > 1) { hold(want); scrollTo(0, want); }
    if (performance.now() < until) requestAnimationFrame(place);
  };
  place();
})();
