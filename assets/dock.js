// Dock page.
(function () {
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  // Hero: tap either phone (or the label) to switch between light and dark, like tapping the
  // Dock mark in the app. Dark spreads out in a circle from the mark (CSS clip-path).
  const hero = document.querySelector('.hero-screens');
  const modeToggle = hero && hero.querySelector('.mode-toggle');
  if (hero && modeToggle) {
    const nameEl = modeToggle.querySelector('.mode-name');
    const layers = [...hero.querySelectorAll('.dark-layer')];
    const lightPictures = [...hero.querySelectorAll('.screen > picture')];

    const setDark = (dark) => {
      hero.classList.toggle('is-dark', dark);
      nameEl.textContent = dark ? 'Dark' : 'Light';
      modeToggle.setAttribute('aria-pressed', String(dark));
      // Only the visible screenshots are read out.
      layers.forEach((el) => el.setAttribute('aria-hidden', String(!dark)));
      lightPictures.forEach((el) => el.setAttribute('aria-hidden', String(dark)));
    };
    const flip = () => setDark(!hero.classList.contains('is-dark'));

    hero.classList.add('is-switchable');
    modeToggle.hidden = false;
    modeToggle.addEventListener('click', flip);
    hero.addEventListener('click', (e) => { if (e.target.closest('.screen')) flip(); });
  }

  // Widgets get their own switch with the same label (the hero's only covers the hero). It also
  // sets the shared wallpaper of every Home Screen and Lock Screen mockup (.walls-light/-dark).
  const widgetBlock = document.querySelector('.widget-screens');
  const widgetToggle = widgetBlock && widgetBlock.querySelector('.mode-toggle');
  if (widgetBlock && widgetToggle) {
    const nameEl = widgetToggle.querySelector('.mode-name');
    const flip = () => {
      const dark = !widgetBlock.classList.contains('is-dark');
      widgetBlock.classList.toggle('is-dark', dark);
      const main = document.querySelector('.dock-main');
      main.classList.toggle('walls-dark', dark);
      main.classList.toggle('walls-light', !dark);
      nameEl.textContent = dark ? 'Dark' : 'Light';
      widgetToggle.setAttribute('aria-pressed', String(dark));
    };
    widgetToggle.hidden = false;
    widgetToggle.addEventListener('click', flip);
    widgetBlock.addEventListener('click', (e) => { if (e.target.closest('.screen')) flip(); });
  }

  // Rolling numbers: the old value slides out as the new one slides in (up when counting
  // down, like a departures board; down when counting up). Instant with reduced motion.
  const rollers = new Map();
  const roller = (el) => {
    if (rollers.has(el)) return rollers.get(el);
    el.textContent = '';
    let current = document.createElement('span');
    current.textContent = el.dataset.roll;
    el.appendChild(current);
    const r = {
      value: el.dataset.roll,
      set(value, { instant = false } = {}) {
        value = String(value);
        if (value === r.value) return;
        const down = parseFloat(value) < parseFloat(r.value);
        r.value = value;
        el.dataset.roll = value;
        if (instant || reduceMotion.matches) {
          el.querySelectorAll('span').forEach((s) => s.remove());
          current = document.createElement('span');
          current.textContent = value;
          el.appendChild(current);
          return;
        }
        const old = current;
        const next = document.createElement('span');
        next.textContent = value;
        next.className = down ? 'is-below' : 'is-above';
        el.appendChild(next);
        current = next;
        next.getBoundingClientRect(); // start from the offset position
        next.className = '';
        old.className = down ? 'is-above' : 'is-below';
        setTimeout(() => old.remove(), 500);
      },
    };
    rollers.set(el, r);
    return r;
  };

  // Runs `start` while `el` is on screen and `stop` when it leaves; never with reduced motion.
  const whileVisible = (el, start, stop) => {
    if (!el || !('IntersectionObserver' in window)) return;
    let running = false;
    new IntersectionObserver((entries) => {
      const visible = entries[0].isIntersecting && !reduceMotion.matches;
      if (visible && !running) { running = true; start(); }
      else if (!visible && running) { running = false; stop(); }
    }, { threshold: 0.3 }).observe(el);
  };

  // Widgets: every few seconds one count ticks by one, then back, so they read as live.
  if (widgetBlock) {
    const homeSmall = roller(widgetBlock.querySelector('.dw-small .roll'));
    const homeCircle = roller(widgetBlock.querySelector('.dw-circle .roll'));
    const vital = roller(widgetBlock.querySelector('.dw-medium .dw-col:first-child .roll'));
    const work = roller(widgetBlock.querySelector('.dw-rect .roll'));
    const home = { set: (v) => { homeSmall.set(v); homeCircle.set(v); }, get value() { return homeSmall.value; } };
    const steps = [[home, -1], [work, -1], [vital, -1], [home, 1], [work, 1], [vital, 1]];
    let i = 0;
    let timer = null;
    whileVisible(widgetBlock, () => {
      timer = setInterval(() => {
        const [r, delta] = steps[i++ % steps.length];
        r.set(Number(r.value) + delta);
      }, 2600);
    }, () => clearInterval(timer));
  }

  // Live Activity: a ride to Via Carota whose station fills up, about 10 s, then a 2 s pause.
  const live = document.querySelector('.screen.dl');
  if (live) {
    const cardPin = live.querySelector('.dl-card-pin');
    const islandPin = live.querySelector('.dl-pin-sm');
    const counts = [roller(cardPin.querySelector('.roll')), roller(islandPin.querySelector('.roll'))];
    const dists = [...live.querySelectorAll('.dl-dist .roll, .dl-dist-sm .roll')].map(roller);
    const bar = live.querySelector('.dl-bar span');
    const setCount = (n, opts) => counts.forEach((r) => r.set(n, opts));
    const setDist = (d, opts) => dists.forEach((r) => r.set(d.toFixed(1), opts));
    const setLow = (low) => {
      live.classList.toggle('is-low', low);
      cardPin.classList.toggle('is-low', low);
      islandPin.classList.toggle('is-low', low);
    };

    // Step 4 as a still: the new station, blue, the island compact.
    const settled = () => {
      live.classList.add('no-anim');
      live.classList.remove('is-riding', 'is-expanded');
      live.classList.add('is-switched', 'is-active');
      setLow(false);
      setCount(18, { instant: true });
      setDist(0.3, { instant: true });
      bar.style.setProperty('--progress', '60%');
      live.getBoundingClientRect();
      live.classList.remove('no-anim');
    };
    const reset = () => {
      live.classList.add('no-anim');
      live.classList.remove('is-riding', 'is-expanded', 'is-switched', 'is-active');
      setLow(false);
      setCount(9, { instant: true });
      setDist(0.6, { instant: true });
      bar.style.setProperty('--progress', '4%');
      live.getBoundingClientRect();
      live.classList.remove('no-anim');
    };

    let timers = [];
    const at = (ms, fn) => timers.push(setTimeout(fn, ms));
    const loop = () => {
      reset();
      // The island starts plain, then grows to hold the Live Activity.
      at(200, () => { live.classList.add('is-riding', 'is-active'); bar.style.setProperty('--progress', '72%'); });
      at(2000, () => { setCount(6); setDist(0.5); });
      at(3600, () => { setCount(3); setLow(true); });
      at(4000, () => setDist(0.4));
      at(4800, () => live.classList.add('is-expanded'));
      at(6000, () => setDist(0.3));
      at(7600, () => { live.classList.add('is-switched'); setLow(false); setCount(18); });
      at(8000, () => live.classList.remove('is-expanded'));
      at(12000, loop); // 10 s of ride, a 2 s pause, again
    };
    const stop = () => { timers.forEach(clearTimeout); timers = []; };

    settled();
    whileVisible(live, loop, () => { stop(); settled(); });
  }

  // Videos: play only while on screen, never for visitors who turn off motion (they see the
  // poster and can press Play), and let anyone pause.
  document.querySelectorAll('video[data-autoplay]').forEach((video) => {
    const button = video.closest('figure') && video.closest('figure').querySelector('.video-toggle');
    let pausedByVisitor = reduceMotion.matches;
    let visible = false;

    const show = (playing) => {
      if (!button) return;
      button.textContent = playing ? 'Pause' : 'Play';
      button.setAttribute('aria-pressed', String(!playing));
    };
    const play = () => {
      video.preload = 'auto';
      const p = video.play();
      if (p) p.then(() => show(true)).catch(() => show(false));
    };
    const pause = () => { video.pause(); show(false); };
    const update = () => { if (visible && !pausedByVisitor) play(); else pause(); };

    if (button) {
      button.hidden = false;
      button.addEventListener('click', () => {
        if (video.paused) { pausedByVisitor = false; play(); } else { pausedByVisitor = true; pause(); }
      });
    }

    if ('IntersectionObserver' in window) {
      new IntersectionObserver((entries) => {
        visible = entries[0].isIntersecting;
        update();
      }, { threshold: 0.25 }).observe(video);
    } else {
      visible = true;
      update();
    }
  });
})();
