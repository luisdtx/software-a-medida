// Se ejecuta sola cada día a las 9:00 de Madrid (ver netlify/lib/cobros.mjs, ejecutarDiario):
//  · día 1: cuota del mes a cada cliente activo;
//  · cualquier día: reintentos de los cobros devueltos hace 7 días;
//  · día 3: email a Luis con los cobros para hacer las facturas.
// Netlify usa la hora UTC: se lanza a las 7:00 y a las 8:00 UTC y solo trabaja la que cae a las 9:00 en Madrid
// (en verano o en invierno).
import { ejecutarDiario } from '../lib/cobros.mjs';

export default async () => {
  const r = await ejecutarDiario();
  console.log('Cobros diarios:', JSON.stringify(r));
};
export const config = { schedule: '0 7,8 * * *' };
