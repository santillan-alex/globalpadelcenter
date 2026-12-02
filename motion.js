/* Global Padel Center — movimiento.
   Todo el contenido es visible sin JS. GSAP + ScrollTrigger (cdnjs) suman capas
   solo si el usuario no pidió menos movimiento. Los formularios nunca se animan. */
(() => {
  const root = document.documentElement;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* Tercer tiempo: el corte que está en el centro de la pantalla se enciende. */
  const cuts = [...document.querySelectorAll('.dx-tt-cuts > article')];
  if (cuts.length && !reduce && 'IntersectionObserver' in window) {
    root.classList.add('dx-motion');
    cuts[0].classList.add('is-active');
    const io = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        cuts.forEach(cut => cut.classList.toggle('is-active', cut === entry.target));
      });
    }, { rootMargin: '-42% 0px -42% 0px' });
    cuts.forEach(cut => io.observe(cut));
  }

  const gsap = window.gsap;
  const ScrollTrigger = window.ScrollTrigger;
  if (!gsap || !ScrollTrigger) return;
  gsap.registerPlugin(ScrollTrigger);

  const below = el => el.getBoundingClientRect().top > window.innerHeight * 0.92;
  const mm = gsap.matchMedia();

  mm.add('(prefers-reduced-motion: no-preference)', () => {
    root.classList.add('dx-gsap');

    /* 1. Entrada del hero: la foto se asienta y los datos suben en orden. */
    const heroImg = document.querySelector('.service-hero-image');
    const intro = gsap.timeline({ defaults: { ease: 'power3.out' } });
    if (heroImg) intro.fromTo(heroImg, { scale: 1.12 }, { scale: 1, duration: 1.8, ease: 'expo.out' }, 0);
    const heroFacts = gsap.utils.toArray('.fact-grid.is-hero .fact');
    if (heroFacts.length) intro.from(heroFacts, { y: 28, autoAlpha: 0, duration: 0.8, stagger: 0.08 }, 0.45);

    /* 2. Al bajar, la foto del hero se aleja y el texto sube más rápido (profundidad). */
    const hero = document.querySelector('.service-hero');
    if (hero && heroImg) {
      gsap.to(heroImg, { yPercent: 14, ease: 'none', scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: true } });
      gsap.to('.service-hero-content', { y: -70, ease: 'none', scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: true } });
      gsap.to('.service-hero .dx-court', { yPercent: -18, rotation: 4, ease: 'none', scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: true } });
    }

    /* 3. Cintas de texto: velocidad atada a la velocidad del scroll. */
    const tracks = [
      ...gsap.utils.toArray('.dx-ticker-track').map(el => ({ el, to: -50, dur: 38 })),
      ...gsap.utils.toArray('.gpc-marquee .marquee-track').map(el => ({ el, to: -100 / 3, dur: 30 }))
    ];
    const loops = tracks.map(({ el, to, dur }) => {
      el.style.animation = 'none';
      return gsap.to(el, { xPercent: to, ease: 'none', duration: dur, repeat: -1 });
    });
    tracks.forEach(({ el }, i) => {
      const box = el.parentElement;
      box.addEventListener('pointerenter', () => loops[i].pause());
      box.addEventListener('pointerleave', () => loops[i].resume());
    });
    const skews = gsap.utils.toArray('.dx-ticker-group');
    const setSkew = skews.length ? gsap.quickTo(skews, 'skewX', { duration: 0.5, ease: 'power3' }) : null;
    if (loops.length) {
      ScrollTrigger.create({
        start: 0,
        end: 'max',
        onUpdate: self => {
          const v = self.getVelocity();
          const boost = gsap.utils.clamp(1, 7, 1 + Math.abs(v) / 350);
          const dir = self.direction;
          loops.forEach(loop => {
            gsap.to(loop, { timeScale: dir * boost, duration: 0.15, overwrite: true });
            gsap.to(loop, { timeScale: dir, duration: 1.2, delay: 0.2, ease: 'power2.out' });
          });
          if (setSkew) setSkew(gsap.utils.clamp(-10, 10, -v / 220));
        }
      });
    }

    /* 4. Revelados al entrar (solo lo que todavía está abajo del primer pantallazo). */
    const revealSel = [
      '.service-block > h2', '.service-block > .gpc-kicker', '.service-overview > h2', '.service-faq > h2',
      '.dx-tt-stick > h2', '.split-block h2', '.service-cards > article', '.steps li', '.photo-strip img',
      '.split-block > img', '.veggie-row', '.service-faq details', '.cta-band-inner > *',
      '.dx-bento > article', '.variant-plans h2', '.variant-plans-intro', '.story-stat',
      '.bar-content > *', '.events-grid > *', '.gallery-head', '.sponsors-head', '.location-grid > div:first-child'
    ].join(',');
    const toReveal = gsap.utils.toArray(revealSel).filter(el => !el.closest('form') && below(el));
    gsap.set(toReveal, { autoAlpha: 0, y: 44 });
    ScrollTrigger.batch(toReveal, {
      start: 'top 90%',
      once: true,
      onEnter: batch => gsap.to(batch, { autoAlpha: 1, y: 0, duration: 0.95, ease: 'power3.out', stagger: 0.09, overwrite: true })
    });

    /* 5. Capacidades que cuentan al entrar (80 y 120 personas). */
    gsap.utils.toArray('.dx-cap').forEach(el => {
      const target = parseInt(el.textContent, 10);
      if (!target) return;
      const counter = { n: 0 };
      el.textContent = '0';
      gsap.to(counter, {
        n: target,
        duration: 1.6,
        ease: 'power2.out',
        snap: { n: 1 },
        onUpdate: () => { el.textContent = String(counter.n); },
        scrollTrigger: { trigger: el, start: 'top 85%', once: true }
      });
    });

    /* 6. La pelota recorre los pasos de reserva. */
    gsap.utils.toArray('.steps').forEach(list => {
      gsap.fromTo(list, { '--p': 0 }, { '--p': 1, ease: 'none', scrollTrigger: { trigger: list, start: 'top 75%', end: 'bottom 45%', scrub: 0.6 } });
    });

    const refresh = () => ScrollTrigger.refresh();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(refresh);
    window.addEventListener('load', refresh, { once: true });

    return () => {
      root.classList.remove('dx-gsap');
      tracks.forEach(({ el }) => { el.style.animation = ''; });
    };
  });

  /* Escritorio: parallax en fotos reales y botones "magnéticos". */
  mm.add('(prefers-reduced-motion: no-preference) and (min-width: 861px)', () => {
    gsap.utils.toArray('.split-block > img, .photo-strip img').forEach(img => {
      gsap.fromTo(img, { yPercent: -5 }, { yPercent: 5, ease: 'none', scrollTrigger: { trigger: img, start: 'top bottom', end: 'bottom top', scrub: true } });
    });
    gsap.utils.toArray('.dx-b-img').forEach(img => {
      gsap.fromTo(img, { yPercent: -7, scale: 1.16 }, { yPercent: 7, scale: 1.16, ease: 'none', scrollTrigger: { trigger: img.parentElement, start: 'top bottom', end: 'bottom top', scrub: true } });
    });
    const ttPhoto = document.querySelector('.dx-tt-photo');
    if (ttPhoto) {
      gsap.fromTo(ttPhoto, { scale: 1 }, { scale: 1.08, ease: 'none', scrollTrigger: { trigger: '.dx-tt-grid', start: 'top center', end: 'bottom center', scrub: true } });
    }
    const heroPhoto = document.querySelector('.variant-hero-photo');
    if (heroPhoto) {
      gsap.to(heroPhoto, { yPercent: 8, ease: 'none', scrollTrigger: { trigger: '.scene-hero', start: 'top top', end: 'bottom top', scrub: true } });
    }

    const cleanups = [];
    if (window.matchMedia('(pointer: fine)').matches) {
      gsap.utils.toArray('.gpc-button-primary, .gpc-nav-cta').forEach(btn => {
        if (btn.closest('form')) return;
        const xTo = gsap.quickTo(btn, 'x', { duration: 0.4, ease: 'power3' });
        const yTo = gsap.quickTo(btn, 'y', { duration: 0.4, ease: 'power3' });
        const move = e => {
          const r = btn.getBoundingClientRect();
          xTo((e.clientX - (r.left + r.width / 2)) * 0.22);
          yTo((e.clientY - (r.top + r.height / 2)) * 0.3);
        };
        const leave = () => { xTo(0); yTo(0); };
        btn.addEventListener('pointermove', move);
        btn.addEventListener('pointerleave', leave);
        cleanups.push(() => { btn.removeEventListener('pointermove', move); btn.removeEventListener('pointerleave', leave); });
      });
    }
    return () => cleanups.forEach(fn => fn());
  });
})();
