(() => {
  const photo = document.querySelector('.portada-c .variant-hero-photo');
  const line = document.querySelector('.portada-c h1 > span:first-child');
  if (!photo || !line) return;
  const desktop = window.matchMedia('(min-width:981px)');
  let frame = null;
  const update = () => {
    frame = null;
    if (!desktop.matches) {
      photo.style.removeProperty('--plan-veil-start');
      photo.style.removeProperty('--plan-veil-end');
      return;
    }
    const edge = line.getBoundingClientRect().right - photo.getBoundingClientRect().left;
    if (edge <= 0) {
      photo.style.removeProperty('--plan-veil-start');
      photo.style.removeProperty('--plan-veil-end');
      return;
    }
    const overlap = Math.max(22, Math.min(36, parseFloat(getComputedStyle(line).fontSize) * 0.5));
    photo.style.setProperty('--plan-veil-start', Math.max(0, edge - overlap) + 'px');
    photo.style.setProperty('--plan-veil-end', (edge + 10) + 'px');
  };
  const schedule = () => {
    if (frame === null) frame = requestAnimationFrame(update);
  };
  if ('ResizeObserver' in window) {
    const observer = new ResizeObserver(schedule);
    observer.observe(line);
    observer.observe(photo);
  }
  window.addEventListener('resize', schedule, { passive:true });
  desktop.addEventListener?.('change', schedule);
  document.fonts?.ready.then(schedule);
  schedule();
})();
