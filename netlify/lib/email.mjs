// Envío de los emails del servicio con Brevo (email transaccional): avisos de cobros a Luis y a los clientes.
//
// Clave secreta en Netlify (nunca en el código): BREVO_API_KEY.
// Remitente: contacto.email de sitio.yaml, que tiene que estar verificado en Brevo.
// Sin clave o sin remitente el email NO se envía: se apunta en el registro de la función
// (así se puede probar todo en local sin mandar emails de verdad).
import cfg from '../generado/config.mjs';

export const marca = () => cfg.remitente_nombre || 'Software a Medida';
/** Email de Luis, donde llegan los avisos de cobros (contacto.email de sitio.yaml). */
export const emailAvisos = () => cfg.aviso_email || '';

/** Escapa un texto para meterlo en el HTML de un email (los datos los escribe el cliente). */
export const esc = (s) =>
  String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

/** Botón naranja de la marca para los emails. */
export const botonEmail = (url, texto) =>
  `<p><a href="${esc(url)}" style="display:inline-block;background:#F2540D;color:#17140F;font-weight:bold;text-decoration:none;padding:12px 20px;border-radius:10px">${esc(texto)}</a></p>`;

const plantilla = (cuerpo) => `<!doctype html><html lang="es"><body style="font-family:Arial,sans-serif;font-size:16px;line-height:1.5;color:#17140F">
${cuerpo}
<p>${esc(marca())}</p></body></html>`;

/**
 * Envía un email. `html` es solo el cuerpo: la plantilla pone la firma.
 * Devuelve {} si se ha enviado, { simulado: true } si falta configurar Brevo, o { error }.
 */
export async function enviarEmail({ para, asunto, html }) {
  if (!para) {
    console.error(`Email sin destinatario (¿falta contacto.email en sitio.yaml?): "${asunto}"`);
    return { error: 'sin_destinatario' };
  }
  const htmlContent = plantilla(html);
  if (!process.env.BREVO_API_KEY || !cfg.remitente_email) {
    console.log(`[email no enviado: falta BREVO_API_KEY o contacto.email] Para: ${para} · ${asunto}`);
    globalThis.__emailsSimulados?.push({ para, asunto, html: htmlContent });
    return { simulado: true };
  }
  try {
    const resp = await fetch('https://api.brevo.com/v3/smtp/email', {
      method: 'POST',
      headers: { 'api-key': process.env.BREVO_API_KEY, 'content-type': 'application/json', accept: 'application/json' },
      body: JSON.stringify({
        sender: { name: marca(), email: cfg.remitente_email },
        replyTo: { email: cfg.aviso_email || cfg.remitente_email },
        to: [{ email: para }],
        subject: asunto,
        htmlContent,
      }),
    });
    if (!resp.ok) {
      console.error('Brevo respondió', resp.status, await resp.text());
      return { error: 'envio' };
    }
  } catch (e) {
    console.error('No se pudo enviar el email:', e);
    return { error: 'envio' };
  }
  return {};
}
