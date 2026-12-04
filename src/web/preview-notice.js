// Read the saved dismissal in the head so the banner does not flash on return.
(() => {
  const key = 'rair-preview-dismissed';
  const hide = () => { document.documentElement.dataset.previewDismissed = ''; };
  const restore = () => {
    try { if (localStorage.getItem(key) === '1') hide(); } catch {}
  };
  restore();
  window.addEventListener('pageshow', restore);
  window.addEventListener('storage', event => {
    if (event.key === key && event.newValue === '1') hide();
  });
  document.addEventListener('DOMContentLoaded', () => {
    const button = document.querySelector('.preview-dismiss');
    button.hidden = false;
    button.addEventListener('click', () => {
      hide();
      try { localStorage.setItem(key, '1'); } catch {}
      document.querySelector('.brand').focus({preventScroll:true});
    });
  });
})();
