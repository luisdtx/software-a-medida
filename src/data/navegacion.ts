// Menús de la web. Para añadir o quitar un enlace del menú, edita estas listas.
// Las plantillas de cada sector se añaden solas al pie cuando el sector se publica.
export const menuPrincipal = [
  { texto: 'Plantillas gratis', href: '/#sectores' },
  { texto: 'Demo', href: '/#demo' },
  { texto: 'Cómo funciona', href: '/#como-funciona' },
  { texto: 'Precios', href: '/#precios' },
  { texto: 'Trabajadores', href: '/trabajadores/' },
];

export const menuSecundario = [
  { texto: 'Preguntas frecuentes', href: '/#faq' },
  { texto: 'Contacto', href: '/contacto/' },
];

export const pie = [
  {
    titulo: 'Te contamos',
    enlaces: [
      { texto: 'Demo del programa', href: '/#demo' },
      { texto: 'Cómo funciona', href: '/#como-funciona' },
      { texto: 'Precios', href: '/#precios' },
      { texto: 'Para trabajadores', href: '/trabajadores/' },
      { texto: 'Preguntas frecuentes', href: '/#faq' },
      { texto: 'Contacto', href: '/contacto/' },
    ],
  },
  {
    titulo: 'Legal',
    enlaces: [
      { texto: 'Aviso legal', href: '/aviso-legal/' },
      { texto: 'Privacidad', href: '/privacidad/' },
      { texto: 'Cookies', href: '/cookies/' },
      { texto: 'Condiciones de contratación', href: '/condiciones-de-contratacion/' },
      { texto: 'Encargo del tratamiento', href: '/encargo-del-tratamiento/' },
    ],
  },
];
