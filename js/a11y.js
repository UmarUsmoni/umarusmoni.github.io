'use strict';

(() => {
  let pendingFrame = 0;

  const announce = (message) => {
    const normalized = typeof message === 'string' ? message.trim().replace(/\s+/g, ' ') : '';
    if (!normalized) return;

    const region = document.getElementById('a11y-announcer');
    if (!region) return;

    if (pendingFrame) {
      window.cancelAnimationFrame(pendingFrame);
      pendingFrame = 0;
    }

    if (region.textContent === normalized) {
      region.textContent = '';
      pendingFrame = window.requestAnimationFrame(() => {
        pendingFrame = 0;
        region.textContent = normalized;
      });
      return;
    }

    region.textContent = normalized;
  };

  window.portfolioAnnounce = announce;
})();
