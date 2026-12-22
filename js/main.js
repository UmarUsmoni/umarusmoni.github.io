'use strict';

document.addEventListener('DOMContentLoaded', () => {
  const root = document.documentElement;
  const byId = (id) => document.getElementById(id);
  const all = (selector, scope = document) => Array.from(scope.querySelectorAll(selector));
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const lightMedia = window.matchMedia('(prefers-color-scheme: light)');
  const whenIdle = (fn) =>
    window.requestIdleCallback ? window.requestIdleCallback(fn, { timeout: 1200 }) : window.setTimeout(fn, 60);

  const FOCUSABLE = 'a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])';

  const createModalDialogController = ({ dialog, trigger, closeButton, initialFocus, syncAriaExpanded, onOpen, onClose }) => {
    if (!dialog) return null;
    let activeTrigger = null;
    const isOpen = () => Boolean(dialog.open || dialog.hasAttribute('open'));
    const open = (opener = trigger) => {
      activeTrigger = opener || trigger;
      if (!isOpen()) dialog.showModal ? dialog.showModal() : dialog.setAttribute('open', '');
      if (syncAriaExpanded && activeTrigger) activeTrigger.setAttribute('aria-expanded', 'true');
      onOpen?.(activeTrigger);
      (initialFocus || closeButton)?.focus();
    };
    const close = (restore = true) => {
      if (!isOpen()) return;
      const target = activeTrigger || trigger;
      dialog.close && dialog.open ? dialog.close() : dialog.removeAttribute('open');
      if (syncAriaExpanded && target) target.setAttribute('aria-expanded', 'false');
      onClose?.(target);
      activeTrigger = null;
      if (restore && target) target.focus();
    };
    closeButton?.addEventListener('click', () => close(true));
    dialog.addEventListener('cancel', (e) => { e.preventDefault(); close(true); });
    dialog.addEventListener('click', (e) => { if (e.target === dialog) close(true); });
    dialog.addEventListener('keydown', (e) => {
      if (e.key !== 'Tab' || !isOpen()) return;
      const items = all(FOCUSABLE, dialog).filter((el) => !el.hidden && el.getClientRects().length > 0);
      if (!items.length) return;
      const active = document.activeElement;
      const edge = e.shiftKey ? items[0] : items[items.length - 1];
      if (active === edge || !dialog.contains(active)) {
        e.preventDefault();
        (e.shiftKey ? items[items.length - 1] : items[0]).focus();
      }
    });
    if (!dialog.showModal) document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && isOpen()) close(true); });
    return { open, close, isOpen };
  };

  const focusNavigationTarget = (target) => {
    if (!target) return;
    root.classList.add('is-measured');
    if (!target.matches(FOCUSABLE) && !target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1');
    target.scrollIntoView({ behavior: reducedMotion.matches ? 'auto' : 'smooth', block: 'start' });
    target.focus({ preventScroll: true });
  };

  const store = {
    get(key) {
      try {
        return window.localStorage.getItem(key);
      } catch {
        return null;
      }
    },
    set(key, value) {
      try {
        window.localStorage.setItem(key, value);
      } catch {
        // Private mode: the choice simply lasts for this visit
      }
    },
  };

  /* 1. Languages. English ships in the HTML; the dictionary loads on demand. */
  const CITY = { en: 'Khujand', ru: 'Худжанд', tj: 'Хуҷанд' };
  const HALLS_EN = {
    '01': {
      era: 'Era I, antiquity',
      title: 'Echoes of Khujand',
      detail: 'The entry gallery: archaeological finds from the region with labels in three languages.',
    },
    '05': {
      era: 'Era II, the Silk Road',
      title: 'Citadel & trade routes',
      detail: 'Manuscripts and ceramics linked by a route map, with ElevenLabs telling the story aloud.',
    },
    12: {
      era: 'Era IV, modern Sughd',
      title: 'Living heritage',
      detail: 'The contemporary collection, structured for quick browsing on a phone in RU, TJ and EN.',
    },
  };

  const dictionaries = {};
  let lang = root.dataset.lang || 'en';
  let silk = null;

  const loadDictionary = async (code) => {
    if (!dictionaries[code]) {
      const module = await import(new URL(`js/i18n/${code}.js`, document.baseURI).href);
      dictionaries[code] = module.default;
    }
  };

  /* Translated value by path, or the English default when no dictionary is loaded. */
  const t = (path, fallback = '') => {
    const value = path.split('.').reduce((node, key) => node?.[key], dictionaries[lang]);
    return value ?? fallback;
  };

  const toast = byId('toast');
  let toastTimer = 0;
  const showToast = (message) => {
    if (!toast) return;
    toast.textContent = message;
    toast.classList.add('is-visible');
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => {
      toast.classList.remove('is-visible');
      toast.textContent = '';
    }, 2600);
  };

  /* 2. Khujand time */
  const clocks = [byId('khujand-time'), byId('footer-khujand-time')].filter(Boolean);
  const clockFormat = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Dushanbe',
    hour: '2-digit',
    minute: '2-digit',
  });
  const syncClock = () => {
    const text = `${CITY[lang]} ${clockFormat.format(new Date())} UTC+5`;
    clocks.forEach((clock) => {
      clock.textContent = text;
    });
  };
  syncClock();
  window.setInterval(syncClock, 15000);

  /* 3. Theme */
  const themeToggle = byId('theme-toggle');
  const themeMeta = document.querySelector('meta[name="theme-color"]');
  const syncTheme = () => {
    const light = root.dataset.theme === 'light';
    themeMeta?.setAttribute('content', light ? '#f4f8ef' : '#07271d');
    const label = light
      ? t('nav.toDark', 'Switch to dark theme')
      : t('nav.toLight', 'Switch to light theme');
    themeToggle?.setAttribute('aria-label', label);
    themeToggle?.setAttribute('title', label);
    themeToggle?.setAttribute('aria-pressed', String(light));
    window.dispatchEvent(new CustomEvent('portfolio:themechange'));
  };
  const toggleTheme = () => {
    root.dataset.theme = root.dataset.theme === 'light' ? 'dark' : 'light';
    store.set('portfolio-theme', root.dataset.theme);
    syncTheme();
  };
  themeToggle?.addEventListener('click', toggleTheme);
  lightMedia.addEventListener('change', () => {
    if (store.get('portfolio-theme')) return;
    root.dataset.theme = lightMedia.matches ? 'light' : 'dark';
    syncTheme();
  });
  syncTheme();

  /* 4. Applying a language */
  const langButtons = all('[data-lang-btn]');
  const langCycleBtn = byId('lang-cycle-btn');
  const cmdkInput = byId('cmdk-input');
  const menuToggle = byId('menu-toggle');
  const afterLanguage = [];

  const translatePage = () => {
    document.title = t('title', document.title);
    document.querySelector('meta[name="description"]')?.setAttribute('content', t('description'));
    all('[data-i18n]').forEach((el) => {
      el.textContent = t(el.dataset.i18n, el.textContent);
    });
    all('[data-i18n-aria]').forEach((el) => {
      el.setAttribute('aria-label', t(el.dataset.i18nAria, el.getAttribute('aria-label')));
    });
    all('[data-i18n-alt]').forEach((el) => {
      el.setAttribute('alt', t(el.dataset.i18nAlt, el.getAttribute('alt')));
    });
    cmdkInput?.setAttribute('placeholder', t('cmdk.placeholder'));
    if (menuToggle) {
      const open = menuToggle.getAttribute('aria-expanded') === 'true';
      menuToggle.setAttribute('aria-label', open ? t('nav.closeMenu') : t('nav.openMenu'));
    }
    syncTheme();
    afterLanguage.forEach((sync) => sync());
  };

  let translated = false;
  const applyLanguage = (next, persist = false) => {
    lang = next === 'ru' || next === 'tj' ? next : 'en';
    root.dataset.lang = lang;
    root.lang = lang === 'tj' ? 'tg' : lang;
    if (persist) store.set('portfolio-lang', lang);

    langButtons.forEach((button) => {
      const active = button.dataset.langBtn === lang;
      button.classList.toggle('is-active', active);
      button.setAttribute('aria-pressed', String(active));
    });
    if (langCycleBtn) {
      langCycleBtn.textContent = lang.toUpperCase();
      langCycleBtn.setAttribute('aria-label', `Language ${lang.toUpperCase()}, click to switch`);
    }
    syncClock();
    silk?.weave(lang);

    if (lang === 'en' && !translated) return;
    translated = true;
    const requested = lang;
    loadDictionary(requested)
      .then(() => {
        if (lang === requested) translatePage();
      })
      .catch(() => showToast('The translation could not be loaded. Check your connection.'));
  };

  langButtons.forEach((button) => {
    button.addEventListener('click', () => applyLanguage(button.dataset.langBtn, true));
  });
  langCycleBtn?.addEventListener('click', () => {
    const order = ['en', 'ru', 'tj'];
    applyLanguage(order[(order.indexOf(lang) + 1) % order.length], true);
  });

  /* 5. The cloth. Without WebGL or with reduced motion the poster stays. */
  const silkStage = byId('hero-3d-container');
  const silkPoster = byId('hero-prism-poster');
  const threadsBtn = byId('hud-btn-wireframe');
  let threadsOn = false;

  const setThreads = (on) => {
    threadsOn = on;
    threadsBtn?.classList.toggle('active', on);
    threadsBtn?.setAttribute('aria-pressed', String(on));
    silkPoster?.classList.toggle('is-wireframe', on);
    silk?.setThreads(on);
  };
  threadsBtn?.addEventListener('click', () => setThreads(!threadsOn));
  byId('hud-btn-scan')?.addEventListener('click', () => {
    if (silk) {
      silk.ripple();
      return;
    }
    silkPoster?.classList.add('is-scanning');
    window.setTimeout(() => silkPoster?.classList.remove('is-scanning'), 500);
  });
  byId('hud-btn-reset')?.addEventListener('click', () => {
    setThreads(false);
    silk?.reset();
  });

  const pauseBtn = byId('hud-btn-pause');
  let silkPaused = store.get('portfolio-motion') === 'paused';
  const syncPause = () => {
    const label = silkPaused ? t('hero.btnPlay', 'Let the cloth move') : t('hero.btnPause', 'Pause the cloth');
    pauseBtn?.setAttribute('aria-label', label);
    pauseBtn?.setAttribute('title', label);
    pauseBtn?.querySelector('use').setAttribute('href', silkPaused ? '#i-play' : '#i-pause');
    silk?.setPaused(silkPaused);
  };
  pauseBtn?.addEventListener('click', () => {
    silkPaused = !silkPaused;
    store.set('portfolio-motion', silkPaused ? 'paused' : 'moving');
    syncPause();
  });
  afterLanguage.push(syncPause);
  syncPause();

  const startSilk = () => {
    if (silk || reducedMotion.matches || !silkStage) return;
    import(new URL('js/hero-webgl.js', document.baseURI).href)
      .then((module) => {
        silk = module.mountHeroSilk({
          container: silkStage,
          canvas: byId('hero-3d-canvas'),
          poster: silkPoster,
          lang,
        });
        silk?.setThreads(threadsOn);
        silk?.setPaused(silkPaused);
        if (!silk && pauseBtn) pauseBtn.hidden = true;
      })
      .catch(() => {
        // The poster is a complete picture on its own
        if (pauseBtn) pauseBtn.hidden = true;
      });
  };
  const startSilkWhenIdle = () => whenIdle(startSilk);
  if (document.readyState === 'complete') startSilkWhenIdle();
  else window.addEventListener('load', startSilkWhenIdle, { once: true });

  if (lang !== 'en') applyLanguage(lang);

  /* 6. Mobile menu */
  const mobileMenu = byId('mobile-menu');
  const mobileClose = byId('mobile-menu-close');
  const menuCtrl = createModalDialogController({
    dialog: mobileMenu,
    trigger: menuToggle,
    closeButton: mobileClose,
    initialFocus: mobileClose,
    syncAriaExpanded: true,
    onOpen: () => {
      menuToggle?.setAttribute('aria-label', t('nav.closeMenu', 'Close menu'));
      document.body.classList.add('menu-open');
    },
    onClose: () => {
      menuToggle?.setAttribute('aria-label', t('nav.openMenu', 'Open menu'));
      document.body.classList.remove('menu-open');
    },
  });
  const menuIsOpen = () => Boolean(menuCtrl?.isOpen());
  menuToggle?.addEventListener('click', () => (menuIsOpen() ? menuCtrl.close(true) : menuCtrl?.open(menuToggle)));
  window.matchMedia('(min-width: 1024px)').addEventListener('change', (e) => {
    if (e.matches && menuIsOpen()) menuCtrl?.close(false);
  });

  /* 7. In-page navigation */
  const scrollToSection = (selector) => {
    const target = byId(selector.slice(1));
    if (!target) return;
    focusNavigationTarget(target);
    window.history.replaceState(null, '', selector);
  };
  all('a[href^="#"]').forEach((link) => {
    link.addEventListener('click', (event) => {
      const selector = link.getAttribute('href');
      if (!selector || selector === '#' || !byId(selector.slice(1))) return;
      event.preventDefault();
      if (mobileMenu?.contains(link) && menuIsOpen()) menuCtrl.close(false);
      scrollToSection(selector);
    });
  });

  const navLinks = all('.desktop-nav a');
  const sectionObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        navLinks.forEach((link) => {
          if (link.getAttribute('href') === `#${entry.target.id}`) link.setAttribute('aria-current', 'true');
          else link.removeAttribute('aria-current');
        });
      });
    },
    { rootMargin: '-35% 0px -55% 0px' }
  );
  all('main section[id]').forEach((section) => sectionObserver.observe(section));

  /* 8. Museum halls */
  const hallTriggers = all('[data-hall-trigger]');
  const routeStops = all('[data-route-stop]');
  let activeHall = '01';
  const syncHall = () => {
    const hall = t(`projects.halls.${activeHall}`, HALLS_EN[activeHall]);
    byId('museum-hall-title').textContent = hall.title;
    byId('museum-hall-detail').textContent = hall.detail;
    byId('museum-hall-era').textContent = hall.era;
  };
  hallTriggers.forEach((trigger) => {
    trigger.addEventListener('click', () => {
      activeHall = trigger.dataset.hallCode;
      hallTriggers.forEach((button) => {
        const active = button === trigger;
        button.classList.toggle('is-active', active);
        button.setAttribute('aria-pressed', String(active));
      });
      routeStops.forEach((stop) => {
        stop.classList.toggle('is-active', stop.dataset.routeStop === activeHall);
      });
      syncHall();
    });
  });
  afterLanguage.push(syncHall);

  /* 9. Hall sound: plucked notes from oscillators, a different phrase per hall */
  const audioBtn = byId('museum-audio-btn');
  const waveCanvas = byId('museum-wave-canvas');
  if (audioBtn && waveCanvas) {
    const PHRASES = {
      '01': [220, 0, 261.63, 293.66, 0, 329.63, 293.66, 0],
      '05': [293.66, 311.13, 0, 369.99, 392, 0, 369.99, 311.13],
      12: [261.63, 329.63, 392, 0, 440, 392, 329.63, 0],
    };
    const pen = waveCanvas.getContext('2d');
    const audioLabel = audioBtn.querySelector('span');
    const audioIcon = audioBtn.querySelector('use');
    let audio = null;
    let master = null;
    let analyser = null;
    let samples = null;
    let playing = false;
    let step = 0;
    let sequencer = 0;
    let waveFrame = 0;

    const drawWave = () => {
      const { width, height } = waveCanvas;
      const bars = 60;
      const slot = width / bars;
      if (playing && analyser) analyser.getByteTimeDomainData(samples);
      pen.clearRect(0, 0, width, height);
      pen.fillStyle = window.getComputedStyle(waveCanvas).color;
      for (let i = 0; i < bars; i += 1) {
        const resting = 0.1 + 0.32 * Math.abs(Math.sin(i * 0.41) * Math.cos(i * 0.13));
        const live = samples ? Math.abs(samples[i * 4] - 128) / 14 : 0;
        const barHeight = Math.max(4, Math.min(1, playing ? 0.08 + live : resting) * height);
        pen.fillRect(i * slot, (height - barHeight) / 2, slot * 0.55, barHeight);
      }
    };

    const pluck = (frequency) => {
      const now = audio.currentTime;
      const voice = audio.createOscillator();
      const envelope = audio.createGain();
      voice.type = 'triangle';
      voice.frequency.value = frequency;
      envelope.gain.setValueAtTime(0.0001, now);
      envelope.gain.exponentialRampToValueAtTime(0.22, now + 0.012);
      envelope.gain.exponentialRampToValueAtTime(0.0001, now + 1.1);
      voice.connect(envelope).connect(master);
      voice.start(now);
      voice.stop(now + 1.15);
    };

    const syncAudioLabel = () => {
      audioIcon.setAttribute('href', playing ? '#i-stop' : '#i-play');
      audioLabel.textContent = playing
        ? t('projects.audioStop', 'Stop the sound')
        : t('projects.audioPlay', "Play the hall's sound");
    };

    const loopWave = () => {
      drawWave();
      if (playing && !reducedMotion.matches) waveFrame = window.requestAnimationFrame(loopWave);
    };

    const stopAudio = () => {
      playing = false;
      window.clearInterval(sequencer);
      window.cancelAnimationFrame(waveFrame);
      master?.gain.setTargetAtTime(0, audio.currentTime, 0.08);
      audioBtn.setAttribute('aria-pressed', 'false');
      syncAudioLabel();
      drawWave();
    };

    const startAudio = () => {
      playing = true;
      step = 0;
      audioBtn.setAttribute('aria-pressed', 'true');
      syncAudioLabel();
      try {
        if (!audio) {
          audio = new AudioContext();
          master = audio.createGain();
          analyser = audio.createAnalyser();
          analyser.fftSize = 512;
          samples = new Uint8Array(analyser.fftSize);
          master.connect(analyser).connect(audio.destination);
        }
        audio.resume();
        master.gain.setTargetAtTime(0.5, audio.currentTime, 0.02);
        sequencer = window.setInterval(() => {
          const phrase = PHRASES[activeHall];
          const note = phrase[step % phrase.length];
          if (note) pluck(note);
          step += 1;
        }, 270);
      } catch {
        // No audio device: the button still toggles its state
      }
      loopWave();
    };

    audioBtn.addEventListener('click', () => (playing ? stopAudio() : startAudio()));
    document.addEventListener('visibilitychange', () => {
      if (document.hidden && playing) stopAudio();
    });
    window.addEventListener('portfolio:themechange', drawWave);
    afterLanguage.push(syncAudioLabel);
    whenIdle(drawWave);
  }

  /* 10. Image payload slider: 42.8 MB of PNG/JPG down to 6.4 MB of WebP */
  const optSlider = byId('museum-opt-slider');
  const optSaving = byId('museum-opt-saving');
  if (optSlider && optSaving) {
    const syncPayload = () => {
      const share = Number(optSlider.value) / 100;
      const [size, change] = optSaving.children;
      size.textContent = `${(42.8 - share * 36.4).toFixed(1)} ${t('projects.mb', 'MB')}`;
      change.textContent = share ? `-${Math.round(share * 85)}%` : '0%';
      optSlider.style.setProperty('--opt-split', `${share * 100}%`);
      optSlider.setAttribute('aria-valuetext', `${size.textContent}, ${change.textContent}`);
    };
    optSlider.addEventListener('input', syncPayload);
    afterLanguage.push(syncPayload);
    syncPayload();
  }

  /* 11. Lab: a real damped spring (stiffness 210, damping 9, mass 1) */
  const springStage = byId('craft-spring-stage');
  const springBtn = byId('craft-magnetic-btn');
  const springLine = byId('craft-spring-line');
  const springStatus = byId('craft-magnetic-status');
  let springClicks = 0;
  const syncSpringStatus = () => {
    springStatus.textContent = t('craft.c1Status', 'Clicks: {n}').replace('{n}', springClicks);
  };
  if (springBtn) {
    springBtn.addEventListener('click', () => {
      springClicks += 1;
      syncSpringStatus();
    });
    afterLanguage.push(syncSpringStatus);
  }
  if (springBtn && springStage && !reducedMotion.matches) {
    const spring = { x: 0, y: 0, vx: 0, vy: 0, tx: 0, ty: 0 };
    let origin = null;
    let springFrame = 0;
    let lastTime = 0;

    const tick = (now) => {
      const dt = Math.min((now - lastTime) / 1000, 0.032);
      lastTime = now;
      for (const axis of ['x', 'y']) {
        const force = (spring[`t${axis}`] - spring[axis]) * 210 - spring[`v${axis}`] * 9;
        spring[`v${axis}`] += force * dt;
        spring[axis] += spring[`v${axis}`] * dt;
      }
      springBtn.style.setProperty('--mag-x', `${spring.x.toFixed(2)}px`);
      springBtn.style.setProperty('--mag-y', `${spring.y.toFixed(2)}px`);
      springLine.setAttribute('x2', String(springStage.clientWidth / 2 + spring.x));
      springLine.setAttribute('y2', String(springStage.clientHeight / 2 + spring.y));
      const energy =
        Math.abs(spring.vx) + Math.abs(spring.vy) +
        Math.abs(spring.tx - spring.x) + Math.abs(spring.ty - spring.y);
      springFrame = energy > 0.15 ? window.requestAnimationFrame(tick) : 0;
    };
    const wakeSpring = () => {
      if (springFrame) return;
      lastTime = performance.now();
      springFrame = window.requestAnimationFrame(tick);
    };
    const clamp = (value, limit) => Math.max(-limit, Math.min(limit, value));

    springBtn.addEventListener('pointerdown', (event) => {
      origin = [event.clientX - spring.x, event.clientY - spring.y];
      springBtn.setPointerCapture(event.pointerId);
    });
    springBtn.addEventListener('pointermove', (event) => {
      if (!origin) return;
      spring.tx = clamp(event.clientX - origin[0], springStage.clientWidth / 2 - 72);
      spring.ty = clamp(event.clientY - origin[1], springStage.clientHeight / 2 - 36);
      wakeSpring();
    });
    const letGo = () => {
      origin = null;
      spring.tx = 0;
      spring.ty = 0;
      wakeSpring();
    };
    springBtn.addEventListener('pointerup', letGo);
    springBtn.addEventListener('pointercancel', letGo);
  }

  const tiltCard = byId('craft-tilt-card');
  if (tiltCard) {
    const PRESETS = [[0, 0, 50, 50], [10, -16, 18, 20], [-10, 16, 82, 78]];
    let preset = 0;
    const applyTilt = ([x, y, glareX, glareY]) => {
      tiltCard.style.setProperty('--tilt-x', `${x}deg`);
      tiltCard.style.setProperty('--tilt-y', `${y}deg`);
      tiltCard.style.setProperty('--glare-x', `${glareX}%`);
      tiltCard.style.setProperty('--glare-y', `${glareY}%`);
    };
    tiltCard.parentElement.addEventListener('pointermove', (event) => {
      if (reducedMotion.matches || event.pointerType !== 'mouse' || event.target.closest('button')) return;
      const rect = tiltCard.parentElement.getBoundingClientRect();
      const x = (event.clientX - rect.left) / rect.width;
      const y = (event.clientY - rect.top) / rect.height;
      applyTilt([((0.5 - y) * 26).toFixed(2), ((x - 0.5) * 32).toFixed(2), Math.round(x * 100), Math.round(y * 100)]);
    });
    tiltCard.parentElement.addEventListener('pointerleave', () => applyTilt(PRESETS[preset]));
    byId('craft-tilt-demo-btn')?.addEventListener('click', () => {
      preset = (preset + 1) % PRESETS.length;
      applyTilt(PRESETS[preset]);
    });
  }

  const budgetStage = byId('craft-budget-stage');
  const budgetToggle = byId('craft-opt-toggle');
  if (budgetStage && budgetToggle) {
    const syncBudget = () => {
      const after = budgetStage.dataset.mode === 'after';
      budgetToggle.setAttribute('aria-pressed', String(after));
      budgetToggle.textContent = after
        ? t('craft.c3BtnAfter', 'Show before')
        : t('craft.c3BtnBefore', 'Show now');
    };
    budgetToggle.addEventListener('click', () => {
      budgetStage.dataset.mode = budgetStage.dataset.mode === 'after' ? 'before' : 'after';
      syncBudget();
    });
    afterLanguage.push(syncBudget);
  }

  /* 12. Certificate viewer */
  const certificateDialog = byId('certificate-dialog');
  const certClose = byId('certificate-dialog-close');
  const certificates = all('[data-certificate-trigger]');
  const certCtrl = createModalDialogController({
    dialog: certificateDialog,
    closeButton: certClose,
    initialFocus: certClose,
  });
  if (certCtrl && certificates.length) {
    const image = byId('certificate-dialog-image');
    let index = 0;

    const showCertificate = (next) => {
      index = (next + certificates.length) % certificates.length;
      const { src, caption, meta, verify } = certificates[index].dataset;
      image.src = src;
      image.alt = caption;
      byId('certificate-dialog-caption').textContent = caption;
      byId('certificate-dialog-meta').textContent = `${index + 1} / ${certificates.length} · ${meta}`;
      byId('certificate-dialog-verify').href = verify;
    };

    certificates.forEach((trigger, position) => {
      trigger.addEventListener('click', () => {
        showCertificate(position);
        certCtrl.open(trigger);
      });
    });
    byId('certificate-dialog-prev').addEventListener('click', () => showCertificate(index - 1));
    byId('certificate-dialog-next').addEventListener('click', () => showCertificate(index + 1));
    certificateDialog.addEventListener('keydown', (event) => {
      if (event.key === 'ArrowLeft') showCertificate(index - 1);
      else if (event.key === 'ArrowRight') showCertificate(index + 1);
      else return;
      event.preventDefault();
    });
  }

  /* 13. Clipboard */
  const copyText = (value) => {
    const field = document.createElement('textarea');
    field.value = value;
    field.readOnly = true;
    field.className = 'sr-only';
    document.body.append(field);
    field.select();
    let copied = false;
    try {
      copied = document.execCommand('copy');
    } catch {
      copied = false;
    }
    field.remove();
    if (!copied && navigator.clipboard) {
      navigator.clipboard.writeText(value).catch(() => {});
      copied = true;
    }
    return copied;
  };

  const EMAIL = 'zunur007@gmail.com';
  const copyBtn = byId('copy-email-btn');
  if (copyBtn) {
    const label = copyBtn.querySelector('span');
    const status = byId('copy-email-status');
    let copyTimer = 0;
    copyBtn.addEventListener('click', () => {
      const copied = copyText(EMAIL);
      label.textContent = copied ? t('contact.copied', 'Copied') : EMAIL;
      status.textContent = copied ? t('contact.copiedLive', 'Email address copied to clipboard.') : EMAIL;
      copyBtn.classList.toggle('is-copied', copied);
      window.clearTimeout(copyTimer);
      copyTimer = window.setTimeout(() => {
        label.textContent = t('contact.copy', 'Copy email');
        status.textContent = '';
        copyBtn.classList.remove('is-copied');
      }, 2400);
    });
  }

  /* 14. Command palette (Ctrl+K or Command+K) */
  const cmdkDialog = byId('cmdk-dialog');
  const cmdkList = byId('cmdk-list');
  const openTab = (url) => window.open(url, '_blank', 'noopener,noreferrer');
  const GROUPS = { work: 'Work', section: 'Sections', action: 'Actions', lang: 'Language', open: 'Open site' };
  const COMMANDS = [
    ['museum', 'work', 'Historical Museum of Sughd Region', 'museum khujand archive webp музей осорхона', () => scrollToSection('#case-museum')],
    ['token', 'work', '«The Next Token» AI media', 'next token telegram ai news следующий токен', () => scrollToSection('#case-next-token')],
    ['craft', 'section', 'Lab: spring, light, page weight', 'craft lab spring tilt budget лаборатория озмоишгоҳ', () => scrollToSection('#craft')],
    ['experience', 'section', 'Experience and education', 'khpitti osimi university lyceum опыт образование таҷриба', () => scrollToSection('#experience')],
    ['certificates', 'section', 'DeepLearning.AI certificates', 'certificates credentials proof сертификаты сертификатҳо', () => scrollToSection('#certificates')],
    ['email', 'action', `Copy email ${EMAIL}`, 'email mail contact почта тамос', () => {
      if (copyText(EMAIL)) showToast(t('contact.copiedLive', 'Email address copied to clipboard.'));
    }],
    ['telegram', 'action', 'Copy Telegram @cloudety', 'telegram contact телеграм', () => {
      if (copyText('@cloudety')) showToast(t('contact.copiedTg', 'Telegram handle copied to clipboard.'));
    }],
    ['theme', 'action', 'Switch theme', 'theme dark light mode тема светлая тёмная мавзӯъ', toggleTheme],
    ['print', 'action', 'Print or save as a PDF resume', 'print pdf resume cv резюме печать чоп', () => window.print()],
    ['langEn', 'lang', 'English', 'english en английский', () => applyLanguage('en', true)],
    ['langRu', 'lang', 'Русский', 'russian ru русский', () => applyLanguage('ru', true)],
    ['langTj', 'lang', 'Тоҷикӣ', 'tajik tj таджикский точики', () => applyLanguage('tj', true)],
    ['openMuseum', 'open', 'Museum site khujand-museum.com', 'museum website музей осорхона', () => openTab('https://khujand-museum.com')],
    ['openToken', 'open', '«The Next Token» on Telegram', 'telegram channel канал', () => openTab('https://t.me/the_next_token')],
    ['openGithub', 'open', 'GitHub profile @umarusmoni', 'github code repository', () => openTab('https://github.com/umarusmoni')],
  ];
  let matches = [];
  let activeCommand = 0;

  const highlight = (next) => {
    const items = all('.cmdk-item', cmdkList);
    if (!items.length) return;
    activeCommand = (next + items.length) % items.length;
    items.forEach((item, position) => {
      const active = position === activeCommand;
      item.classList.toggle('is-active', active);
      item.setAttribute('aria-selected', String(active));
      if (active) {
        item.scrollIntoView({ block: 'nearest' });
        cmdkInput.setAttribute('aria-activedescendant', item.id);
      }
    });
  };

  const runCommand = (command) => {
    cmdkCtrl?.close(false);
    command.run();
  };

  const renderCommands = () => {
    const query = cmdkInput.value.trim().toLowerCase();
    matches = COMMANDS.map(([id, group, title, keywords, run]) => ({
      id,
      run,
      title: t(`cmdk.items.${id}`, title),
      group: t(`cmdk.groups.${group}`, GROUPS[group]),
      search: `${title} ${keywords}`,
    })).filter((command) => `${command.title} ${command.search}`.toLowerCase().includes(query));

    cmdkInput.removeAttribute('aria-activedescendant');
    if (!matches.length) {
      const empty = document.createElement('li');
      empty.className = 'cmdk-empty';
      empty.textContent = t('cmdk.empty', 'Nothing found. Try museum, theme or email.');
      cmdkList.replaceChildren(empty);
      return;
    }
    cmdkList.replaceChildren(
      ...matches.map((command, position) => {
        const item = document.createElement('li');
        item.className = 'cmdk-item';
        item.id = `cmdk-option-${position}`;
        item.setAttribute('role', 'option');
        const title = document.createElement('span');
        title.textContent = command.title;
        const group = document.createElement('span');
        group.className = 'cmdk-item-group';
        group.textContent = command.group;
        item.append(title, group);
        item.addEventListener('click', () => runCommand(command));
        item.addEventListener('pointermove', () => {
          if (activeCommand !== position) highlight(position);
        });
        return item;
      })
    );
    highlight(0);
  };

  const cmdkCtrl = createModalDialogController({
    dialog: cmdkDialog,
    initialFocus: cmdkInput,
    onOpen: () => {
      if (cmdkInput) cmdkInput.value = '';
      renderCommands();
    },
  });

  const openPalette = (opener = null) => {
    if (!cmdkCtrl || cmdkCtrl.isOpen() || certCtrl?.isOpen()) return;
    if (menuIsOpen()) menuCtrl.close(false);
    cmdkCtrl.open(opener || document.activeElement);
  };

  all('#cmdk-trigger, #mobile-cmdk-btn').forEach((btn) => btn.addEventListener('click', () => openPalette(btn)));
  cmdkInput?.addEventListener('input', renderCommands);
  cmdkDialog?.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowDown') highlight(activeCommand + 1);
    else if (event.key === 'ArrowUp') highlight(activeCommand - 1);
    else if (event.key === 'Enter' && matches[activeCommand]) runCommand(matches[activeCommand]);
    else return;
    event.preventDefault();
  });
  document.addEventListener('keydown', (event) => {
    if (!(event.metaKey || event.ctrlKey) || event.key.toLowerCase() !== 'k') return;
    event.preventDefault();
    if (cmdkCtrl?.isOpen()) cmdkCtrl.close(true);
    else openPalette(document.activeElement);
  });
});
