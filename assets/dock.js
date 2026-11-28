// Dock page: play the intro clip only while it's on screen, never for visitors who turn off
// motion (they see the poster and can press Play), and let anyone pause it.
(function () {
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  document.querySelectorAll('video[data-autoplay]').forEach((video) => {
    const button = video.closest('figure') && video.closest('figure').querySelector('.video-toggle');
    let pausedByVisitor = false;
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
    const update = () => {
      if (visible && !pausedByVisitor && !reduceMotion.matches) play(); else pause();
    };

    if (button) {
      button.hidden = false;
      button.addEventListener('click', () => {
        if (video.paused) { pausedByVisitor = false; play(); } else { pausedByVisitor = true; pause(); }
      });
    }
    // With reduced motion, Play is an explicit choice, so honour it.
    if (reduceMotion.matches) pausedByVisitor = true;

    if ('IntersectionObserver' in window) {
      new IntersectionObserver((entries) => {
        visible = entries[0].isIntersecting;
        if (!visible) { if (!video.paused) { video.pause(); show(false); } return; }
        update();
      }, { threshold: 0.25 }).observe(video);
    } else {
      visible = true;
      update();
    }
  });
})();
