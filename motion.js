/* Global Padel Center — movimiento v3 "Luz de cancha".
   Regla: todo el contenido se ve y se usa sin JS. GSAP + ScrollTrigger (cdnjs) suman capas
   solo si no se pidió menos movimiento. Lo pesado (WebGL, scroll suave, cursor) solo en
   escritorio con mouse; el celular recibe efectos livianos. Los formularios nunca se animan. */
(() => {
  const root = document.documentElement;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const desktopFx = () =>
    window.matchMedia('(pointer: fine) and (min-width: 1024px)').matches &&
    !(navigator.connection && navigator.connection.saveData) &&
    (navigator.hardwareConcurrency || 4) >= 4;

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
  if (!gsap || !ScrollTrigger || reduce) return;
  gsap.registerPlugin(ScrollTrigger);
  root.classList.add('fx');

  const below = el => el.getBoundingClientRect().top > window.innerHeight * 0.92;
  const inForm = el => !!el.closest('form, .inquiry-panel, .variant-hero-panel');
  const heroH1 = document.querySelector('.commercial-page .service-hero h1, .scene-hero h1');

  /* ---------- Partir títulos en palabras (y letras para el h1) ---------- */
  function split(el, chars) {
    const parts = [];
    const read = node => node.childNodes.forEach(ch => {
      if (ch.nodeType === 3) parts.push(ch.textContent);
      else if (ch.nodeType === 1) { parts.push(' '); read(ch); parts.push(' '); }
    });
    read(el);
    const label = parts.join('').replace(/\s+/g, ' ').trim();
    const walk = node => {
      [...node.childNodes].forEach(child => {
        if (child.nodeType === 3) {
          const parts = child.textContent.split(/(\s+)/);
          const frag = document.createDocumentFragment();
          parts.forEach(part => {
            if (!part) return;
            if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(' ')); return; }
            const w = document.createElement('gpc-t');
            w.className = 'fx-w';
            const inner = document.createElement('gpc-t');
            inner.className = 'fx-wi';
            if (chars) {
              [...part].forEach(ch => {
                const c = document.createElement('gpc-t');
                c.className = 'fx-c';
                c.textContent = ch;
                inner.appendChild(c);
              });
            } else {
              inner.textContent = part;
            }
            w.appendChild(inner);
            frag.appendChild(w);
          });
          child.replaceWith(frag);
        } else if (child.nodeType === 1 && child.tagName !== 'BR' && child.tagName !== 'SUP') {
          walk(child);
        }
      });
    };
    walk(el);
    if (chars) {
      el.setAttribute('aria-label', label);
      [...el.children].forEach(c => c.setAttribute('aria-hidden', 'true'));
    }
    el.classList.add('fx-split');
    return el;
  }
  const unmask = el => el.classList.add('fx-done');

  /* ---------- Texto que se "decodifica" (datos y números) ---------- */
  const GLYPHS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  function scramble(el, { duration = 1.1, delay = 0, trigger = null } = {}) {
    if (el.children.length) return;
    const final = el.textContent;
    const len = final.length;
    const o = { p: 0 };
    let run = null;
    const begin = () => {
      if (run) return;
      el.textContent = '';
      const keep = document.createElement('gpc-t');
      keep.className = 'fx-scr-keep';
      keep.textContent = final;
      run = document.createElement('gpc-t');
      run.className = 'fx-scr-run';
      run.setAttribute('aria-hidden', 'true');
      el.classList.add('fx-scr');
      el.append(keep, run);
    };
    const end = () => { el.classList.remove('fx-scr'); el.textContent = final; };
    const render = () => {
      const n = Math.floor(o.p * len);
      let s = '';
      for (let i = 0; i < len; i++) {
        const c = final[i];
        if (i < n || /[\s.,:;%²·\-–]/.test(c)) { s += c; continue; }
        if (/\d/.test(c)) s += Math.floor(Math.random() * 10);
        else if (/[a-záéíóúñ]/.test(c)) s += GLYPHS[Math.floor(Math.random() * 26)].toLowerCase();
        else if (/[A-ZÁÉÍÓÚÑ]/.test(c)) s += GLYPHS[Math.floor(Math.random() * 26)];
        else s += c;
      }
      run.textContent = s;
    };
    const vars = { p: 1, duration, delay, ease: 'power1.inOut', onStart: begin, onUpdate: () => { begin(); render(); }, onComplete: end };
    if (trigger) vars.scrollTrigger = { trigger, start: 'top 88%', once: true };
    gsap.to(o, vars);
  }

  const mm = gsap.matchMedia();
  /* Lo que no se ve en el primer pantallazo se arma cuando el navegador queda libre (sin tareas largas al cargar). */
  const idle = (fn, timeout = 1500) => ('requestIdleCallback' in window ? requestIdleCallback(fn, { timeout }) : setTimeout(fn, 200));

  /* =================== Para todos (celular incluido) =================== */
  mm.add('(prefers-reduced-motion: no-preference)', () => {
    root.classList.add('dx-gsap');

    /* 1. Entrada del hero: las letras del título suben desde la línea de saque. */
    const heroImg = document.querySelector('.service-hero-image');
    const intro = gsap.timeline({ defaults: { ease: 'expo.out' } });
    if (heroImg) intro.fromTo(heroImg, { scale: 1.14 }, { scale: 1, duration: 2, ease: 'expo.out' }, 0);
    if (heroH1) {
      split(heroH1, true);
      intro.from(heroH1.querySelectorAll('.fx-c'), {
        yPercent: 115, rotate: 8, duration: 1.15, stagger: { each: 0.022 }, onComplete: () => unmask(heroH1)
      }, 0.1);
    }
    const heroCopy = document.querySelectorAll('.service-hero-content > p:not(.gpc-kicker), .service-hero-content .gpc-actions, .variant-hero-copy .hero-description, .variant-hero-copy .gpc-actions');
    if (heroCopy.length) intro.from(heroCopy, { y: 24, autoAlpha: 0, duration: 0.9, stagger: 0.08, ease: 'power3.out' }, 0.55);
    const heroFacts = gsap.utils.toArray('.fact-grid.is-hero .fact');
    if (heroFacts.length) intro.from(heroFacts, { y: 28, autoAlpha: 0, duration: 0.8, stagger: 0.08, ease: 'power3.out' }, 0.6);
    gsap.utils.toArray('.fact-grid.is-hero .fact strong').forEach((el, i) => {
      if (below(el)) scramble(el, { duration: 1, trigger: el });
      else scramble(el, { duration: 1, delay: 0.75 + i * 0.1 });
    });

  });

  idle(() => mm.add('(prefers-reduced-motion: no-preference)', () => {
    const heroImg = document.querySelector('.service-hero-image');
    /* 2. Al bajar, la foto del hero se aleja y el texto sube más rápido (profundidad). */
    const hero = document.querySelector('.service-hero');
    if (hero && heroImg) {
      gsap.to([heroImg], { yPercent: 14, ease: 'none', scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: true } });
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
    const skews = gsap.utils.toArray('.dx-ticker-group, .gpc-marquee .marquee-group');
    const setSkew = skews.length ? gsap.quickTo(skews, 'skewX', { duration: 0.5, ease: 'power3' }) : null;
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
        if (window.__gpcGL) window.__gpcGL.setVelocity(v / 2600);
      }
    });

    /* 4. Títulos de sección: cada palabra sube desde atrás de una máscara. */
    const titles = gsap.utils.toArray('main h2').filter(h => !inForm(h) && below(h) && !h.closest('.stories-viewer'));
    titles.forEach(h => {
      split(h, false);
      gsap.from(h.querySelectorAll('.fx-wi'), {
        yPercent: 110, duration: 1, ease: 'expo.out', stagger: 0.05,
        scrollTrigger: { trigger: h, start: 'top 88%', once: true },
        onComplete: () => unmask(h)
      });
    });

    /* 5. Revelados al entrar (lo que no es foto ni título). */
    const revealSel = [
      '.service-block > .gpc-kicker', '.service-cards > article', '.steps li', '.veggie-row', '.service-faq details',
      '.cta-band-inner > *', '.dx-bento > article', '.variant-plans-intro', '.story-stat',
      '.bar-content > *', '.events-grid > *', '.gallery-subtitle', '.sponsors-head > p', '.location-grid > div:first-child > :not(h2)'
    ].join(',');
    const toReveal = gsap.utils.toArray(revealSel).filter(el => !inForm(el) && below(el));
    gsap.set(toReveal, { autoAlpha: 0, y: 44 });
    ScrollTrigger.batch(toReveal, {
      start: 'top 90%',
      once: true,
      onEnter: batch => gsap.to(batch, { autoAlpha: 1, y: 0, duration: 0.95, ease: 'power3.out', stagger: 0.09, overwrite: true })
    });

    /* 6. Fotos: se destapan como una persiana y se asientan (clip-path). */
    const photos = gsap.utils.toArray('.split-block > img, .photo-strip img, .dx-tt-photo').filter(below);
    photos.forEach((img, i) => {
      gsap.fromTo(img,
        { clipPath: 'inset(100% 0% 0% 0%)', scale: 1.18 },
        { clipPath: 'inset(0% 0% 0% 0%)', scale: 1, duration: 1.4, ease: 'expo.inOut', delay: (i % 3) * 0.08,
          scrollTrigger: { trigger: img, start: 'top 90%', once: true }, clearProps: 'clipPath,scale' });
    });

    /* 7. Datos que se decodifican: capacidades y números del club. */
    gsap.utils.toArray('.dx-cap, .story-stats strong').forEach(el => scramble(el, { duration: 1.2, trigger: el }));

    /* 8. La pelota recorre los pasos de reserva. */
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
  }), 700);

  /* =================== Escritorio con mouse =================== */
  idle(() => mm.add('(prefers-reduced-motion: no-preference) and (min-width: 1024px) and (pointer: fine)', () => {
    if (!desktopFx()) return;
    root.classList.add('fx-desk');
    const cleanups = [];

    /* Parallax en fotos reales. */
    gsap.utils.toArray('.split-block, .photo-strip').forEach(box => {
      box.querySelectorAll(':scope > img').forEach((img, i) => {
        gsap.fromTo(img, { yPercent: -4 - i * 2 }, { yPercent: 4 + i * 2, ease: 'none', scrollTrigger: { trigger: box, start: 'top bottom', end: 'bottom top', scrub: true } });
      });
    });
    gsap.utils.toArray('.dx-b-img').forEach(img => {
      gsap.fromTo(img, { yPercent: -7, scale: 1.16 }, { yPercent: 7, scale: 1.16, ease: 'none', scrollTrigger: { trigger: img.parentElement, start: 'top bottom', end: 'bottom top', scrub: true } });
    });
    const ttPhoto = document.querySelector('.dx-tt-photo');
    if (ttPhoto) gsap.fromTo(ttPhoto, { scale: 1 }, { scale: 1.08, ease: 'none', immediateRender: false, scrollTrigger: { trigger: '.dx-tt-grid', start: 'top center', end: 'bottom center', scrub: true } });

    /* La banda lima se abre a todo el ancho mientras entra (solo escritorio: ahí el texto queda lejos del borde). */
    gsap.utils.toArray('.cta-band').forEach(band => {
      gsap.fromTo(band,
        { clipPath: 'inset(0% 6% 0% 6% round 28px)' },
        { clipPath: 'inset(0% 0% 0% 0% round 0px)', ease: 'none', scrollTrigger: { trigger: band, start: 'top bottom', end: 'top 45%', scrub: 0.5 } });
    });

    /* "Así se vive Global": la fila de historias se recorre de costado, fijada en pantalla. */
    const gallery = document.querySelector('.experience-gallery');
    const strip = gallery && gallery.querySelector('.global-stories');
    if (strip) {
      gallery.classList.add('fx-hscroll');
      /* El visor de historias sale de la sección fijada para quedar por encima de todo. */
      const viewer = gallery.querySelector('[data-stories-viewer]');
      if (viewer) document.body.appendChild(viewer);
      /* Escenario pegajoso (position: sticky): no hay pin ni saltos de layout. */
      const stage = document.createElement('div');
      stage.className = 'fx-hstage';
      while (gallery.firstChild) stage.appendChild(gallery.firstChild);
      gallery.appendChild(stage);
      const dist = () => Math.max(0, strip.scrollWidth - window.innerWidth + 48);
      const setH = () => { gallery.style.height = Math.round(window.innerHeight + dist()) + 'px'; };
      setH();
      const tween = gsap.to(strip, {
        x: () => -dist(), ease: 'none',
        scrollTrigger: { trigger: gallery, start: 'top top', end: () => '+=' + dist(), scrub: 0.6, invalidateOnRefresh: true, onRefreshInit: setH }
      });
      gsap.utils.toArray(strip.children).forEach(card => {
        gsap.fromTo(card, { rotate: 4, yPercent: 8 }, {
          rotate: 0, yPercent: 0, ease: 'none',
          scrollTrigger: { trigger: card, containerAnimation: tween, start: 'left right', end: 'left 55%', scrub: true }
        });
      });
      /* Con teclado: si una historia recibe foco, el scroll la trae a la vista. */
      const onFocus = e => {
        const card = e.target.closest('.story-card');
        const st = tween.scrollTrigger;
        if (!card || !st) return;
        const p = gsap.utils.clamp(0, 1, (card.offsetLeft - window.innerWidth * 0.3) / Math.max(1, dist()));
        const y = st.start + p * (st.end - st.start);
        if (window.__gpcLenis) window.__gpcLenis.scrollTo(y, { immediate: true }); else window.scrollTo(0, y);
        requestAnimationFrame(() => { gallery.scrollLeft = 0; stage.scrollLeft = 0; });
      };
      strip.addEventListener('focusin', onFocus);
      cleanups.push(() => {
        strip.removeEventListener('focusin', onFocus);
        while (stage.firstChild) gallery.insertBefore(stage.firstChild, stage);
        stage.remove();
        gallery.style.height = '';
        gallery.classList.remove('fx-hscroll');
      });
    }

    /* Botones con imán. */
    gsap.utils.toArray('.gpc-button-primary, .gpc-nav-cta').forEach(btn => {
      if (inForm(btn)) return;
      const xTo = gsap.quickTo(btn, 'x', { duration: 0.4, ease: 'power3' });
      const yTo = gsap.quickTo(btn, 'y', { duration: 0.4, ease: 'power3' });
      const move = e => {
        const r = btn.getBoundingClientRect();
        xTo((e.clientX - (r.left + r.width / 2)) * 0.25);
        yTo((e.clientY - (r.top + r.height / 2)) * 0.32);
      };
      const leave = () => { xTo(0); yTo(0); };
      btn.addEventListener('pointermove', move);
      btn.addEventListener('pointerleave', leave);
      cleanups.push(() => { btn.removeEventListener('pointermove', move); btn.removeEventListener('pointerleave', leave); gsap.set(btn, { clearProps: 'x,y' }); });
    });

    /* Cursor con etiqueta según lo que hay abajo. */
    const cursor = document.createElement('div');
    cursor.className = 'fx-cursor';
    cursor.setAttribute('aria-hidden', 'true');
    cursor.innerHTML = '<span class="fx-cursor-label"></span>';
    document.body.appendChild(cursor);
    const label = cursor.firstChild;
    const cx = gsap.quickTo(cursor, 'x', { duration: 0.45, ease: 'power3' });
    const cy = gsap.quickTo(cursor, 'y', { duration: 0.45, ease: 'power3' });
    const labels = [
      ['form, .inquiry-panel, input, select, textarea, .stories-viewer, iframe', null, 'is-off'],
      ['.story-card', 'Ver'],
      ['a, button, summary, label', null, 'is-link']
    ];
    const onMove = e => { cx(e.clientX); cy(e.clientY); cursor.classList.add('is-on'); };
    const onOver = e => {
      let text = '';
      let cls = '';
      for (const [sel, t, c] of labels) {
        if (e.target.closest(sel)) { text = t || ''; cls = c || (t ? 'is-label' : ''); break; }
      }
      label.textContent = text;
      cursor.className = 'fx-cursor is-on' + (cls ? ' ' + cls : '');
    };
    const onOut = () => cursor.classList.remove('is-on');
    window.addEventListener('pointermove', onMove, { passive: true });
    document.addEventListener('pointerover', onOver, { passive: true });
    document.documentElement.addEventListener('pointerleave', onOut);
    cleanups.push(() => {
      window.removeEventListener('pointermove', onMove);
      document.removeEventListener('pointerover', onOver);
      document.documentElement.removeEventListener('pointerleave', onOut);
      cursor.remove();
    });

    /* Fotos líquidas al pasar el mouse: se deforman y separan los colores. */
    const NS = 'http://www.w3.org/2000/svg';
    const defs = document.createElementNS(NS, 'svg');
    defs.setAttribute('class', 'fx-defs');
    defs.setAttribute('aria-hidden', 'true');
    document.body.appendChild(defs);
    const liquid = gsap.utils.toArray('.dx-b-img, .split-block > img, .photo-strip img, .dx-tt-photo');
    liquid.forEach((img, i) => {
      const id = 'fx-liquid-' + i;
      defs.insertAdjacentHTML('beforeend',
        `<filter id="${id}" x="-5%" y="-5%" width="110%" height="110%" color-interpolation-filters="sRGB">
          <feTurbulence type="fractalNoise" baseFrequency="0.008 0.02" numOctaves="2" seed="${i + 2}" result="n"/>
          <feDisplacementMap in="SourceGraphic" in2="n" scale="0" xChannelSelector="R" yChannelSelector="G" result="d"/>
          <feColorMatrix in="d" type="matrix" values="1 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 1 0" result="r"/>
          <feOffset in="r" dx="0" result="ro"/>
          <feColorMatrix in="d" type="matrix" values="0 0 0 0 0 0 1 0 0 0 0 0 0 0 0 0 0 0 1 0" result="g"/>
          <feColorMatrix in="d" type="matrix" values="0 0 0 0 0 0 0 0 0 0 0 0 1 0 0 0 0 0 1 0" result="b"/>
          <feOffset in="b" dx="0" result="bo"/>
          <feBlend in="ro" in2="g" mode="screen" result="rg"/>
          <feBlend in="rg" in2="bo" mode="screen"/>
        </filter>`);
      const f = defs.querySelector('#' + id);
      const disp = f.querySelector('feDisplacementMap');
      const offs = f.querySelectorAll('feOffset');
      const turb = f.querySelector('feTurbulence');
      const area = img.closest('article') || img;
      const st = { s: 0, o: 0, f: 0.008 };
      const apply = () => {
        disp.setAttribute('scale', st.s.toFixed(2));
        offs[0].setAttribute('dx', st.o.toFixed(2));
        offs[1].setAttribute('dx', (-st.o).toFixed(2));
        turb.setAttribute('baseFrequency', `${st.f.toFixed(4)} ${(st.f * 2.4).toFixed(4)}`);
      };
      const enter = () => {
        img.style.filter = `url(#${id})`;
        gsap.timeline({ onUpdate: apply })
          .to(st, { s: 12, o: 2.5, f: 0.011, duration: 0.45, ease: 'power2.out', overwrite: true })
          .to(st, { s: 0, o: 0, f: 0.008, duration: 1.1, ease: 'power3.out' });
      };
      const leave = () => {
        gsap.to(st, { s: 0, o: 0, duration: 0.4, ease: 'power2.out', overwrite: true, onUpdate: apply, onComplete: () => { img.style.filter = ''; } });
      };
      area.addEventListener('pointerenter', enter);
      area.addEventListener('pointerleave', leave);
      cleanups.push(() => { area.removeEventListener('pointerenter', enter); area.removeEventListener('pointerleave', leave); img.style.filter = ''; });
    });
    cleanups.push(() => defs.remove());

    /* Grano de película fijo, como la foto de una cancha de noche. */
    const grain = document.createElement('div');
    grain.className = 'fx-grain';
    grain.setAttribute('aria-hidden', 'true');
    document.body.appendChild(grain);
    cleanups.push(() => grain.remove());

    requestAnimationFrame(() => ScrollTrigger.refresh());
    return () => { root.classList.remove('fx-desk'); cleanups.forEach(fn => fn()); };
  }), 1200);

  /* =================== Lo pesado, cuando la página ya cargó =================== */
  function loadScript(src) {
    return new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = src;
      s.async = true;
      s.crossOrigin = 'anonymous';
      s.onload = resolve;
      s.onerror = reject;
      document.head.appendChild(s);
    });
  }

  function heavy() {
    if (!desktopFx()) return;

    /* Scroll suave (Lenis) sincronizado con ScrollTrigger. */
    loadScript('https://cdn.jsdelivr.net/npm/lenis@1.1.20/dist/lenis.min.js').then(() => {
      if (!window.Lenis || !desktopFx()) return;
      const lenis = new window.Lenis({ duration: 1.15, smoothWheel: true, wheelMultiplier: 1 });
      window.__gpcLenis = lenis;
      root.classList.add('fx-smooth');
      lenis.on('scroll', ScrollTrigger.update);
      gsap.ticker.add(time => lenis.raf(time * 1000));
      gsap.ticker.lagSmoothing(0);
      document.addEventListener('click', e => {
        const a = e.target.closest('a[href^="#"], a[href^="/#"]');
        if (!a || e.defaultPrevented) return;
        const hash = a.getAttribute('href').replace(/^\//, '');
        if (hash.length < 2 || (a.getAttribute('href').startsWith('/#') && location.pathname !== '/')) return;
        const target = document.querySelector(hash);
        if (!target) return;
        e.preventDefault();
        lenis.scrollTo(target, { offset: -90, duration: 1.3 });
        history.pushState(null, '', hash);
      });
      const viewer = document.querySelector('[data-stories-viewer]');
      if (viewer) {
        viewer.setAttribute('data-lenis-prevent', '');
        new MutationObserver(() => (viewer.classList.contains('is-open') ? lenis.stop() : lenis.start()))
          .observe(viewer, { attributes: true, attributeFilter: ['class'] });
      }
    }).catch(() => {});

    /* WebGL en la foto del hero. */
    const homeHost = document.querySelector('.variant-hero-photo');
    const svcImg = document.querySelector('.service-hero-image');
    loadScript('/hero-gl.js?v=3').then(() => {
      if (!window.GPCHeroGL || !desktopFx()) return;
      let api = null;
      if (homeHost) {
        api = window.GPCHeroGL({
          host: homeHost,
          area: document.querySelector('.scene-hero') || homeHost,
          src: (document.querySelector('link[rel="preload"][as="image"]') || {}).href || '/assets/optimized/hero-global-hero-desktop.jpg',
          focus: [0.5, 0.5],
          dim: 0.86,
          before: homeHost.firstChild,
          onReady: a => gsap.fromTo(a.state, { vel: 1 }, { vel: 0, duration: 1.4, ease: 'power3.out' })
        });
        if (api) {
          gsap.to(homeHost, { yPercent: 8, ease: 'none', scrollTrigger: { trigger: '.scene-hero', start: 'top top', end: 'bottom top', scrub: true } });
        }
      } else if (svcImg) {
        const section = svcImg.closest('.service-hero');
        const pos = getComputedStyle(svcImg).objectPosition.split(' ').map(v => parseFloat(v) / 100);
        api = window.GPCHeroGL({
          host: section,
          area: section,
          src: svcImg.currentSrc || svcImg.src,
          focus: [isNaN(pos[0]) ? 0.5 : pos[0], isNaN(pos[1]) ? 0.5 : 1 - pos[1]],
          dim: 0.9,
          before: svcImg.nextSibling,
          onReady: a => {
            gsap.fromTo(a.state, { vel: 1 }, { vel: 0, duration: 1.4, ease: 'power3.out' });
            gsap.set(a.canvas, { yPercent: gsap.getProperty(svcImg, 'yPercent') });
            gsap.to(a.canvas, { yPercent: 14, ease: 'none', scrollTrigger: { trigger: section, start: 'top top', end: 'bottom top', scrub: true } });
          }
        });
      }
      if (api) {
        window.__gpcGL = api;
        const scene = (homeHost && document.querySelector('.scene-hero')) || (svcImg && svcImg.closest('.service-hero'));
        ScrollTrigger.create({ trigger: scene, start: 'top top', end: 'bottom top', onUpdate: s => api.setScroll(s.progress) });
      }
    }).catch(() => {});
  }
  if (document.readyState === 'complete') idle(heavy);
  else window.addEventListener('load', () => idle(heavy), { once: true });
})();
