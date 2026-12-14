// Funciones puras (sin DOM ni Vue) para poder testearlas con Node: tests/lib.test.mjs
// Script clásico: sus constantes quedan globales para player.js y app.js.

// ── Metadata Icecast ───────────────────────────────────────────────

// Icecast a veces manda el título con BOM (\uFEFF) y espacios sobrantes.
const cleanTitle = (t) => (t ?? '').replace(/\uFEFF/g, '').trim();

// status-json.xsl devuelve `source` como objeto (1 mount) o array (varios).
// Se elige el mount por el final de `listenurl`, porque Icecast reporta su URL
// interna (http://host:8238/live2), no la pública (https://host:7118/live2).
function pickSource(status, mountPath) {
  const src = status?.icestats?.source;
  if (!Array.isArray(src)) return src ?? null;
  return src.find((s) => s.listenurl?.endsWith(mountPath)) ?? null;
}

// "Artista - Título" → { artist, title }. Si no hay " - ", todo es título.
function splitTitle(raw) {
  const i = raw.indexOf(' - ');
  if (i === -1) return { artist: '', title: raw };
  return { artist: raw.slice(0, i).trim(), title: raw.slice(i + 3).trim() };
}

// Texto de búsqueda de carátula sin agregados de la radio que confunden al buscador:
// "(2009 Remaster)", "- 1995", "[Live]".
const searchTerm = (t) => t.replace(/\([^)]*\)|\[[^\]]*\]/g, ' ').replace(/-\s*(19|20)\d\d\b/g, ' ').replace(/\s+/g, ' ').trim();

// Año de la canción si viene en el título ("Overkill (1983)", "Mull Of Kintyre - 1977").
function yearOf(raw) {
  const m = (raw ?? '').match(/\b(19[5-9]\d|20[0-2]\d)\b/);
  return m ? Number(m[1]) : null;
}

// Década que CLASSIC programa (60–90) o null si cae fuera.
function decadeOf(year) {
  return year >= 1960 && year < 2000 ? String(Math.floor(year / 10) % 10 * 10) : null;
}

// Oyentes en vivo para la barra: "1 persona escuchando", "12 personas escuchando".
// Se muestra siempre que haya alguien; con 0 o sin dato no se muestra nada.
function listenersLabel(n) {
  if (!Number.isFinite(n) || n < 1) return '';
  return n === 1 ? '1 persona escuchando' : `${n} personas escuchando`;
}

// Texto para compartir lo que suena (sin metadata, se invita a la emisora).
function shareText(name, title, artist) {
  if (!title || title === name) return `Escucha ${name}, rock clásico en vivo las 24 horas.`;
  return `Estoy escuchando "${title}"${artist ? ` de ${artist}` : ''} en ${name}.`;
}

// ── Blog ───────────────────────────────────────────────────────────

// Solo enlaces http(s), relativos al protocolo o rutas del sitio: el backend es
// externo, así que un "javascript:" o "data:" nunca llega a un href o src.
const safeUrl = (u) => (typeof u === 'string' && /^(https?:\/\/|\/)/i.test(u.trim()) ? u.trim() : null);

// La respuesta del backend puede ser una lista o { posts: [...] }. Se descartan
// los artículos sin título o sin enlace válido, y se ordenan del más nuevo al más viejo.
function normalizePosts(data) {
  const list = Array.isArray(data) ? data : Array.isArray(data?.posts) ? data.posts : [];
  return list
    .map((p) => ({
      titulo: typeof p?.titulo === 'string' ? p.titulo.trim() : '',
      resumen: typeof p?.resumen === 'string' ? p.resumen.trim() : '',
      fecha: p?.fecha && !Number.isNaN(Date.parse(p.fecha)) ? p.fecha : null,
      imagen: safeUrl(p?.imagen),
      url: safeUrl(p?.url),
    }))
    .filter((p) => p.titulo && p.url)
    .sort((a, b) => (Date.parse(b.fecha) || 0) - (Date.parse(a.fecha) || 0));
}

// ── Programación ───────────────────────────────────────────────────

const DAYS = ['lun', 'mar', 'mie', 'jue', 'vie', 'sab', 'dom'];
const DAY_LABELS = {
  lun: 'Lunes', mar: 'Martes', mie: 'Miércoles', jue: 'Jueves',
  vie: 'Viernes', sab: 'Sábado', dom: 'Domingo',
};

function toMin(hhmm) {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
}

// Día y minuto actuales en la zona horaria de la emisora, no la del oyente.
function nowIn(timeZone, date = new Date()) {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone, weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
  }).formatToParts(date);
  const p = Object.fromEntries(parts.map((x) => [x.type, x.value]));
  const wd = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].indexOf(p.weekday);
  return { day: DAYS[wd], min: Number(p.hour) * 60 + Number(p.minute) };
}

const showsFor = (shows, day) =>
  shows.filter((s) => s.dias.includes(day)).sort((a, b) => toMin(a.inicio) - toMin(b.inicio));

// ponytail: no hay programas que crucen la medianoche; se cargan como dos
// entradas (p. ej. 22:00–24:00 y 00:00–02:00). "24:00" es válido como fin.
const onAir = (show, now) =>
  show.dias.includes(now.day) && toMin(show.inicio) <= now.min && now.min < toMin(show.fin);

if (typeof module === 'object') module.exports = { cleanTitle, pickSource, splitTitle, searchTerm, yearOf, decadeOf, listenersLabel, shareText, safeUrl, normalizePosts, DAYS, DAY_LABELS, toMin, nowIn, showsFor, onAir };
