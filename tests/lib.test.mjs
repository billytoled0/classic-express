// Ejecutar: node tests/lib.test.mjs
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const { cleanTitle, pickSource, splitTitle, searchTerm, yearOf, decadeOf, listenersLabel, shareText, safeUrl, normalizePosts, nowIn, showsFor, onAir } = createRequire(import.meta.url)('../js/lib.js');

// Metadata
assert.equal(cleanTitle('﻿ Men At Work - Overkill (1983) '), 'Men At Work - Overkill (1983)');
assert.equal(cleanTitle(undefined), '');
assert.deepEqual(splitTitle('Men At Work - Overkill (1983)'), { artist: 'Men At Work', title: 'Overkill (1983)' });
assert.deepEqual(splitTitle('Solo título'), { artist: '', title: 'Solo título' });

const status = { icestats: { source: [
  { listenurl: 'http://h:8238/live', title: 'A - otro mount' },
  { listenurl: 'http://h:8238/live2', title: 'B - el nuestro' },
] } };
assert.equal(pickSource(status, '/live2').title, 'B - el nuestro');
assert.equal(pickSource(status, '/live'), status.icestats.source[0]);
assert.equal(pickSource(status, '/otro'), null); // nunca muestra la canción de otro mount
assert.equal(pickSource({ icestats: { source: { title: 'único' } } }, '/x').title, 'único');
assert.equal(pickSource({}, '/x'), null);

// Año y década de la canción en vivo
assert.equal(yearOf('Men At Work - Overkill (1983)'), 1983);
assert.equal(yearOf('Paul MC Cartney - Mull Of Kintyre - 1977'), 1977);
assert.equal(yearOf('The Beatles - She Loves You (Remastered 2009)'), 2009);
assert.equal(yearOf('Donna Summer - Hot Stuff'), null);
assert.equal(yearOf('Blondie - 1000 ways'), null);
assert.equal(decadeOf(1983), '80');
assert.equal(decadeOf(1960), '60');
assert.equal(decadeOf(2009), null);
assert.equal(decadeOf(1958), null);
assert.equal(decadeOf(null), null);

// Blog: lo que llega del backend
assert.equal(safeUrl('https://classicforever.com/blog/x'), 'https://classicforever.com/blog/x');
assert.equal(safeUrl('/blog/x'), '/blog/x');
assert.equal(safeUrl('javascript:alert(1)'), null);
assert.equal(safeUrl(' JavaScript:alert(1)'), null);
assert.equal(safeUrl('data:text/html,hi'), null);
assert.equal(safeUrl(42), null);
const posts = normalizePosts({ posts: [
  { titulo: 'Viejo', url: '/blog/viejo', fecha: '2026-01-02' },
  { titulo: 'Nuevo', url: '/blog/nuevo', fecha: '2026-10-01', imagen: 'javascript:x', resumen: '  hola ' },
  { titulo: '', url: '/blog/sin-titulo' },
  { titulo: 'Sin enlace válido', url: 'javascript:alert(1)' },
  null,
] });
assert.deepEqual(posts.map((p) => p.titulo), ['Nuevo', 'Viejo']);
assert.equal(posts[0].imagen, null);
assert.equal(posts[0].resumen, 'hola');
assert.deepEqual(normalizePosts([{ titulo: 'A', url: 'https://x.com/a', fecha: 'no es fecha' }])[0].fecha, null);
assert.deepEqual(normalizePosts(null), []);
assert.deepEqual(normalizePosts({ otra: 1 }), []);

// Programación — 2026-10-14 15:30 UTC es miércoles 10:30 en Lima (UTC-5)
const now = nowIn('America/Lima', new Date('2026-10-14T15:30:00Z'));
assert.deepEqual(now, { day: 'mie', min: 630 });
assert.deepEqual(nowIn('America/Lima', new Date('2026-10-12T05:00:00Z')), { day: 'lun', min: 0 });

const shows = [
  { nombre: 'B', dias: ['mie'], inicio: '10:00', fin: '12:00' },
  { nombre: 'A', dias: ['mie', 'jue'], inicio: '06:00', fin: '10:00' },
  { nombre: 'C', dias: ['mie'], inicio: '22:00', fin: '24:00' },
];
assert.deepEqual(showsFor(shows, 'mie').map((s) => s.nombre), ['A', 'B', 'C']);
assert.equal(onAir(shows[0], now), true);
assert.equal(onAir(shows[1], now), false);
assert.equal(onAir(shows[0], { day: 'mie', min: 720 }), false); // fin exclusivo
assert.equal(onAir(shows[2], { day: 'mie', min: 1439 }), true);

// Búsqueda de carátula
assert.equal(searchTerm('Bad Company Shooting Star (2009 Remaster)'), 'Bad Company Shooting Star');
assert.equal(searchTerm('Annie Lennox A Whiter Shade Of Pale- 1995'), 'Annie Lennox A Whiter Shade Of Pale');
assert.equal(searchTerm('Queen Love Of My Life [Live]'), 'Queen Love Of My Life');

// Oyentes y compartir
assert.equal(listenersLabel(null), '');
assert.equal(listenersLabel(0), '');
assert.equal(listenersLabel(1), '1 persona escuchando');
assert.equal(listenersLabel(7), '7 personas escuchando');
assert.equal(shareText('CLASSIC', 'Overkill', 'Men At Work'), 'Estoy escuchando "Overkill" de Men At Work en CLASSIC.');
assert.equal(shareText('CLASSIC', 'CLASSIC', 'Los clásicos de siempre.'), 'Escucha CLASSIC, rock clásico en vivo las 24 horas.');

console.log('ok');
