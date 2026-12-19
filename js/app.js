// App: navegación por hash (el <audio> vive fuera de las vistas, así que la
// radio no se corta al cambiar de página), capítulos de la página y contacto.
// Scripts clásicos (no módulos) para que funcione con doble clic en index.html:
// Vue, CLASSIC_CONFIG, CLASSIC_DATA, lib.js y player.js ya están cargados.
const { createApp, ref, reactive, computed, watch, nextTick } = Vue;
const cfg = CLASSIC_CONFIG;

const NAV = [
  { id: '', label: 'Inicio' },
  { id: 'nosotros', label: 'Nosotros' },
  { id: 'programacion', label: 'Programación' },
  { id: 'blog', label: 'Blog' },
  { id: 'contacto', label: 'Contacto' },
];
// Color del primer capítulo de cada página: la barra superior lo continúa.
const HEADER_TONE = { '': 'paper', nosotros: 'ink', programacion: 'paper', blog: 'paper', contacto: 'red' };

// TEXTO DE EJEMPLO: lo que suena de cada década (confirmar con la radio)
const DECADES = [
  { id: '60', fact: 'La invasión británica y el nacimiento del rock' },
  { id: '70', fact: 'Rock clásico, hard rock y progresivo' },
  { id: '80', fact: 'Rock de estadio, new wave y rock en español' },
  { id: '90', fact: 'Grunge, britpop y los últimos himnos' },
];

// Tira de fotos de "Pide tu canción" (se repite dos veces para el desplazamiento continuo)
const STRIP = [
  ['festival-rock-1970', 'l'], ['guitarra-stratocaster', 'p'], ['marshall-plexi-1968', 'q'],
  ['disqueria-1963', 'l'], ['rockola-wurlitzer-600a', 'p'], ['bateria-slingerland', 'l'],
  ['flying-v-hendrix', 'p'], ['tocadiscos-philips', 'q'], ['concierto-rock', 'l'],
].map(([name, shape]) => ({ src: `assets/archivo/${name}.webp`, shape }));

// ── Estadísticas: Google Analytics 4 ("G-…") o Google Tag Manager ("GTM-…") ──
// Solo si config.js trae gaId y la página no se abre con doble clic.
// Las páginas van por # (#/contacto), que Google no ve solo: cada cambio se manda a mano.
window.dataLayer = window.dataLayer || [];
function gtag() { dataLayer.push(arguments); }
const gaOn = !!cfg.gaId && location.protocol.startsWith('http');
const isGtm = gaOn && cfg.gaId.startsWith('GTM-');
if (gaOn) {
  const s = document.createElement('script');
  s.async = true;
  s.src = isGtm ? `https://www.googletagmanager.com/gtm.js?id=${cfg.gaId}` : `https://www.googletagmanager.com/gtag/js?id=${cfg.gaId}`;
  document.head.appendChild(s);
  if (isGtm) dataLayer.push({ 'gtm.start': Date.now(), event: 'gtm.js' });
  else { gtag('js', new Date()); gtag('config', cfg.gaId, { send_page_view: false }); }
}
// Con Tag Manager los eventos van al dataLayer y Tag Manager los reenvía a GA4 (ver README).
const track = (name, params = {}) => {
  if (!gaOn) return;
  if (isGtm) dataLayer.push({ event: name, ...params });
  else gtag('event', name, params);
};
const trackPage = () => track('page_view', { page_location: location.href, page_title: document.title });

const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
const player = createPlayer(cfg);
const p = player.state;
const HOME_TITLE = document.title; // el del inicio vive en index.html: es el que muestra Google

// Barra espaciadora = pausar / reanudar. No se toca cuando el foco está en algo que
// ya usa el espacio (campos de texto, botones, enlaces, el slider) ni con modificadores.
addEventListener('keydown', (e) => {
  if (e.code !== 'Space' || e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.target.closest?.('input, textarea, select, button, a, [contenteditable], [role="slider"]')) return;
  e.preventDefault(); // que no haga scroll
  player.toggle();
});

// ── Estado compartido por la app y sus componentes ──
const hosts = CLASSIC_DATA.conductores ?? [];
const shows = CLASSIC_DATA.programas ?? [];
const liveDecade = computed(() => (p.playing || p.metaReady) ? decadeOf(p.year) : null);

const waLink = (text = '', number = cfg.contact.whatsapp[0].number) =>
  `https://wa.me/${number}${text ? `?text=${encodeURIComponent(text)}` : ''}`;
const form = reactive({ name: '', message: '', errors: {} });
function sendForm() {
  const errors = {};
  if (!form.name.trim()) errors.name = 'Cuéntanos tu nombre.';
  if (form.message.trim().length < 3) errors.message = 'Dinos qué canción quieres escuchar.';
  form.errors = errors;
  if (Object.keys(errors).length) {
    document.getElementById(errors.name ? 'f-name' : 'f-song').focus();
    return;
  }
  track('pedir_cancion');
  window.open(waLink(`Hola ${cfg.name}, soy ${form.name.trim()}. Quiero pedir: ${form.message.trim()}`), '_blank', 'noopener');
}

// ── Blog: se pide al backend la primera vez que se entra a #/blog ──
const blog = reactive({ state: cfg.blogUrl ? 'idle' : 'soon', posts: [] });
async function loadBlog() {
  if (blog.state !== 'idle') return;
  blog.state = 'loading';
  try {
    const res = await fetch(cfg.blogUrl, { signal: AbortSignal.timeout(8000) });
    if (!res.ok) throw new Error(res.status);
    blog.posts = normalizePosts(await res.json());
    blog.state = 'ok';
  } catch {
    blog.state = 'error';
  }
  await nextTick();
  watchReveals();
}
// "2026-10-10" (solo fecha) se lee como medianoche UTC: se muestra en UTC para no
// correrse al día anterior en Lima. Con hora incluida, se usa la zona de la emisora.
const postDate = (iso) => new Intl.DateTimeFormat('es-PE', {
  dateStyle: 'long', timeZone: /^\d{4}-\d{2}-\d{2}$/.test(iso) ? 'UTC' : cfg.timezone,
}).format(new Date(iso));

// ── Compartir lo que suena ──
// Celular: menú nativo de compartir. Escritorio sin él: se copia al portapapeles;
// si tampoco se puede, se abre WhatsApp con el texto listo.
const shareMsg = ref('');
const listenersText = computed(() => listenersLabel(p.listeners));
// Pocos oyentes no se muestran: un "2 escuchando" resta más de lo que suma.
const showListeners = computed(() => p.listeners > (cfg.minListeners ?? 0));
async function share() {
  const url = document.querySelector('link[rel="canonical"]').href;
  const text = shareText(cfg.name, p.title, p.artist);
  track('compartir', { cancion: p.title });
  const say = (m) => { shareMsg.value = m; setTimeout(() => { shareMsg.value = ''; }, 3000); };
  if (navigator.share) {
    try { await navigator.share({ title: cfg.name, text, url }); } catch {} // cancelar no es error
    return;
  }
  try {
    await navigator.clipboard.writeText(`${text} ${url}`);
    say('Enlace copiado. Pégalo donde quieras compartirlo.');
  } catch {
    window.open(`https://wa.me/?text=${encodeURIComponent(`${text} ${url}`)}`, '_blank', 'noopener');
  }
}

const shared = { cfg, p, player, hosts, DECADES, STRIP, liveDecade, form, sendForm, waLink };

// ── Entradas al hacer scroll: una vez por elemento, nunca se repiten ──
// Sin JS o sin IntersectionObserver todo queda visible (las clases de CSS dependen de html.js).
const io = 'IntersectionObserver' in window && new IntersectionObserver((entries) => {
  for (const e of entries) if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); }
}, { rootMargin: '0px 0px -10% 0px', threshold: 0.1 });
function watchReveals() {
  const els = document.querySelectorAll('[data-reveal]:not(.is-in), .prints-title:not(.is-in)');
  els.forEach((el) => (io ? io.observe(el) : el.classList.add('is-in')));
}

// Barras del ecualizador: alturas y tiempos fijos pero distintos entre sí,
// para que la animación simulada no se vea mecánica.
const makeBars = (n) => Array.from({ length: n }, (_, i) => ({
  '--h': (0.3 + 0.65 * Math.abs(Math.sin(i * 1.7 + 0.4))).toFixed(2),
  '--d': `${(0.42 + (i % 5) * 0.11).toFixed(2)}s`,
  '--delay': `${(-i * 0.137).toFixed(2)}s`,
}));

createApp({
  setup() {
    // ── Rutas ──
    const readRoute = () => {
      const r = location.hash.replace(/^#\/?/, '');
      return NAV.some((n) => n.id === r) ? r : '';
    };
    const route = ref(readRoute());
    const headerTone = computed(() => HEADER_TONE[route.value]);
    const setTitle = () => {
      const n = NAV.find((x) => x.id === route.value);
      document.title = route.value ? `${n.label} · ${cfg.name}` : HOME_TITLE;
    };
    const focusMain = () => document.querySelector('main h1')?.focus();
    const afterRender = () => {
      watchReveals();
      // El clip de archivo es decorativo: quieto si el sistema pide reducir movimiento.
      if (reduceMotion.matches) document.querySelectorAll('video[autoplay]').forEach((v) => v.pause());
    };
    addEventListener('hashchange', async () => {
      if (location.hash === '#main') return;
      route.value = readRoute();
      if (route.value === 'blog') loadBlog();
      volOpen.value = false;
      setTitle();
      scrollTo(0, 0);
      await nextTick();
      afterRender();
      focusMain(); // lectores de pantalla anuncian la nueva página
      trackPage();
    });
    setTitle();
    trackPage();
    // Cuántos le dan play (una vez por visita) es la cifra que más importa a la radio
    let played = false;
    watch(() => p.playing, (on) => { if (on && !played) { played = true; track('escuchar', { cancion: p.title }); } });
    if (route.value === 'blog') loadBlog();
    nextTick(afterRender);

    // ── Programación y reloj de la emisora ──
    const now = ref(nowIn(cfg.timezone));
    setInterval(() => { now.value = nowIn(cfg.timezone); }, 30_000);
    const day = ref(now.value.day);
    const dayShows = computed(() => showsFor(shows, day.value));
    const hasShows = shows.length > 0;
    const tzLabel = cfg.timezone.split('/').pop().replace(/_/g, ' ');
    const clock = computed(() => {
      const m = now.value.min;
      return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
    });

    // ── Ecualizador ──
    const eqClass = computed(() => ({ 'is-on': p.playing, 'is-sim': !p.realViz }));

    // Con visualizador real, cada frame escala las barras según el espectro.
    let raf = 0;
    let deadFrames = 0;
    let lastSum = -1;
    const freq = new Uint8Array(64);
    const resetBars = () => document.querySelectorAll('.eq > span').forEach((s) => { s.style.transform = ''; });
    function draw() {
      player.analyser.getByteFrequencyData(freq);
      // Algunos navegadores (Safari con streams en vivo, bloqueos anti-fingerprinting)
      // entregan el espectro vacío o congelado aunque el audio suene. Si pasa
      // ~2 s seguidos, se cambia a la animación simulada.
      const sum = freq.reduce((a, b) => a + b, 0);
      deadFrames = (sum < 64 || sum === lastSum) ? deadFrames + 1 : 0;
      lastSum = sum;
      if (deadFrames > 120) { p.realViz = false; resetBars(); return; }
      for (const eq of document.querySelectorAll('.eq')) {
        const bars = eq.children;
        for (let i = 0; i < bars.length; i++) {
          // ~44 de 64 bins: por encima de ~15 kHz casi no hay señal
          const v = freq[Math.floor((i * 44) / bars.length)] / 255;
          bars[i].style.transform = `scaleY(${Math.min(1, Math.max(0.06, v * v * 0.92)).toFixed(3)})`;
        }
      }
      raf = requestAnimationFrame(draw);
    }
    watch(() => p.playing, (on) => {
      cancelAnimationFrame(raf);
      deadFrames = 0;
      if (on && p.realViz && player.analyser) raf = requestAnimationFrame(draw);
      else resetBars();
    });

    // ── Volumen en celular ──
    const mobile = matchMedia('(max-width: 767px)');
    const isMobile = ref(mobile.matches);
    mobile.addEventListener('change', (e) => { isMobile.value = e.matches; });
    const volPanel = computed(() => isMobile.value && p.canSetVolume);
    const volOpen = ref(false);
    document.addEventListener('pointerdown', (e) => { if (!e.target.closest('.pb-vol')) volOpen.value = false; });

    return {
      ...shared,
      NAV, DAYS, DAY_LABELS, route, headerTone, focusMain,
      now, day, dayShows, hasShows, tzLabel, clock, onAir,
      volPanel, volOpen,
      share, shareMsg, listenersText, showListeners,
      blog, postDate,
      eqClass, bars24: makeBars(24),
      year: new Date().getFullYear(),
    };
  },
})
  .component('decade-list', { template: '#tpl-decades', setup: () => shared })
  .component('print-wall', { template: '#tpl-prints' })
  .component('voices-panel', { template: '#tpl-voices', setup: () => shared })
  .component('song-request', { template: '#tpl-request', props: { level: { default: 'h2' } }, setup: () => shared })
  .mount('#app');
