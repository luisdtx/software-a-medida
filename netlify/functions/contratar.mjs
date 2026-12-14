// POST /api/contratar · Formulario de /contratar/ → sesión de Stripe Checkout (adeudo SEPA).
// Datos: plan ("empresa" o "trabajador"), negocio, nif, email, telefono (opcional), sector,
//        soy_empresa y acepto_condiciones (obligatorias). Campo trampa "web": si viene relleno, es un robot.
// Con el formulario normal responde con una redirección (303) a Stripe; con JSON, { url }.
import { json, PLANES, stripe, validarNif, dentroDelLimite, crearSesionContratacion } from '../lib/cobros.mjs';

const marcado = (v) => ['sí', 'si', 'on', 'true', '1', true].includes(typeof v === 'string' ? v.toLowerCase() : v);
const limpiar = (v, max) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, max);

export default async (req, context) => {
  if (req.method !== 'POST') return json({ error: 'metodo' }, 405);
  const esJson = (req.headers.get('content-type') ?? '').includes('application/json');
  let b = {};
  try { b = esJson ? await req.json() : Object.fromEntries(await req.formData()); } catch { b = {}; }

  const plan = PLANES[b.plan] ? b.plan : '';
  const volver = (error, status = 400) => esJson
    ? json({ error }, status)
    : new Response(null, { status: 303, headers: { location: `/contratar/?plan=${encodeURIComponent(plan || 'empresa')}&error=${error}#formulario`, 'cache-control': 'no-store' } });

  if (b.web) return volver('datos');                                   // robot
  const d = {
    plan,
    negocio: limpiar(b.negocio, 120),
    nif: validarNif(b.nif),
    email: limpiar(b.email, 200).toLowerCase(),
    telefono: limpiar(b.telefono, 30),
    sector: limpiar(b.sector, 60).toLowerCase(),
  };
  if (!d.plan) return volver('plan');
  if (d.negocio.length < 2) return volver('negocio');
  if (!d.nif) return volver('nif');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(d.email)) return volver('email');
  if (d.telefono && !/^\+?[\d ]{9,20}$/.test(d.telefono)) return volver('telefono');
  if (d.sector && !/^[a-z0-9-]+$/.test(d.sector)) d.sector = '';
  if (!marcado(b.soy_empresa)) return volver('empresa');
  if (!marcado(b.acepto_condiciones)) return volver('condiciones');
  if (!stripe()) { console.error('Contratar: falta STRIPE_SECRET_KEY en Netlify'); return volver('sin_configurar', 503); }
  if (!(await dentroDelLimite(context?.ip, 'contratar', 20))) return volver('demasiados', 429);

  try {
    const sesion = await crearSesionContratacion(d);
    return esJson ? json({ url: sesion.url }) : new Response(null, { status: 303, headers: { location: sesion.url, 'cache-control': 'no-store' } });
  } catch (e) {
    console.error('Contratar: Stripe no ha creado la sesión', e);
    return volver('stripe', 502);
  }
};
export const config = { path: '/api/contratar' };
