// The tab bar stays where it was on screen when a tab opens another page (Wiki, Achievements, Hall of Fame and back),
// so the page does not jump back up to the logo. Loaded on every page; the hero page's own tabs don't scroll at all.
(() => {
  const KEY = 'chatRaidPanel.navTop';
  const bar = () => document.querySelector('.navtabs');
  // leaving by a tab: remember how far down the screen the tab bar was
  addEventListener('click', e => {
    const a = e.target.closest && e.target.closest('.navtabs a[href]');
    if (!a || e.button || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;   // a new tab or window starts at the top
    try { sessionStorage.setItem(KEY, JSON.stringify({ top: bar().getBoundingClientRect().top, at: Date.now() })); } catch (err) { /* no storage */ }
  });
  // arriving by a tab: put the tab bar back there
  let saved = null;
  try { saved = JSON.parse(sessionStorage.getItem(KEY) || 'null'); sessionStorage.removeItem(KEY); } catch (err) { /* no storage */ }
  if (!saved || !(Date.now() - saved.at < 10000) || !bar()) return;
  // The page may still be filling in (heroes load after it opens), so it tries again for a moment, until it gets there
  // or the visitor scrolls themselves.
  let stop = false; const until = performance.now() + 2000;
  for (const ev of ['wheel', 'touchstart', 'keydown', 'mousedown']) addEventListener(ev, () => { stop = true; }, { once: true, passive: true });
  const place = () => {
    if (stop) return;
    const want = Math.max(0, Math.round(scrollY + bar().getBoundingClientRect().top - saved.top));
    if (Math.abs(scrollY - want) > 1) scrollTo(0, want);
    if (Math.abs(scrollY - want) > 1 && performance.now() < until) requestAnimationFrame(place);
  };
  place();
})();
