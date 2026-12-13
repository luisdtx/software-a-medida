// Datos comunes de los textos legales, sacados de sitio.yaml
import { sitio, pendiente, DOMINIO } from '../config';
const T = sitio.titular;
export const titular = T;
export const dominio = pendiente(sitio.web.dominio) ? sitio.web.dominio : sitio.web.dominio.replace(/^https?:\/\//, '');
export const urlWeb = DOMINIO;
/** Registro mercantil: solo si es una sociedad (si está vacío, no se muestra) */
export const registro = T.registro_mercantil && T.registro_mercantil.trim() !== '' ? T.registro_mercantil : '';
export const proveedorEmail = {
  ninguno: '[PROVEEDOR DE EMAIL: BREVO O MAILERLITE, CUANDO SE ELIJA]',
  brevo: 'Sendinblue SAS (Brevo), con sede en Francia (Unión Europea)',
  mailerlite: 'UAB MailerLite, con sede en Lituania (Unión Europea)',
}[sitio.email_marketing.proveedor];
export const proveedorAnalitica = {
  ninguna: '',
  umami: 'Umami, una herramienta de estadísticas que no usa cookies ni guarda tu dirección IP completa',
  plausible: 'Plausible Analytics (Plausible Insights OÜ, Estonia, Unión Europea), una herramienta de estadísticas que no usa cookies',
}[sitio.analitica.proveedor];
