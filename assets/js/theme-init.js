/* Early theme initialization: runs in <head> before first paint to prevent FOUC */
(function () {
  var KEY = 'dm-theme';
  var theme = 'light';
  try {
    var saved = localStorage.getItem(KEY);
    if (saved === 'dark' || saved === 'light') theme = saved;
  } catch (e) {}
  document.documentElement.setAttribute('data-theme', theme);
  var meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', theme === 'dark' ? '#1C1A1B' : '#EBE7E3');
})();
