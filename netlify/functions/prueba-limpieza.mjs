// Se ejecuta sola cada día: borra las pruebas terminadas hace más de RETENCION_DIAS
// (sus datos y sus enlaces) y los contadores de límites de días anteriores.
// El plazo debe coincidir con el que diga la política de privacidad.
import { listarPruebas, leer, borrarPrueba, RETENCION_DIAS, limpiarLimites } from '../lib/prueba.mjs';

export default async () => {
  const limite = Date.now() - RETENCION_DIAS * 864e5;
  const { blobs } = await listarPruebas();
  let borradas = 0;
  for (const { key } of blobs) {
    const r = await leer(key);
    if (r && Date.parse(r.fin) < limite) { await borrarPrueba(key, r); borradas++; }
  }
  await limpiarLimites();
  console.log(`Limpieza de pruebas: ${borradas} borradas`);
};
export const config = { schedule: '@daily' };
