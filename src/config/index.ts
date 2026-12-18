// Lee la configuración (sitio.yaml) y prepara los datos que usa la web.
// No hace falta tocar este archivo: los datos se cambian en sitio.yaml.
import datos from './sitio.yaml';

type Plan = {
  puesta_en_marcha: number;
  cuota_mensual: number;
  mostrar_con_iva_como_principal: boolean;
};

export const sitio = datos as {
  marca: { nombre: string; nombre_corto: string; titular: string; frase_final: string; lema: string; origen: string; ciudad: string };
  web: { dominio: string };
  contacto: {
    email: string; whatsapp: string; whatsapp_mensaje: string;
    instagram: string; instagram_usuario: string; plazo_respuesta: string;
  };
  precios: { iva: number; empresas: Plan; trabajadores: Plan; cuota_incluye: string[]; ampliaciones: string };
  condiciones: {
    permanencia: boolean; baja: string; dias_borrado_tras_baja: string; boceto_gratis: boolean;
    forma_de_pago: string; proveedor_nube: string;
  };
  titular: {
    nombre: string; nif: string; domicilio: string; registro_mercantil: string;
    email_legal: string; fecha_textos_legales: string;
  };
  prueba: { activa: boolean; dias: number; al_terminar: string };
  email_marketing: {
    proveedor: 'ninguno' | 'brevo' | 'mailerlite';
    brevo_lista: string | number; brevo_plantilla_confirmacion: string | number; mailerlite_grupo: string | number;
  };
  analitica: { proveedor: 'ninguna' | 'umami' | 'plausible'; id: string };
  testimonios: { mostrar: boolean; lista: { texto: string; nombre: string; cargo: string }[] };
  ventaja: {
    titular: string; entradilla: string;
    razones: { icono: string; titulo: string; texto: string }[];
    garantias_titulo: string; garantias_entradilla: string;
  };
};

/** ¿El sector tiene ya su programa de prueba? (automatica.prueba es una ruta de la web, como "/prueba/restauracion/") */
export const tienePrueba = (d: { automatica?: { prueba?: string } }) =>
  !!sitio.prueba.activa && typeof d.automatica?.prueba === 'string' && d.automatica.prueba.trim().startsWith('/');

/** ¿Es un dato pendiente, del tipo "[EMAIL]"? */
export const pendiente = (v: unknown) => typeof v === 'string' && /^\[[^\]]+\]$/.test(v.trim());

/** Dominio: mientras esté pendiente se usa uno provisional para que la web funcione. */
export const DOMINIO = pendiente(sitio.web.dominio)
  ? 'https://www.dominio-pendiente.es'
  : sitio.web.dominio.replace(/\/$/, '');

const fmt = (n: number) =>
  new Intl.NumberFormat('es-ES', {
    style: 'currency',
    currency: 'EUR',
    minimumFractionDigits: Number.isInteger(n) ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(n);

const conIva = (n: number) => Math.round(n * (1 + sitio.precios.iva / 100) * 100) / 100;

export type Importe = { sinIva: number; conIva: number; principal: string; detalle: string; ivaIncluido: boolean };

function importe(n: number, principalConIva: boolean): Importe {
  const c = conIva(n);
  return principalConIva
    ? { sinIva: n, conIva: c, principal: fmt(c), detalle: `${fmt(n)} + IVA`, ivaIncluido: true }
    : { sinIva: n, conIva: c, principal: fmt(n), detalle: `${fmt(c)} con IVA`, ivaIncluido: false };
}

/** Precios listos para mostrar. Ej.: precios.empresas.cuota.principal → "25 €" */
export const precios = {
  empresas: {
    puesta: importe(sitio.precios.empresas.puesta_en_marcha, sitio.precios.empresas.mostrar_con_iva_como_principal),
    cuota: importe(sitio.precios.empresas.cuota_mensual, sitio.precios.empresas.mostrar_con_iva_como_principal),
  },
  trabajadores: {
    puesta: importe(sitio.precios.trabajadores.puesta_en_marcha, sitio.precios.trabajadores.mostrar_con_iva_como_principal),
    cuota: importe(sitio.precios.trabajadores.cuota_mensual, sitio.precios.trabajadores.mostrar_con_iva_como_principal),
  },
};
export const etiquetaIva = (i: Importe) => (i.ivaIncluido ? 'IVA incluido' : '+ IVA');

/** Enlace de WhatsApp con el mensaje ya escrito. */
export function enlaceWhatsApp(mensaje = sitio.contacto.whatsapp_mensaje) {
  const num = pendiente(sitio.contacto.whatsapp) ? '' : sitio.contacto.whatsapp.replace(/\D/g, '');
  return `https://wa.me/${num}?text=${encodeURIComponent(mensaje)}`;
}

export const enlaceInstagram = pendiente(sitio.contacto.instagram) ? '#' : sitio.contacto.instagram;

/** ¿Hay programa de emails conectado? (entonces se pide confirmar el email antes de enviar los enlaces) */
export const conDobleConfirmacion = sitio.email_marketing.proveedor !== 'ninguno';

/** Cambia {puesta}, {cuota} y {dias} de los textos por los valores de la configuración (precio de empresas). */
export const rellenar = (t: string) =>
  t
    .replaceAll('{puesta}', `${precios.empresas.puesta.principal} ${etiquetaIva(precios.empresas.puesta)}`)
    .replaceAll('{cuota}', `${precios.empresas.cuota.principal} ${etiquetaIva(precios.empresas.cuota)}`)
    .replaceAll('{dias}', String(sitio.prueba.dias));
