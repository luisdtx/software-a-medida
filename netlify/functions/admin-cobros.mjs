// /api/admin/cobros · Datos del panel /admin/cobros/. Protegido con ADMIN_CLAVE (cabecera x-admin-clave).
//   GET                                   → clientes con su estado y sus cobros
//   POST { accion: "baja", cliente }      → baja: deja de cobrarse desde el mes siguiente
//   POST { accion: "reactivar", cliente } → vuelve a activar a un cliente de baja o impagado
//   POST { accion: "probar-cobro-mensual" } → SOLO con claves de prueba: cobra ya la cuota de este mes
import { json, rechazoAdmin, estadoAdmin, darDeBaja, reactivar, modoPrueba, stripe, listarClientes, cobrarCuota, fechaMadrid } from '../lib/cobros.mjs';

export default async (req, context) => {
  const rechazo = await rechazoAdmin(req, context?.ip);
  if (rechazo) return rechazo;
  if (req.method === 'GET') return json(await estadoAdmin());
  if (req.method !== 'POST') return json({ error: 'metodo' }, 405);
  let b; try { b = await req.json(); } catch { return json({ error: 'datos' }, 400); }
  const cliente = String(b.cliente ?? '');
  switch (b.accion) {
    case 'baja': return (await darDeBaja(cliente)) ? json({ ok: true }) : json({ error: 'no_cambia' }, 409);
    case 'reactivar': return (await reactivar(cliente)) ? json({ ok: true }) : json({ error: 'no_cambia' }, 409);
    case 'probar-cobro-mensual': {
      if (!modoPrueba() || !stripe()) return json({ error: 'solo_prueba' }, 403);
      const mes = fechaMadrid().ym;
      let cobrados = 0;
      for (const c of await listarClientes()) if (c.estado === 'activo' && (await cobrarCuota(c, mes))) cobrados++;
      return json({ ok: true, cobrados });
    }
    default: return json({ error: 'accion' }, 400);
  }
};
export const config = { path: '/api/admin/cobros' };
