'use strict';

document.addEventListener('DOMContentLoaded', () => {
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const lightMedia = window.matchMedia('(prefers-color-scheme: light)');
  const root = document.documentElement;
  const themeMeta = document.querySelector('meta[name="theme-color"]');
  const themeToggle = document.getElementById('theme-toggle');
  const header = document.getElementById('site-header');
  const menuToggle = document.getElementById('menu-toggle');
  const mobileMenu = document.getElementById('mobile-menu');
  const mobileMenuClose = document.getElementById('mobile-menu-close');
  const certificateDialog = document.getElementById('certificate-dialog');
  const certificateDialogImage = document.getElementById('certificate-dialog-image');
  const certificateDialogCaption = document.getElementById('certificate-dialog-caption');
  const certificateDialogMeta = document.getElementById('certificate-dialog-meta');
  const certificateDialogVerify = document.getElementById('certificate-dialog-verify');
  const certificateDialogPrev = document.getElementById('certificate-dialog-prev');
  const certificateDialogNext = document.getElementById('certificate-dialog-next');
  const certificateDialogClose = document.getElementById('certificate-dialog-close');
  const certificateTriggers = Array.from(document.querySelectorAll('[data-certificate-trigger]'));
  const copyEmailBtn = document.getElementById('copy-email-btn');
  const copyEmailStatus = document.getElementById('copy-email-status');
  const hallTriggers = document.querySelectorAll('[data-hall-trigger]');
  const hallTitleEl = document.getElementById('museum-hall-title');
  const hallEraEl = document.getElementById('museum-hall-era');
  const hallDetailEl = document.getElementById('museum-hall-detail');
  const hallAudioEl = document.getElementById('museum-hall-audio');

  let currentCertificateIndex = 0;

  root.classList.add('js');

  const FOCUSABLE_SELECTOR =
    'a[href], area[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

  const createModalDialogController = ({
    dialog,
    trigger = null,
    closeButton = null,
    initialFocus = null,
    syncAriaExpanded = false,
    onOpen = null,
    onClose = null,
  }) => {
    if (!dialog) return null;

    let activeTrigger = null;

    const isOpen = () => Boolean(dialog.open || dialog.hasAttribute('open'));

    const open = (opener = trigger) => {
      activeTrigger = opener || trigger;
      if (!isOpen()) {
        if (typeof dialog.showModal === 'function') dialog.showModal();
        else dialog.setAttribute('open', '');
      }
      if (syncAriaExpanded && activeTrigger) {
        activeTrigger.setAttribute('aria-expanded', 'true');
      }
      if (typeof onOpen === 'function') onOpen(activeTrigger);
      (initialFocus || closeButton)?.focus();
    };

    const close = (restoreFocus = true) => {
      if (!isOpen()) return;
      const triggerToRestore = activeTrigger || trigger;
      if (typeof dialog.close === 'function' && dialog.open) dialog.close();
      else dialog.removeAttribute('open');
      if (syncAriaExpanded && triggerToRestore) {
        triggerToRestore.setAttribute('aria-expanded', 'false');
      }
      if (typeof onClose === 'function') onClose(triggerToRestore);
      activeTrigger = null;
      if (restoreFocus && triggerToRestore) triggerToRestore.focus();
    };

    closeButton?.addEventListener('click', () => close(true));
    dialog.addEventListener('cancel', (event) => {
      event.preventDefault();
      close(true);
    });
    dialog.addEventListener('click', (event) => {
      if (event.target === dialog) close(true);
    });
    dialog.addEventListener('keydown', (event) => {
      if (event.key !== 'Tab' || !isOpen()) return;
      const focusables = Array.from(dialog.querySelectorAll(FOCUSABLE_SELECTOR)).filter(
        (el) => !el.hidden && el.getClientRects().length > 0
      );
      if (!focusables.length) return;
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (event.shiftKey && (document.activeElement === first || !dialog.contains(document.activeElement))) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && (document.activeElement === last || !dialog.contains(document.activeElement))) {
        event.preventDefault();
        first.focus();
      }
    });
    if (typeof dialog.showModal !== 'function') {
      document.addEventListener('keydown', (event) => {
        if (event.key === 'Escape' && isOpen()) close(true);
      });
    }

    return { open, close, isOpen };
  };

  const focusNavigationTarget = (target) => {
    if (!target) return;
    target.classList.add('is-visible');
    target.querySelectorAll('[data-reveal]').forEach((el) => el.classList.add('is-visible'));
    const isNativelyFocusable = target.matches(FOCUSABLE_SELECTOR);
    if (!isNativelyFocusable && !target.hasAttribute('tabindex')) {
      target.setAttribute('tabindex', '-1');
    }
    target.scrollIntoView({ behavior: reducedMotion.matches ? 'auto' : 'smooth', block: 'start' });
    target.focus({ preventScroll: true });
  };

  // 1. Theme System (respects OS preference + explicit toggle)
  const getEffectiveTheme = () => {
    const explicit = root.dataset.theme;
    if (explicit === 'light' || explicit === 'dark') return explicit;
    return lightMedia.matches ? 'light' : 'dark';
  };

  const syncThemeUI = (theme) => {
    if (themeMeta) {
      themeMeta.setAttribute('content', theme === 'light' ? '#f5f6ef' : '#0a0e0c');
    }
    if (themeToggle) {
      const nextLabel = theme === 'light' ? 'Switch to dark theme' : 'Switch to light theme';
      themeToggle.setAttribute('aria-label', nextLabel);
      themeToggle.setAttribute('title', nextLabel);
      themeToggle.setAttribute('aria-pressed', String(theme === 'light'));
    }
    window.dispatchEvent(new CustomEvent('portfolio:themechange', { detail: { theme } }));
  };

  try {
    const saved = window.localStorage.getItem('portfolio-theme');
    if (saved === 'light' || saved === 'dark') {
      root.dataset.theme = saved;
    }
  } catch {
    // Ignore storage access errors in restricted browsing contexts
  }
  syncThemeUI(getEffectiveTheme());

  themeToggle?.addEventListener('click', () => {
    const nextTheme = getEffectiveTheme() === 'light' ? 'dark' : 'light';
    root.dataset.theme = nextTheme;
    try {
      window.localStorage.setItem('portfolio-theme', nextTheme);
    } catch {
      // Ignore storage access errors
    }
    syncThemeUI(nextTheme);
  });

  lightMedia.addEventListener('change', () => {
    if (!root.dataset.theme) {
      syncThemeUI(getEffectiveTheme());
    }
  });

  // 2. Sticky Header State
  const setHeaderState = () => {
    if (header) header.classList.toggle('is-scrolled', window.scrollY > 20);
  };
  setHeaderState();
  window.addEventListener('scroll', setHeaderState, { passive: true });

  // 3. Progressive Scroll Reveal
  const revealItems = document.querySelectorAll('[data-reveal]');
  if (!reducedMotion.matches && 'IntersectionObserver' in window && revealItems.length) {
    root.classList.add('motion-ready');
    const revealObserver = new IntersectionObserver(
      (entries, obs) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add('is-visible');
          obs.unobserve(entry.target);
        });
      },
      { rootMargin: '60px 0px -32px 0px', threshold: 0.05 }
    );
    revealItems.forEach((item) => revealObserver.observe(item));
  } else {
    revealItems.forEach((item) => item.classList.add('is-visible'));
  }

  // 4. Mobile Menu Accessibility Flow
  const mobileMenuController = createModalDialogController({
    dialog: mobileMenu,
    trigger: menuToggle,
    closeButton: mobileMenuClose,
    initialFocus: mobileMenuClose,
    syncAriaExpanded: true,
    onOpen: () => {
      menuToggle?.setAttribute('aria-label', 'Close menu');
      document.body.classList.add('menu-open');
    },
    onClose: () => {
      menuToggle?.setAttribute('aria-label', 'Open menu');
      document.body.classList.remove('menu-open');
    },
  });

  menuToggle?.addEventListener('click', () => {
    if (!mobileMenuController) return;
    if (mobileMenuController.isOpen()) mobileMenuController.close(true);
    else mobileMenuController.open(menuToggle);
  });

  window.matchMedia('(min-width: 961px)').addEventListener('change', (event) => {
    if (event.matches) mobileMenuController?.close(false);
  });

  // 5. Anchor Smooth Navigation & Active Section Highlighting
  document.querySelectorAll('a[href^="#"]').forEach((link) => {
    link.addEventListener('click', (event) => {
      const selector = link.getAttribute('href');
      if (!selector || selector === '#') return;
      const target = document.getElementById(selector.slice(1));
      if (!target) return;
      event.preventDefault();
      if (mobileMenu?.contains(link) && mobileMenuController?.isOpen()) {
        mobileMenuController.close(false);
      }
      focusNavigationTarget(target);
      window.history.replaceState(null, '', selector);
    });
  });

  const navLinks = document.querySelectorAll('.desktop-nav a[href^="#"]');
  const sections = document.querySelectorAll('main section[id]');
  if ('IntersectionObserver' in window && navLinks.length && sections.length) {
    const sectionObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          navLinks.forEach((link) => {
            const isCurrent = link.getAttribute('href') === `#${entry.target.id}`;
            if (isCurrent) link.setAttribute('aria-current', 'page');
            else link.removeAttribute('aria-current');
          });
        });
      },
      { rootMargin: '-35% 0px -55% 0px', threshold: 0 }
    );
    sections.forEach((section) => sectionObserver.observe(section));
  }

  // 6. Interactive Museum Case-Study Preview
  if (hallTriggers.length) {
    const routeStops = document.querySelectorAll('[data-route-stop]');
    const activateHall = (trigger) => {
      const code = trigger.dataset.hallCode;
      const title = trigger.dataset.hallTitle;
      const era = trigger.dataset.hallEra;
      const detail = trigger.dataset.hallDetail;
      const audio = trigger.dataset.hallAudio;
      hallTriggers.forEach((btn) => {
        const active = btn === trigger;
        btn.classList.toggle('is-active', active);
        btn.setAttribute('aria-pressed', String(active));
      });
      routeStops.forEach((stop) => {
        stop.classList.toggle('is-active', stop.dataset.routeStop === code);
      });
      if (hallTitleEl && title) hallTitleEl.textContent = title;
      if (hallEraEl && era) hallEraEl.textContent = era;
      if (hallDetailEl && detail) hallDetailEl.textContent = detail;
      if (hallAudioEl && audio) hallAudioEl.textContent = audio;
    };

    hallTriggers.forEach((trigger) => {
      trigger.addEventListener('click', () => activateHall(trigger));
    });
  }

  // 7. Accessible Certificate Preview Dialog + Keyboard Carousel
  const renderCertificateByIndex = (index) => {
    if (!certificateTriggers.length || !certificateDialogImage || !certificateDialogCaption) return;
    const total = certificateTriggers.length;
    currentCertificateIndex = ((index % total) + total) % total;
    const trigger = certificateTriggers[currentCertificateIndex];
    const source = trigger.dataset.src;
    const caption = trigger.dataset.caption;
    const meta = trigger.dataset.meta;
    const verifyUrl = trigger.dataset.verify;
    if (!source || !caption) return;

    certificateDialogImage.src = source;
    certificateDialogImage.alt = `${caption} certificate preview`;
    certificateDialogCaption.textContent = caption;
    if (certificateDialogMeta) {
      const position = `${currentCertificateIndex + 1} / ${total}`;
      certificateDialogMeta.textContent = meta ? `${position} · ${meta}` : `Credential ${position}`;
    }
    if (certificateDialogVerify && verifyUrl) {
      certificateDialogVerify.href = verifyUrl;
    }
  };

  const certificateDialogController = createModalDialogController({
    dialog: certificateDialog,
    closeButton: certificateDialogClose,
    initialFocus: certificateDialogClose,
  });

  const openCertificateDialog = (index, trigger) => {
    if (!certificateDialogController) return;
    renderCertificateByIndex(index);
    certificateDialogController.open(trigger);
  };

  certificateTriggers.forEach((trigger, index) => {
    trigger.addEventListener('click', () => openCertificateDialog(index, trigger));
  });

  certificateDialogPrev?.addEventListener('click', () => renderCertificateByIndex(currentCertificateIndex - 1));
  certificateDialogNext?.addEventListener('click', () => renderCertificateByIndex(currentCertificateIndex + 1));
  certificateDialog?.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowLeft') {
      event.preventDefault();
      renderCertificateByIndex(currentCertificateIndex - 1);
    } else if (event.key === 'ArrowRight') {
      event.preventDefault();
      renderCertificateByIndex(currentCertificateIndex + 1);
    }
  });

  // 8. Copy Direct Email Button
  if (copyEmailBtn) {
    let copyTimer = 0;
    const fallbackCopy = (value) => {
      const textarea = document.createElement('textarea');
      textarea.value = value;
      textarea.setAttribute('readonly', '');
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      textarea.style.pointerEvents = 'none';
      document.body.appendChild(textarea);
      textarea.select();
      try {
        return document.execCommand('copy');
      } finally {
        textarea.remove();
      }
    };

    const applyCopyFeedback = (labelEl, address, copied) => {
      if (labelEl) labelEl.textContent = copied ? 'Copied email' : address;
      copyEmailBtn.classList.toggle('is-copied', copied);
      if (copyEmailStatus) {
        copyEmailStatus.textContent = copied ? 'Email address copied to clipboard.' : `Email: ${address}`;
      }
      window.clearTimeout(copyTimer);
      copyTimer = window.setTimeout(() => {
        if (labelEl) labelEl.textContent = 'Copy email';
        copyEmailBtn.classList.remove('is-copied');
        if (copyEmailStatus) copyEmailStatus.textContent = '';
      }, 2400);
    };

    copyEmailBtn.addEventListener('click', () => {
      const address = copyEmailBtn.dataset.email || 'zunur007@gmail.com';
      const labelEl = copyEmailBtn.querySelector('span');
      const syncCopied = fallbackCopy(address);
      if (syncCopied) {
        applyCopyFeedback(labelEl, address, true);
      }
      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        navigator.clipboard.writeText(address).then(
          () => {
            if (!syncCopied) applyCopyFeedback(labelEl, address, true);
          },
          () => {
            if (!syncCopied) applyCopyFeedback(labelEl, address, false);
          }
        );
      } else if (!syncCopied) {
        applyCopyFeedback(labelEl, address, false);
      }
    });
  }
});
