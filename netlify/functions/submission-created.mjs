// Se ejecuta sola cada vez que alguien envía un formulario de la web (Netlify la llama).
// Si en sitio.yaml has elegido Brevo o MailerLite, manda el alta allí con doble confirmación.
// Si el proveedor es "ninguno", no hace nada: el alta ya queda guardada en Netlify.
//
// Claves secretas (se ponen en Netlify, nunca en el código):
//   BREVO_API_KEY       si usas Brevo
//   MAILERLITE_API_KEY  si usas MailerLite
import cfg from '../generado/config.mjs';

const si = (v) => ['sí', 'si', 'on', 'true', 'yes'].includes(String(v ?? '').toLowerCase());

export const handler = async (event) => {
  let envio;
  try { envio = JSON.parse(event.body).payload; } catch { return { statusCode: 200, body: 'sin datos' }; }
  const f = envio?.data ?? {};
  const formulario = envio?.form_name;
  const email = String(f.email ?? '').trim();
  const comercial = si(f.acepto_comunicaciones);

  // Qué se envía al programa de emails:
  //  - "descarga": siempre (hay que entregarle lo que ha pedido); el permiso comercial va aparte.
  //  - "contacto": solo si marcó la casilla de comunicaciones. Si no, solo te llega a ti el aviso de Netlify.
  if (cfg.proveedor === 'ninguno' || !email || !si(f.acepto_privacidad)) return { statusCode: 200, body: 'nada que enviar' };
  if (formulario === 'contacto' && !comercial) return { statusCode: 200, body: 'contacto sin permiso comercial' };
  if (formulario !== 'descarga' && formulario !== 'contacto') return { statusCode: 200, body: 'formulario ignorado' };

  const web = cfg.dominio || process.env.URL || '';
  const sector = String(f.sector ?? '');
  const ficha = {
    origen: formulario,                      // descarga o contacto
    sector,
    recurso: f.recurso ?? '',                // todas, el id de una plantilla o "prueba"
    negocio: f.negocio ?? '',
    nombre: f.nombre ?? '',                  // solo en el formulario de contacto
    fecha: f.fecha || envio.created_at || new Date().toISOString(),
    utm_source: f.utm_source ?? '',
    utm_campaign: f.utm_campaign ?? '',
    utm_content: f.utm_content ?? '',
  };
  // Tras confirmar el email, la persona llega a la página con sus enlaces.
  const trasConfirmar = formulario === 'descarga' && sector ? `${web}/gracias/${sector}/descargas/` : `${web}/`;

  try {
    if (cfg.proveedor === 'brevo') {
      const atributos = {
        ...(ficha.nombre ? { FIRSTNAME: ficha.nombre } : {}), ORIGEN: ficha.origen, SECTOR: ficha.sector, RECURSO: ficha.recurso, NEGOCIO: ficha.negocio,
        FECHA_ALTA: ficha.fecha.slice(0, 10), UTM_SOURCE: ficha.utm_source, UTM_CAMPAIGN: ficha.utm_campaign, UTM_CONTENT: ficha.utm_content,
      };
      // El permiso comercial solo se escribe cuando se da: así no se borra uno dado antes.
      if (comercial) Object.assign(atributos, { COMERCIAL: true, FECHA_CONSENTIMIENTO: ficha.fecha.slice(0, 10) });
      const r = await fetch('https://api.brevo.com/v3/contacts/doubleOptinConfirmation', {
        method: 'POST',
        headers: { 'api-key': process.env.BREVO_API_KEY ?? '', 'content-type': 'application/json', accept: 'application/json' },
        body: JSON.stringify({
          email, attributes: atributos,
          includeListIds: [cfg.brevo_lista], templateId: cfg.brevo_plantilla_confirmacion, redirectionUrl: trasConfirmar,
        }),
      });
      if (!r.ok) console.error('Brevo respondió', r.status, await r.text());
    } else if (cfg.proveedor === 'mailerlite') {
      const campos = {
        ...(ficha.nombre ? { name: ficha.nombre } : {}), company: ficha.negocio, origen: ficha.origen, sector: ficha.sector, recurso: ficha.recurso,
        fecha_alta: ficha.fecha.slice(0, 10), utm_source: ficha.utm_source, utm_campaign: ficha.utm_campaign, utm_content: ficha.utm_content,
      };
      if (comercial) Object.assign(campos, { comercial: 'si', fecha_consentimiento: ficha.fecha.slice(0, 10) });
      const r = await fetch('https://connect.mailerlite.com/api/subscribers', {
        method: 'POST',
        headers: { authorization: `Bearer ${process.env.MAILERLITE_API_KEY ?? ''}`, 'content-type': 'application/json', accept: 'application/json' },
        body: JSON.stringify({ email, fields: campos, groups: cfg.mailerlite_grupo ? [cfg.mailerlite_grupo] : [] }),
      });
      if (!r.ok) console.error('MailerLite respondió', r.status, await r.text());
    }
  } catch (e) {
    console.error('No se pudo enviar el alta al programa de emails:', e);
  }
  // Siempre "bien": el alta ya está guardada en Netlify aunque falle el envío.
  return { statusCode: 200, body: 'ok' };
};
