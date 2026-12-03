(() => {
  const config = window.GPC_CONFIG || {};
  const allowed = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term', 'gclid', 'gbraid', 'wbraid', 'fbclid'];
  const params = new URLSearchParams(location.search);
  let attribution = {};
  try { attribution = JSON.parse(sessionStorage.getItem('gpc-attribution') || '{}'); } catch (_) {}
  if (!attribution || typeof attribution !== 'object' || Array.isArray(attribution)) attribution = {};
  if (allowed.some(key => params.has(key))) {
    attribution = Object.fromEntries(allowed.filter(key => params.has(key)).map(key => [key, params.get(key).slice(0, 250)]));
    try { sessionStorage.setItem('gpc-attribution', JSON.stringify(attribution)); } catch (_) {}
  }
  // Prefilled WhatsApp messages. data-wa-service picks the phone; data-wa-message picks the text.
  const messages = {
    general: 'Hola Global, tengo una consulta.',
    padel: 'Hola Global, quiero consultar turnos disponibles para jugar al pádel.',
    padel_clases: 'Hola Global, quiero info sobre clases de pádel para mi nivel.',
    padel_torneos: 'Hola Global, quiero saber cuándo es el próximo torneo y en qué categoría me puedo anotar.',
    eventos: 'Hola Global, quiero cotizar un evento. Somos unas __ personas y la fecha sería __.',
    eventos_corporativo: 'Hola Global, quiero cotizar un evento para mi empresa. Somos unas __ personas.',
    eventos_cumple: 'Hola Global, quiero festejar mi cumple en Global. Somos unas __ personas.',
    bar: 'Hola Global, quiero reservar una mesa en el bar.',
    bar_menu: 'Hola Global, ¿me pasan la carta del bar?',
    bar_tercer_tiempo: 'Hola Global, quiero reservar un tercer tiempo con asado. Opción: __. Somos unas __ personas y sería el día __.',
    viandas: 'Hola Global, quiero pedir viandas. ¿Me pasan el menú de esta semana?',
    viandas_convenio: 'Hola Global, quiero un convenio de viandas para mi empresa.'
  };
  const pageService = document.body?.dataset.service || 'general';
  document.querySelectorAll('[data-wa-service]').forEach(link => {
    // data-wa-service="page" (shared footer) uses the page's own service number and message.
    const service = link.dataset.waService === 'page' ? (config.phones?.[pageService] ? pageService : 'general') : link.dataset.waService;
    const phone = config.phones?.[service] || config.phones?.general;
    const key = link.dataset.waMessage || service;
    if (phone) link.href = `https://wa.me/${phone}?text=${encodeURIComponent(messages[key] || messages[service] || messages.general)}`;
    link.target = '_blank'; link.rel = 'noopener noreferrer';
    link.addEventListener('click', () => window.GPCTrack?.('click_whatsapp', { service, placement: link.dataset.section || 'commercial', whatsapp_action: key, page_path: location.pathname }));
  });
  // Other commercial CTAs (FUDO, anchors to forms, links to service pages).
  document.querySelectorAll('[data-track]').forEach(link => {
    if (link.dataset.waService && link.dataset.track === 'click_whatsapp') return;
    link.addEventListener('click', () => window.GPCTrack?.(link.dataset.track, { service: link.dataset.service || pageService, placement: link.dataset.section || '', page_path: location.pathname }));
  });
  // Mobile sticky CTA: hide it while a form or the footer is on screen so it never covers fields.
  const sticky = document.querySelector('[data-mobile-cta]');
  if (sticky && 'IntersectionObserver' in window) {
    const visible = new Set();
    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => entry.isIntersecting ? visible.add(entry.target) : visible.delete(entry.target));
      sticky.classList.toggle('is-hidden', visible.size > 0);
    }, { threshold: 0.05 });
    document.querySelectorAll('.lead-form, .site-footer, [data-hide-sticky]').forEach(el => observer.observe(el));
  }
  document.querySelectorAll('[data-newsletter-form]').forEach(form => {
    const status = form.querySelector('.newsletter-status');
    const button = form.querySelector('[type=submit]');
    const ready = config.newsletterEnabled === true && typeof config.newsletterEndpoint === 'string' && config.newsletterEndpoint.startsWith('/') && !config.newsletterEndpoint.startsWith('//');
    if (!ready) {
      form.hidden = true;
      const fallback = document.createElement('div');
      fallback.className = 'footer-updates';
      fallback.innerHTML = '<h3>Novedades de Global</h3><p>Torneos, eventos y novedades del club.</p><a href="https://www.instagram.com/globalpadelcenter/" target="_blank" rel="noopener noreferrer">Ver novedades en Instagram ↗</a>';
      form.after(fallback);
      return;
    }
    button.disabled = false;
    let sending = false;
    form.addEventListener('submit', async event => {
      event.preventDefault();
      if (sending || !form.reportValidity()) return;
      if (!ready) { status.textContent = 'Prueba completada. No guardamos tu email ni activamos una suscripción.'; return; }
      sending = true; button.disabled = true; status.textContent = 'Enviando…';
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 12000);
      try {
        const response = await fetch(config.newsletterEndpoint, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: form.elements.email.value.trim(), marketingConsent: form.elements.marketingConsent.checked, consentVersion: 'newsletter-v2', page: location.pathname }), signal: controller.signal });
        const result = await response.json();
        if (!response.ok || result.ok !== true || !result.receiptId) throw new Error('not_received');
        status.textContent = 'Recibimos tu solicitud. Revisá tu email para continuar.';
        form.reset();
      } catch (_) { status.textContent = 'No pudimos confirmar la suscripción. Intentá nuevamente más tarde.'; }
      finally { clearTimeout(timeout); sending = false; button.disabled = false; }
    });
  });
  document.querySelectorAll('[data-lead-form]').forEach(form => {
    const status = form.querySelector('.form-status');
    const button = form.querySelector('[type=submit]');
    const notice = form.querySelector('[data-form-notice]');
    const ready = config.formsEnabled === true;
    if (notice) notice.textContent = ready ? '' : 'Al continuar se abre WhatsApp con tu consulta escrita. Vos confirmás el envío.';
    if (!ready) button.textContent = 'Continuar por WhatsApp';
    const nameField = form.elements.name;
    const phoneField = form.elements.phone;
    nameField?.addEventListener('input', () => nameField.setCustomValidity(''));
    phoneField?.addEventListener('input', () => phoneField.setCustomValidity(''));
    if (form.dataset.formPlacement === 'hero_b') button.disabled = false;
    const date = form.querySelector('[name=date]');
    if (date) {
      const today = new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/Argentina/Cordoba' }).format(new Date());
      date.min = new Date(Date.parse(today + 'T00:00:00Z') + 7 * 86400000).toISOString().slice(0,10);
      const guests = form.elements.guests;
      const space = form.elements.space;
      const syncCapacity = () => { guests.max = ['Bar','Canchas + bar'].includes(space.value) ? '80' : '120'; };
      space.addEventListener('change', syncCapacity);
      form.addEventListener('reset', () => queueMicrotask(syncCapacity));
      syncCapacity();
    }
    let sending = false;
    form.addEventListener('submit', async event => {
      event.preventDefault();
      if (sending || !form.reportValidity()) return;
      const data = Object.fromEntries(new FormData(form));
      if (data.website) return;
      if (!String(data.name || '').trim()) {
        nameField.setCustomValidity('Ingresá tu nombre.');
        nameField.reportValidity();
        return;
      }
      const digits = String(data.phone || '').replace(/\D/g, '');
      if (digits.length < 8 || digits.length > 15) {
        phoneField.setCustomValidity('Revisá el WhatsApp: ingresá entre 8 y 15 números.');
        phoneField.reportValidity();
        return;
      }
      if (!ready) {
        // Mientras no haya receptor de formularios, la consulta sale por WhatsApp ya escrita.
        const service = config.phones?.[data.service] ? data.service : (config.phones?.[pageService] ? pageService : 'general');
        const labels = { service: 'Me interesa', eventType: 'Tipo de evento', date: 'Fecha', time: 'Horario', guests: 'Personas', space: 'Espacio', food: 'Comida', company: 'Empresa', employees: 'Empleados', email: 'Email', message: 'Mensaje' };
        const names = { eventos: 'Eventos', viandas: 'Viandas', bar: 'Bar / Gastronomía', padel: 'Pádel', general: 'Consulta general' };
        const lines = [`Hola Global, soy ${data.name.trim()}.`];
        Object.entries(labels).forEach(([key, label]) => {
          const value = String(data[key] || '').trim();
          if (value) lines.push(`${label}: ${key === 'service' ? (names[value] || value) : value}`);
        });
        lines.push(`Mi WhatsApp: ${data.phone.trim()}`);
        const url = `https://wa.me/${config.phones?.[service] || config.phones?.general}?text=${encodeURIComponent(lines.join('\n'))}`;
        window.GPCTrack?.('generate_lead', { service: data.service || service, form_type: form.dataset.formType || (date ? 'event' : 'general'), placement: form.dataset.formPlacement || '', delivery: 'whatsapp', page_path: location.pathname });
        status.textContent = 'Te llevamos a WhatsApp con tu consulta escrita. Confirmá el envío allí.';
        location.assign(url);
        return;
      }
      sending = true; button.disabled = true; status.textContent = 'Enviando tu consulta…';
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 12000);
      try {
        const response = await fetch(config.leadEndpoint, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...data, consent: data.consent === 'on', attribution, page: location.pathname }), signal: controller.signal });
        const result = await response.json();
        if (!response.ok || result.ok !== true || !result.receiptId) throw new Error('not_received');
        status.textContent = '¡Gracias por escribirnos! Recibimos tu consulta y te vamos a contactar por WhatsApp.';
        window.GPCTrack?.('generate_lead', { service: data.service, form_type: form.dataset.formType || (date ? 'event' : 'general'), placement: form.dataset.formPlacement || '', page_path: location.pathname });
        form.reset();
      } catch (_) { status.textContent = 'No pudimos confirmar la recepción. Podés consultar por WhatsApp o volver a intentarlo.'; }
      finally { clearTimeout(timeout); sending = false; button.disabled = false; }
    });
  });
})();
