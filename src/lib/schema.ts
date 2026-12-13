// Datos estructurados (schema.org) que leen Google y otros buscadores.
import { sitio, precios, pendiente, DOMINIO } from '../config';

const url = (ruta = '/') => new URL(ruta, DOMINIO).href;
const ID_ORG = url('/#organizacion');

export function organizacion() {
  const sameAs = [sitio.contacto.instagram].filter((v) => !pendiente(v));
  return {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    '@id': ID_ORG,
    name: sitio.marca.nombre,
    url: url('/'),
    logo: url('/icon-512.png'),
    slogan: sitio.marca.lema,
    description: 'Programas de gestión 100 % personalizados para empresas y trabajadores. Servicio online para toda España desde Aragón.',
    ...(pendiente(sitio.contacto.email) ? {} : { email: sitio.contacto.email }),
    address: { '@type': 'PostalAddress', addressRegion: sitio.marca.origen, addressCountry: 'ES' },
    areaServed: { '@type': 'Country', name: 'España' },
    ...(sameAs.length ? { sameAs } : {}),
  };
}

export function webSite() {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: sitio.marca.nombre,
    url: url('/'),
    inLanguage: 'es-ES',
    publisher: { '@id': ID_ORG },
  };
}

const oferta = (nombre: string, plan: typeof precios.empresas, ivaIncluido: boolean) => {
  const p = (i: typeof plan.puesta) => (ivaIncluido ? i.conIva : i.sinIva);
  return {
    '@type': 'Offer',
    name: nombre,
    price: p(plan.puesta),
    priceCurrency: 'EUR',
    priceSpecification: [
      { '@type': 'UnitPriceSpecification', name: 'Puesta en marcha (pago único)', price: p(plan.puesta), priceCurrency: 'EUR', valueAddedTaxIncluded: ivaIncluido },
      {
        '@type': 'UnitPriceSpecification', name: 'Cuota mensual', price: p(plan.cuota), priceCurrency: 'EUR', valueAddedTaxIncluded: ivaIncluido,
        referenceQuantity: { '@type': 'QuantitativeValue', value: 1, unitCode: 'MON' },
      },
    ],
  };
};

export function servicio() {
  return {
    '@context': 'https://schema.org',
    '@type': 'Service',
    name: 'Software a medida para pymes y trabajadores',
    serviceType: 'Programa de gestión personalizado',
    description: 'Diseñamos programas de gestión y análisis 100 % personalizados, accesibles desde el navegador y el móvil: control de costes, ventas, stock, personal, flota, producción e indicadores.',
    provider: { '@id': ID_ORG },
    areaServed: { '@type': 'Country', name: 'España' },
    offers: [
      oferta('Programa a medida para empresas', precios.empresas, sitio.precios.empresas.mostrar_con_iva_como_principal),
      oferta('Programa a medida para el puesto de un trabajador', precios.trabajadores, sitio.precios.trabajadores.mostrar_con_iva_como_principal),
    ],
  };
}

export function migas(items: { nombre: string; ruta: string }[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [{ nombre: 'Inicio', ruta: '/' }, ...items].map((it, i) => ({
      '@type': 'ListItem', position: i + 1, name: it.nombre, item: url(it.ruta),
    })),
  };
}

export function faqPage(lista: { pregunta: string; respuesta: string }[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: lista.map((p) => ({
      '@type': 'Question', name: p.pregunta,
      acceptedAnswer: { '@type': 'Answer', text: p.respuesta },
    })),
  };
}
