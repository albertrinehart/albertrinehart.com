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

  // On phones, pictures sit in rows that swipe. Safari waits to load a picture that's off to the side,
  // so load a whole row once it's near the screen.
  if (window.matchMedia('(max-width: 767px)').matches) {
    const near = new IntersectionObserver((entries) => entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      near.unobserve(entry.target);
      entry.target.querySelectorAll('img[loading="lazy"]').forEach((img) => { img.loading = 'eager'; });
    }), { rootMargin: '600px 0px' });
    document.querySelectorAll('.screens').forEach((row) => near.observe(row));
  }
})();
