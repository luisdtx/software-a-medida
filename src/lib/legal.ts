// Datos comunes de los textos legales, sacados de sitio.yaml
import { sitio, pendiente, DOMINIO } from '../config';
const T = sitio.titular;
export const titular = T;
export const dominio = pendiente(sitio.web.dominio) ? sitio.web.dominio : sitio.web.dominio.replace(/^https?:\/\//, '');
export const urlWeb = DOMINIO;
/** Registro mercantil: solo si es una sociedad (si está vacío, no se muestra) */
export const registro = T.registro_mercantil && T.registro_mercantil.trim() !== '' ? T.registro_mercantil : '';
/** Proveedor de email: Brevo envía los emails del servicio (enlace de la prueba, avisos de cobro…). */
export const proveedorEmail = 'Sendinblue SAS (Brevo), con sede en Francia (Unión Europea)';
/** Si las altas de plantillas van a MailerLite en vez de a Brevo, también hay que nombrarlo. */
export const proveedorEmailMarketing =
  sitio.email_marketing.proveedor === 'mailerlite' ? 'UAB MailerLite, con sede en Lituania (Unión Europea)' : '';
/** Cobros por domiciliación bancaria */
export const proveedorCobros = 'Stripe Payments Europe, Limited, con sede en Irlanda (Unión Europea)';
/** Lectura con IA de fotos de albaranes y tickets */
export const proveedorIA = 'Anthropic, PBC (Estados Unidos)';
export const proveedorAnalitica = {
  ninguna: '',
  umami: 'Umami, una herramienta de estadísticas que no usa cookies ni guarda tu dirección IP completa',
  plausible: 'Plausible Analytics (Plausible Insights OÜ, Estonia, Unión Europea), una herramienta de estadísticas que no usa cookies',
}[sitio.analitica.proveedor];
