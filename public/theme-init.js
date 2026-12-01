(() => {
  let theme;
  try {
    theme = localStorage.getItem('nod.theme');
  } catch {}
  if (theme !== 'light' && theme !== 'dark') theme = 'dark';
  document.documentElement.dataset.theme = theme;
  document.documentElement.style.colorScheme = theme;
  document
    .querySelector('meta[name="theme-color"]')
    ?.setAttribute('content', theme === 'dark' ? '#05080F' : '#F6F6F2');
})();
