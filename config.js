// ─────────────────────────────────────────────────────────────────────
//  Configuración de CLASSIC. Es el único archivo que hay que editar para
//  cambiar el stream, los textos de marca, las redes o el contacto.
//  (Sitio estático = sin variables de entorno; este archivo cumple ese rol.)
//  Ojo: el título y las etiquetas Open Graph están escritos en index.html
//  porque WhatsApp/Google no ejecutan JS. Si cambias el nombre, cámbialos allá.
// ─────────────────────────────────────────────────────────────────────
const CLASSIC_CONFIG = {
  name: 'CLASSIC',
  slogan: 'Los clásicos de siempre.',

  // Mount de Icecast2 y su endpoint de estado. Ambos deben ser HTTPS (ver README).
  streamUrl: 'https://sonic.sistemahost.es:7118/live2',
  statusUrl: 'https://sonic.sistemahost.es:7118/status-json.xsl',

  // false = siempre animación simulada (úsalo si Icecast deja de enviar CORS).
  visualizer: true,

  // Blog: URL del backend que devuelve los artículos en JSON (ver README, "Blog").
  // null = la página /blog muestra "Pronto".
  blogUrl: null,

  // Estadísticas: ID de Google Analytics 4 ("G-XXXXXXXXXX") o de Tag Manager ("GTM-XXXXXXX").
  // null = sin estadísticas. Con Tag Manager hay que configurar GA4 adentro (ver README).
  gaId: 'G-L5WGG8T4B3',

  // El contador de oyentes aparece solo cuando hay MÁS de este número escuchando.
  minListeners: 10,

  // Zona horaria de la emisora: define qué programa está "Al aire".
  timezone: 'America/Lima',

  // Logos web (derivados de assets/logos/, que guarda los originales).
  logos: {
    header: 'assets/img/logo-header.webp', // horizontal texto blanco, sin lema
    icon: 'assets/img/icon.webp',          // círculo rojo con C blanca
  },

  // Carátula para la pantalla de bloqueo cuando la canción no tiene portada.
  artwork: [
    { src: 'assets/img/app-512.png', sizes: '512x512', type: 'image/png' },
  ],

  contact: {
    // number: solo dígitos, con código de país. label: como se muestra en pantalla.
    // El primero recibe los pedidos de canciones del formulario.
    whatsapp: [
      { number: '51972797936', label: '+51 972 797 936' },
      { number: '51954799710', label: '+51 954 799 710' },
    ],
    email: 'contacto@classicforever.com', // PENDIENTE confirmar
    city: 'Perú',                     // PENDIENTE
  },

  // type: facebook | instagram | youtube | tiktok | x  (cualquier otro → ícono de enlace)
  socials: [
    { type: 'facebook', label: 'Facebook', url: 'https://facebook.com/' },   // PENDIENTE
    { type: 'instagram', label: 'Instagram', url: 'https://instagram.com/' }, // PENDIENTE
  ],
};
