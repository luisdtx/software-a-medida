// POST /api/stripe-webhook · Avisos de Stripe (los "eventos" del webhook).
// Se comprueba la firma con STRIPE_WEBHOOK_SECRET: si no cuadra, el aviso no es de Stripe y se rechaza.
// Eventos que hay que activar en Stripe: checkout.session.completed, payment_intent.succeeded,
// payment_intent.payment_failed. Si algo falla se responde con error y Stripe lo reintenta solo.
import { json, stripe, procesarEvento } from '../lib/cobros.mjs';

export default async (req) => {
  if (req.method !== 'POST') return json({ error: 'metodo' }, 405);
  const s = stripe(), secreto = process.env.STRIPE_WEBHOOK_SECRET;
  if (!s || !secreto) {
    console.error('Webhook de Stripe: falta STRIPE_SECRET_KEY o STRIPE_WEBHOOK_SECRET en Netlify');
    return json({ error: 'sin_configurar' }, 503);
  }
  const cuerpo = await req.text();
  let evento;
  try {
    evento = await s.webhooks.constructEventAsync(cuerpo, req.headers.get('stripe-signature') ?? '', secreto);
  } catch {
    return json({ error: 'firma' }, 400);
  }
  try {
    const resultado = await procesarEvento(evento);
    return json({ recibido: true, resultado });
  } catch (e) {
    console.error(`Webhook de Stripe: error con ${evento.type} (${evento.id})`, e);
    return json({ error: 'proceso' }, 500);
  }
};
export const config = { path: '/api/stripe-webhook' };
