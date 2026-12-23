export function startCarousel(root) {
  const slides = [...root.querySelectorAll('[data-slide]')];
  const controls = root.querySelector('[data-carousel-controls]');
  const toggle = root.querySelector('[data-carousel-action="toggle"]');
  const counter = root.querySelector('[data-carousel-count]');
  const announcer = root.querySelector('[data-carousel-status]');
  if (slides.length < 2 || !controls || !toggle || !counter || !announcer) return () => {};

  const events = new AbortController();
  const listenerOptions = { signal: events.signal };
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  let current = 0;
  let timer;
  let rotating = !motion.matches;
  let hovering = false;
  let inView = true;

  function syncPlayback() {
    clearTimeout(timer);
    timer = undefined;
    const active = slides[current];
    const video = active.querySelector('video');
    const playing = rotating && inView && !document.hidden;
    if (video && playing) {
      video.muted = true;
      video.play().catch(() => {});
    } else if (video) {
      video.pause();
    }

    if (playing && !hovering) timer = setTimeout(() => step(1), 6000);
    toggle.textContent = rotating ? 'Ⅱ' : '▶';
    toggle.setAttribute('aria-label', rotating ? 'Pause autoplay' : 'Start autoplay');
  }

  function step(delta, announce = false) {
    const departing = slides[current];
    const video = departing.querySelector('video');
    if (video) {
      video.pause();
      if (video.readyState) video.currentTime = 0;
    }
    departing.hidden = true;
    current = (current + delta + slides.length) % slides.length;
    slides[current].hidden = false;
    const position = `${current + 1} / ${slides.length}`;
    counter.textContent = position;
    if (announce) announcer.textContent = `${slides[current].querySelector('h2').textContent}, ${position}`;
    syncPlayback();
  }

  controls.addEventListener('click', (event) => {
    const button = event.target.closest('button[data-carousel-action]');
    if (!button) return;
    switch (button.dataset.carouselAction) {
      case 'previous':
        step(-1, true);
        break;
      case 'next':
        step(1, true);
        break;
      case 'toggle':
        rotating = !rotating;
        syncPlayback();
        break;
    }
  }, listenerOptions);

  root.addEventListener('focusin', (event) => {
    if (!event.target.closest('[data-slide]')) return;
    rotating = false;
    syncPlayback();
  }, listenerOptions);

  const stage = root.querySelector('[data-carousel-stage]');
  stage.addEventListener('pointerenter', (event) => {
    if (event.pointerType !== 'mouse') return;
    hovering = true;
    syncPlayback();
  }, listenerOptions);

  stage.addEventListener('pointerleave', () => {
    hovering = false;
    syncPlayback();
  }, listenerOptions);

  document.addEventListener('visibilitychange', syncPlayback, listenerOptions);
  motion.addEventListener('change', (event) => {
    if (!event.matches) return;
    rotating = false;
    syncPlayback();
  }, listenerOptions);

  const observer = new IntersectionObserver(([entry]) => {
    if (events.signal.aborted) return;
    inView = entry.isIntersecting;
    syncPlayback();
  }, { threshold: 0 });
  observer.observe(stage);

  controls.hidden = false;
  syncPlayback();

  return () => {
    observer.disconnect();
    events.abort();
    clearTimeout(timer);
    slides[current].querySelector('video')?.pause();
  };
}
