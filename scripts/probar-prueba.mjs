// Prueba de las funciones de la prueba gratis SIN claves y SIN internet: todo simulado en este ordenador.
//   npm run probar:prueba
// · Netlify Blobs: el servidor local oficial (@netlify/blobs/server) en una carpeta temporal.
// · Anthropic (lectura de fotos): se captura la llamada y se responde con un resultado de ejemplo.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { BlobsServer } from '@netlify/blobs/server';

execFileSync(process.execPath, [new URL('config-funciones.mjs', import.meta.url).pathname], { stdio: 'ignore' });

// Netlify Blobs local. En Netlify, «guardar solo si nadie lo ha cambiado» (onlyIfMatch) es atómico;
// el servidor local comprueba y escribe en dos pasos, así que dos escrituras a la vez podrían pasar
// las dos. Para que se comporte como el de verdad, sus escrituras se ponen en fila.
const putOriginal = BlobsServer.prototype.put;
let filaEscrituras = Promise.resolve();
BlobsServer.prototype.put = function (req) {
  const r = filaEscrituras.then(() => putOriginal.call(this, req));
  filaEscrituras = r.catch(() => {});
  return r;
};
const carpeta = fs.mkdtempSync(path.join(os.tmpdir(), 'prueba-'));
const blobs = new BlobsServer({ directory: carpeta, token: 'token-local' });
const { port } = await blobs.start();
const urlBlobs = `http://127.0.0.1:${port}`;
process.env.NETLIFY_BLOBS_CONTEXT = Buffer.from(JSON.stringify({ siteID: 'sitio-local', token: 'token-local', edgeURL: urlBlobs, uncachedEdgeURL: urlBlobs })).toString('base64');

// Anthropic simulado
const llamadasIA = [];
let respuestaIA = null;
const fetchReal = globalThis.fetch;
globalThis.fetch = async (url, op = {}) => {
  if (String(url).startsWith('https://api.anthropic.com/')) {
    assert.equal(op.headers['x-api-key'], 'sk-ant-simulacion');
    const b = JSON.parse(op.body);
    llamadasIA.push(b);
    return new Response(JSON.stringify({ content: [{ type: 'tool_use', name: b.tools[0].name, input: respuestaIA }] }), { status: 200 });
  }
  return fetchReal(url, op);
};

const lib = await import('../netlify/lib/prueba.mjs');
const leer = (await import('../netlify/functions/prueba-leer.mjs')).default;

let pasadas = 0;
async function comprobar(nombre, f) {
  try { await f(); pasadas++; console.log(`  ✓ ${nombre}`); }
  catch (e) { console.error(`  ✗ ${nombre}\n`, e); process.exitCode = 1; }
}
async function nuevaPrueba(sector, email = `${sector}-${Math.random().toString(36).slice(2)}@ejemplo.es`) {
  const clave = lib.claveDe(email, sector), r = lib.nuevoRegistro(email, sector, 'Empresa de prueba');
  const token = await lib.nuevoToken(clave, r);
  await lib.escribir(clave, r);
  return { clave, r, token };
}
const peticion = (ruta, { metodo = 'GET', token, cuerpo, cabeceras = {} } = {}) => new Request(`http://localhost${ruta}`, {
  method: metodo, headers: { 'content-type': 'application/json', ...(token ? { authorization: `Bearer ${token}` } : {}), ...cabeceras },
  body: cuerpo === undefined ? undefined : typeof cuerpo === 'string' ? cuerpo : JSON.stringify(cuerpo),
});
let ipN = 0;
const ctx = () => ({ ip: `10.0.0.${++ipN}` });

console.log('Lectura de albaranes con foto (construcción)');
const obras = [{ id: 'o1', codigo: 'O-26-021', nombre: 'Reforma de vivienda en c/ Delicias 32', direccion: 'C/ Delicias 32, Zaragoza', cliente: 'Comunidad Delicias', capitulos: [{ id: 'c1', nombre: 'Albañilería' }, { id: 'c2', nombre: 'Fontanería y saneamiento' }] }];
const reformas = await nuevaPrueba('reformas');
const restauracion = await nuevaPrueba('restauracion');

await comprobar('sin clave de Anthropic responde 503 (el programa pide apuntarlo a mano)', async () => {
  delete process.env.ANTHROPIC_API_KEY;
  const r = await leer(peticion('/api/prueba/leer', { metodo: 'POST', token: reformas.token, cuerpo: { tipo: 'albaran-obra', imagen: 'QUJD' } }), ctx());
  assert.equal(r.status, 503);
});
process.env.ANTHROPIC_API_KEY = 'sk-ant-simulacion';

await comprobar('lee un albarán de obra y manda a la IA las obras, sus capítulos y los proveedores', async () => {
  respuestaIA = { proveedor: 'Materiales Ebro, S.L.', numero: 'AE-1', fecha: '2026-12-18', obra_id: 'o1', lineas: [{ descripcion: 'CEMENTO', importe: 208, iva: 21, capitulo_id: 'c1' }] };
  const r = await leer(peticion('/api/prueba/leer', { metodo: 'POST', token: reformas.token, cuerpo: { tipo: 'albaran-obra', imagen: 'QUJD', contexto: { obras, proveedores: ['Materiales Ebro'] } } }), ctx());
  assert.equal(r.status, 200);
  const b = await r.json();
  assert.equal(b.resultado.obra_id, 'o1');
  const ll = llamadasIA.at(-1);
  assert.equal(ll.model, 'claude-haiku-5-5');
  assert.equal(ll.tools[0].name, 'apuntar_albaran_obra');
  assert.deepEqual(ll.tool_choice, { type: 'tool', name: 'apuntar_albaran_obra' });
  assert.equal(ll.messages[0].content[0].type, 'image');
  const texto = ll.messages[0].content[1].text;
  assert.match(texto, /Reforma de vivienda en c\/ Delicias 32/);
  assert.match(texto, /"id":"c2","nombre":"Fontanería y saneamiento"/);
  assert.match(texto, /inversión del sujeto pasivo/);
  assert.match(texto, /Materiales Ebro/);
});
await comprobar('el contexto que llega del navegador se recorta (no se puede mandar cualquier cosa)', async () => {
  const muchas = Array.from({ length: 80 }, (_, i) => ({ id: `o${i}`, nombre: 'x'.repeat(500), capitulos: Array.from({ length: 50 }, (__, j) => ({ id: `c${j}`, nombre: 'y' })) }));
  const r = await leer(peticion('/api/prueba/leer', { metodo: 'POST', token: reformas.token, cuerpo: { tipo: 'albaran-obra', imagen: 'QUJD', contexto: { obras: muchas, proveedores: [] } } }), ctx());
  assert.equal(r.status, 200);
  const obrasEnviadas = JSON.parse(llamadasIA.at(-1).messages[0].content[1].text.split('Obras en marcha: ')[1]);
  assert.equal(obrasEnviadas.length, 40);
  assert.equal(obrasEnviadas[0].nombre.length, 100);
  assert.equal(obrasEnviadas[0].capitulos.length, 30);
});
await comprobar('cada sector solo lee sus documentos', async () => {
  const a = await leer(peticion('/api/prueba/leer', { metodo: 'POST', token: reformas.token, cuerpo: { tipo: 'cierre', imagen: 'QUJD' } }), ctx());
  assert.equal(a.status, 400);
  const b = await leer(peticion('/api/prueba/leer', { metodo: 'POST', token: restauracion.token, cuerpo: { tipo: 'albaran-obra', imagen: 'QUJD' } }), ctx());
  assert.equal(b.status, 400);
  respuestaIA = { lineas: [] };
  const c = await leer(peticion('/api/prueba/leer', { metodo: 'POST', token: restauracion.token, cuerpo: { tipo: 'albaran', imagen: 'QUJD', contexto: {} } }), ctx());
  assert.equal(c.status, 200);
});
await comprobar('sin enlace válido no lee nada', async () => {
  const r = await leer(peticion('/api/prueba/leer', { metodo: 'POST', token: 'x'.repeat(43), cuerpo: { tipo: 'albaran-obra', imagen: 'QUJD' } }), ctx());
  assert.equal(r.status, 401);
});
await comprobar('como mucho 40 lecturas por prueba', async () => {
  const p = await nuevaPrueba('reformas');
  respuestaIA = { lineas: [] };
  for (let i = 0; i < 40; i++) {
    const r = await leer(peticion('/api/prueba/leer', { metodo: 'POST', token: p.token, cuerpo: { tipo: 'albaran-obra', imagen: 'QUJD' } }), ctx());
    assert.equal(r.status, 200, `lectura ${i + 1}`);
  }
  const r = await leer(peticion('/api/prueba/leer', { metodo: 'POST', token: p.token, cuerpo: { tipo: 'albaran-obra', imagen: 'QUJD' } }), ctx());
  assert.equal(r.status, 429);
});
await comprobar('una prueba terminada no lee fotos', async () => {
  const p = await nuevaPrueba('reformas');
  p.r.fin = new Date(Date.now() - 1000).toISOString(); await lib.escribir(p.clave, p.r);
  const r = await leer(peticion('/api/prueba/leer', { metodo: 'POST', token: p.token, cuerpo: { tipo: 'albaran-obra', imagen: 'QUJD' } }), ctx());
  assert.equal(r.status, 403);
});

// ===== Paso 2: partes desde el móvil y guardar sin pisar =====
const fn = async (n) => (await import(`../netlify/functions/prueba-${n}.mjs`)).default;
const [alta, enlace, datosF, estadoF, accesosF, parteF, buzonF] = await Promise.all(['alta', 'enlace', 'datos', 'estado', 'accesos', 'parte', 'buzon'].map(fn));
const hoyM = lib.hoyMadrid(), lunesM = lib.sumaDias(hoyM, -lib.diaSem(hoyM)), iHoy = lib.diaSem(hoyM);
const datosEmpresa = () => ({
  v: 1, ajustes: { negocio: 'Reformas Ebro' },
  trabajadores: [{ id: 't1', nombre: 'Antonio Gil', costeHora: 22, activo: true }, { id: 't2', nombre: 'Marta Sanz', costeHora: 24, activo: true }, { id: 't3', nombre: 'Baja', activo: false }],
  obras: [
    { id: 'o1', codigo: 'O-1', nombre: 'Reforma Delicias 32', cliente: 'cl1', estado: 'curso', jefe: 't1', equipo: ['t1'], cobro: 'hitos', retencion: 0, capitulos: [{ id: 'c1', nombre: 'Albañilería' }],
      partidas: [{ id: 'pa1', cap: 'c1', codigo: '01', desc: 'Tabique', ud: 'm²', med: 10, pv: 33, mo: 10, mat: 5, maq: 0, sub: 0, av: 20 }], avances: [] },
    { id: 'o2', codigo: 'O-2', nombre: 'Baño c/ Predicadores', cliente: 'cl2', estado: 'curso', jefe: 't2', equipo: ['t2'], capitulos: [{ id: 'c9', nombre: 'Fontanería' }], partidas: [], avances: [] },
    { id: 'o3', codigo: 'O-3', nombre: 'Obra cerrada', estado: 'cerrada', capitulos: [] },
  ],
  clientes: [{ id: 'cl1', nombre: 'Laura y Daniel', nif: '12345678Z' }, { id: 'cl2', nombre: 'Comunidad Predicadores', nif: 'H50000000' }],
  proveedores: [{ id: 'pr1', nombre: 'Materiales Ebro', tipo: 'mat', telefono: '', diasPago: 60 }],
  facturas: [{ id: 'f1', obra: 'o1', importe: 5000 }], repasos: [], incidencias: [], usos: [], maquinas: [],
  partes: [], costes: [{ id: 'k1', obra: 'o1', fecha: '2026-12-01', importe: 1234, pagado: false, proveedor: 'pr1', concepto: 'Ladrillo' }, { id: 'k2', obra: 'o2', fecha: '2026-12-02', importe: 99, pagado: false }], semanas: { [lunesM]: { t1: ['o2', 'o2', 'o2', 'o2', 'o2'] } }, cuadrante: {}, ausencias: [],
});
const guardarDatos = (token, datos, base) => datosF(peticion('/api/prueba/datos', { metodo: 'PUT', token, cuerpo: base === undefined ? { datos } : { datos, base } }));

console.log('\nEnlaces del dueño (alta y reenvío) sin pisar nada');
process.env.PRUEBA_MOSTRAR_ENLACE = '1';
await comprobar('pedir la prueba dos veces da la misma prueba, y como mucho 5 enlaces a la vez', async () => {
  const email = `repite-${Math.random().toString(36).slice(2)}@ejemplo.es`;
  const r1 = await alta(peticion('/api/prueba/alta', { metodo: 'POST', cuerpo: { email, sector: 'reformas', acepto_privacidad: 'sí' } }), ctx());
  assert.equal(r1.status, 200);
  const fin = (await lib.leer(lib.claveDe(email, 'reformas'))).fin;
  for (let i = 0; i < 6; i++) assert.equal((await enlace(peticion('/api/prueba/enlace', { metodo: 'POST', cuerpo: { email, sector: 'reformas' } }), ctx())).status, 200);
  const r = await lib.leer(lib.claveDe(email, 'reformas'));
  assert.equal(r.fin, fin);
  assert.equal(r.tokens.length, 5);
  const ultimo = (await (await enlace(peticion('/api/prueba/enlace', { metodo: 'POST', cuerpo: { email, sector: 'reformas' } }), ctx())).json()).enlace.split('t=')[1];
  assert.equal((await estadoF(peticion('/api/prueba/estado', { token: ultimo }))).status, 200);
});
delete process.env.PRUEBA_MOSTRAR_ENLACE;

console.log('\nGuardar sin pisar lo que se ha guardado desde otro dispositivo');
const emp = await nuevaPrueba('reformas');
await comprobar('guardar con la versión buena funciona; con una vieja responde 409 con los datos nuevos', async () => {
  const a = await guardarDatos(emp.token, datosEmpresa(), null);
  assert.equal(a.status, 200);
  const v1 = (await a.json()).actualizado;
  const d2 = datosEmpresa(); d2.ajustes.negocio = 'Desde el ordenador';
  const b = await guardarDatos(emp.token, d2, v1);
  assert.equal(b.status, 200);
  const v2 = (await b.json()).actualizado;
  assert.ok(v2 > v1);
  const c = await guardarDatos(emp.token, datosEmpresa(), v1);
  assert.equal(c.status, 409);
  const cc = await c.json();
  assert.equal(cc.actualizado, v2);
  assert.equal(cc.datos.ajustes.negocio, 'Desde el ordenador');
  const v = await (await estadoF(peticion('/api/prueba/estado?solo=version', { token: emp.token }))).json();
  assert.deepEqual(Object.keys(v).sort(), ['activa', 'actualizado']);
  assert.equal(v.actualizado, v2);
  assert.equal((await guardarDatos(emp.token, datosEmpresa(), v2)).status, 200);
});
await comprobar('dos guardados a la vez con la misma versión: uno entra y el otro recibe 409', async () => {
  const v = (await (await estadoF(peticion('/api/prueba/estado?solo=version', { token: emp.token }))).json()).actualizado;
  const rs = await Promise.all([guardarDatos(emp.token, datosEmpresa(), v), guardarDatos(emp.token, datosEmpresa(), v)]);
  assert.deepEqual(rs.map((r) => r.status).sort(), [200, 409]);
});

console.log('\nPartes desde el móvil');
let tokenT1 = null, accesoT1 = null;
await comprobar('el dueño crea el enlace de un trabajador; solo se ve una vez y la lista no lleva la huella', async () => {
  const r = await accesosF(peticion('/api/prueba/accesos', { metodo: 'POST', token: emp.token, cuerpo: { rol: 'trabajador', trabajador: 't1' } }));
  assert.equal(r.status, 200);
  const b = await r.json();
  assert.match(b.token, /^[A-Za-z0-9_-]{40,}$/);
  assert.equal(b.acceso.nombre, 'Antonio Gil');
  tokenT1 = b.token; accesoT1 = b.acceso.id;
  const l = await (await accesosF(peticion('/api/prueba/accesos', { token: emp.token }))).json();
  assert.equal(l.accesos.length, 1);
  assert.equal(l.accesos[0].th, undefined);
  assert.ok(!JSON.stringify(l).includes(tokenT1));
});
await comprobar('no se crea enlace para alguien que no está en Personal o no está activo, ni en restauración', async () => {
  for (const t of ['nadie', 't3']) assert.equal((await accesosF(peticion('/api/prueba/accesos', { metodo: 'POST', token: emp.token, cuerpo: { rol: 'trabajador', trabajador: t } }))).status, 400);
  assert.equal((await accesosF(peticion('/api/prueba/accesos', { metodo: 'POST', token: emp.token, cuerpo: { rol: 'dueno', trabajador: 't1' } }))).status, 400);
  assert.equal((await accesosF(peticion('/api/prueba/accesos', { token: restauracion.token }))).status, 400);
});
await comprobar('con el enlace del trabajador no se ven ni se guardan los datos de la empresa', async () => {
  assert.equal((await estadoF(peticion('/api/prueba/estado', { token: tokenT1 }))).status, 403);
  assert.equal((await guardarDatos(tokenT1, datosEmpresa(), null)).status, 403);
  assert.equal((await leer(peticion('/api/prueba/leer', { metodo: 'POST', token: tokenT1, cuerpo: { tipo: 'albaran-obra', imagen: 'QUJD' } }), ctx())).status, 403);
  assert.equal((await accesosF(peticion('/api/prueba/accesos', { token: tokenT1 }))).status, 403);
  assert.equal((await buzonF(peticion('/api/prueba/buzon', { token: tokenT1 }))).status, 403);
  assert.equal((await parteF(peticion('/api/prueba/parte', { token: emp.token }))).status, 403);
});
await comprobar('el trabajador ve su obra de hoy según el cuadrante y las obras en marcha, sin precios ni costes', async () => {
  const b = await (await parteF(peticion('/api/prueba/parte', { token: tokenT1 }))).json();
  assert.equal(b.nombre, 'Antonio Gil');
  assert.equal(b.negocio, 'Reformas Ebro');
  assert.equal(b.obraHoy, iHoy < 5 ? 'o2' : '');
  assert.deepEqual(b.obras.map((o) => o.id).sort(), ['o1', 'o2']);
  if (iHoy < 5) assert.equal(b.obras[0].id, 'o2');
  const t = JSON.stringify(b);
  for (const prohibido of ['costeHora', 'precio', 'presupuesto', 'importe', 'Marta', 'partidas', 'equipo']) assert.ok(!t.includes(prohibido), prohibido);
});
const parteOk = (extra = {}) => ({ id: 'p' + Math.random().toString(36).slice(2, 10), fecha: hoyM, obra: 'o1', cap: 'c1', horas: 8, nota: 'Tabiquería planta 1', ...extra });
let p1 = null;
await comprobar('el trabajador apunta un parte: va al buzón, no a los datos, y repetirlo no lo duplica', async () => {
  p1 = parteOk();
  for (let i = 0; i < 2; i++) assert.equal((await parteF(peticion('/api/prueba/parte', { metodo: 'POST', token: tokenT1, cuerpo: p1 }))).status, 200);
  const bz = await (await buzonF(peticion('/api/prueba/buzon', { token: emp.token }))).json();
  assert.equal(bz.partes.length, 1);
  assert.equal(bz.partes[0].trabajador, 't1');
  assert.equal(bz.partes[0].horas, 8);
  assert.equal((await lib.leer(emp.clave)).datos.partes.length, 0);
  const g = await (await parteF(peticion('/api/prueba/parte', { token: tokenT1 }))).json();
  assert.equal(g.partes[0].estado, 'pendiente');
  assert.equal(g.partes[0].obra, 'Reforma Delicias 32');
  assert.equal(g.partes[0].cap, 'Albañilería');
});
await comprobar('el servidor rechaza partes raros (fecha futura o muy vieja, horas, obra cerrada o ajena, capítulo de otra obra)', async () => {
  const malos = [{ fecha: lib.sumaDias(hoyM, 1) }, { fecha: lib.sumaDias(hoyM, -8) }, { horas: 0 }, { horas: 17 }, { obra: 'o3', cap: '' }, { obra: 'nada' }, { cap: 'c9' }, { id: 'a b' }, { trabajador: 't2' }];
  for (const m of malos.slice(0, 8)) assert.equal((await parteF(peticion('/api/prueba/parte', { metodo: 'POST', token: tokenT1, cuerpo: parteOk(m) }))).status, 400, JSON.stringify(m));
  const otro = parteOk({ trabajador: 't2', horas: 2.3 });
  assert.equal((await parteF(peticion('/api/prueba/parte', { metodo: 'POST', token: tokenT1, cuerpo: otro }))).status, 200);
  const bz = await (await buzonF(peticion('/api/prueba/buzon', { token: emp.token }))).json();
  const x = bz.partes.find((y) => y.id === otro.id);
  assert.equal(x.trabajador, 't1');   // el trabajador sale del enlace, no de lo que se envía
  assert.equal(x.horas, 2.25);
  assert.equal((await parteF(peticion(`/api/prueba/parte?id=${otro.id}`, { metodo: 'DELETE', token: tokenT1 }))).status, 200);
});
await comprobar('el dueño recoge el parte, lo guarda y lo quita del buzón; ya no se puede borrar desde el móvil', async () => {
  const bz = await (await buzonF(peticion('/api/prueba/buzon', { token: emp.token }))).json();
  const v = (await (await estadoF(peticion('/api/prueba/estado?solo=version', { token: emp.token }))).json()).actualizado;
  const d = datosEmpresa(); d.partes.push(...bz.partes.map(({ acceso, enviado, ...x }) => ({ ...x, movil: true })));
  assert.equal((await guardarDatos(emp.token, d, v)).status, 200);
  assert.equal((await (await buzonF(peticion('/api/prueba/buzon', { metodo: 'DELETE', token: emp.token, cuerpo: { ids: bz.partes.map((x) => x.id) } }))).json()).quitados, 1);
  assert.equal((await (await buzonF(peticion('/api/prueba/buzon', { token: emp.token }))).json()).partes.length, 0);
  const g = await (await parteF(peticion('/api/prueba/parte', { token: tokenT1 }))).json();
  assert.equal(g.partes.length, 1);
  assert.equal(g.partes[0].estado, 'recibido');
  assert.equal((await parteF(peticion(`/api/prueba/parte?id=${p1.id}`, { metodo: 'DELETE', token: tokenT1 }))).status, 409);
  assert.equal((await parteF(peticion('/api/prueba/parte', { metodo: 'POST', token: tokenT1, cuerpo: p1 }))).status, 200);
  assert.equal((await (await buzonF(peticion('/api/prueba/buzon', { token: emp.token }))).json()).partes.length, 0);
});
await comprobar('crear un enlace mientras se guardan datos no pierde ninguna de las dos cosas', async () => {
  const v = (await (await estadoF(peticion('/api/prueba/estado?solo=version', { token: emp.token }))).json()).actualizado;
  const d = datosEmpresa(); d.ajustes.negocio = 'Guardado a la vez';
  const [g, c] = await Promise.all([guardarDatos(emp.token, d, v), accesosF(peticion('/api/prueba/accesos', { metodo: 'POST', token: emp.token, cuerpo: { rol: 'trabajador', trabajador: 't2' } }))]);
  assert.equal(g.status, 200); assert.equal(c.status, 200);
  const r = await lib.leer(emp.clave);
  assert.equal(r.datos.ajustes.negocio, 'Guardado a la vez');
  assert.deepEqual(r.accesos.map((x) => x.trabajador).sort(), ['t1', 't2']);
});
await comprobar('un enlace nuevo para la misma persona anula el anterior; quitar el acceso lo anula al momento', async () => {
  const b = await (await accesosF(peticion('/api/prueba/accesos', { metodo: 'POST', token: emp.token, cuerpo: { rol: 'trabajador', trabajador: 't1' } }))).json();
  assert.equal((await parteF(peticion('/api/prueba/parte', { token: tokenT1 }))).status, 401);
  assert.equal((await parteF(peticion('/api/prueba/parte', { token: b.token }))).status, 200);
  assert.equal((await accesosF(peticion(`/api/prueba/accesos?id=${b.acceso.id}`, { metodo: 'DELETE', token: emp.token }))).status, 200);
  assert.equal((await parteF(peticion('/api/prueba/parte', { token: b.token }))).status, 401);
  assert.equal((await accesosF(peticion(`/api/prueba/accesos?id=${b.acceso.id}`, { metodo: 'DELETE', token: emp.token }))).status, 404);
  tokenT1 = (await (await accesosF(peticion('/api/prueba/accesos', { metodo: 'POST', token: emp.token, cuerpo: { rol: 'trabajador', trabajador: 't1' } }))).json()).token;
});
await comprobar('cuando la prueba termina, el trabajador ve sus partes pero no puede apuntar más', async () => {
  const p = parteOk();
  assert.equal((await parteF(peticion('/api/prueba/parte', { metodo: 'POST', token: tokenT1, cuerpo: p }))).status, 200);
  await lib.actualizarPrueba(emp.clave, (r) => { r.fin = new Date(Date.now() - 1000).toISOString(); });
  assert.equal((await parteF(peticion('/api/prueba/parte', { metodo: 'POST', token: tokenT1, cuerpo: parteOk() }))).status, 403);
  const g = await (await parteF(peticion('/api/prueba/parte', { token: tokenT1 }))).json();
  assert.equal(g.activa, false);
  assert.equal((await accesosF(peticion('/api/prueba/accesos', { metodo: 'POST', token: emp.token, cuerpo: { rol: 'trabajador', trabajador: 't2' } }))).status, 403);
});
await comprobar('al borrar la prueba (30 días después) se borran también los enlaces del equipo y el buzón', async () => {
  const r = await lib.leer(emp.clave);
  assert.ok((await lib.listarBuzon(emp.clave)).length > 0);
  await lib.borrarPrueba(emp.clave, r);
  assert.equal((await lib.listarBuzon(emp.clave)).length, 0);
  assert.equal((await parteF(peticion('/api/prueba/parte', { token: tokenT1 }))).status, 401);
  assert.equal(await lib.leer(emp.clave), null);
});

// ===== Paso 3: usuarios y permisos =====
console.log('\nUsuarios y permisos (oficina y jefe de obra)');
const emp3 = await nuevaPrueba('reformas');
const crearAcc = async (cuerpo) => (await accesosF(peticion('/api/prueba/accesos', { metodo: 'POST', token: emp3.token, cuerpo }))).json();
const estadoDe = async (token) => (await estadoF(peticion('/api/prueba/estado', { token }))).json();
let tokOfi, tokJefe, tokJefeM, accJefe;
await comprobar('el dueño da acceso a la oficina y a un jefe de obra; una persona tiene un solo enlace al programa', async () => {
  assert.equal((await guardarDatos(emp3.token, datosEmpresa(), null)).status, 200);
  tokOfi = (await crearAcc({ rol: 'oficina', trabajador: 't2' })).token;
  const j = await crearAcc({ rol: 'jefe', trabajador: 't1', margenes: false });
  tokJefe = j.token; accJefe = j.acceso;
  assert.equal(accJefe.margenes, false);
  assert.ok((await crearAcc({ rol: 'trabajador', trabajador: 't1' })).token);   // su enlace de partes convive con el de jefe
  const l = (await (await accesosF(peticion('/api/prueba/accesos', { token: emp3.token }))).json()).accesos;
  assert.deepEqual(l.map((a) => `${a.rol}:${a.trabajador}`).sort(), ['jefe:t1', 'oficina:t2', 'trabajador:t1']);
  assert.equal((await accesosF(peticion('/api/prueba/accesos', { metodo: 'POST', token: emp3.token, cuerpo: { rol: 'jefazo', trabajador: 't1' } }))).status, 400);
});
await comprobar('el jefe de obra sin márgenes recibe solo sus obras, sin precios, costes por unidad ni coste por hora', async () => {
  const e = await estadoDe(tokJefe);
  assert.equal(e.rol, 'jefe');
  assert.equal(e.email, undefined);
  assert.equal(e.permisos.nombre, 'Antonio Gil');
  assert.deepEqual(e.datos.obras.map((o) => o.id), ['o1']);
  assert.deepEqual(Object.keys(e.datos.obras[0].partidas[0]).sort(), ['av', 'cap', 'codigo', 'desc', 'id', 'med', 'peso', 'ud']);
  assert.equal(e.datos.obras[0].partidas[0].peso, 1);              // lo que pesa en la obra, para el % hecho (sin precios)
  assert.equal(e.datos.ajustes.objetivoMargen, undefined);
  assert.equal(e.datos.obras[0].cobro, undefined);
  assert.deepEqual(e.datos.costes.map((c) => c.id), ['k1']);
  assert.deepEqual(e.datos.facturas, []);
  assert.deepEqual(e.datos.clientes.map((c) => c.id), ['cl1']);
  assert.equal(e.datos.clientes[0].nif, undefined);
  assert.ok(e.datos.trabajadores.every((t) => t.costeHora === ''));
  const t = JSON.stringify(e.datos);
  for (const x of ['"pv"', '"mo"', 'Predicadores', '5000', '12345678Z']) assert.ok(!t.includes(x), x);
});
await comprobar('con «ver márgenes» el jefe de obra recibe los precios de sus obras', async () => {
  tokJefeM = (await crearAcc({ rol: 'jefe', trabajador: 't1', margenes: true })).token;
  assert.equal((await estadoF(peticion('/api/prueba/estado', { token: tokJefe }))).status, 401);   // el anterior deja de valer
  const e = await estadoDe(tokJefeM);
  assert.equal(e.permisos.margenes, true);
  assert.equal(e.datos.obras[0].partidas[0].pv, 33);
  assert.equal(e.datos.trabajadores.find((x) => x.id === 't1').costeHora, 22);
  assert.deepEqual(e.datos.facturas, []);
  tokJefe = (await crearAcc({ rol: 'jefe', trabajador: 't1', margenes: false })).token;
});
await comprobar('el jefe de obra guarda partes, compras y avance de SUS obras; lo demás no se aplica', async () => {
  const e = await estadoDe(tokJefe), d = structuredClone(e.datos);
  d.partes.push({ id: 'pj1', fecha: hoyM, trabajador: 't1', obra: 'o1', cap: 'c1', horas: 8, nota: 'mía' });
  d.partes.push({ id: 'pj2', fecha: hoyM, trabajador: 't2', obra: 'o2', cap: '', horas: 8, nota: 'obra ajena' });
  d.costes.push({ id: 'kj1', fecha: hoyM, obra: 'o1', cap: 'c1', tipo: 'mat', proveedor: 'prN', concepto: 'Cemento', doc: 'A-1', importe: 208, iva: '21', vence: '', pagado: false });
  d.costes.push({ id: 'kj2', fecha: hoyM, obra: 'o1', cap: '', tipo: 'mat', proveedor: 'prN', concepto: 'Arena', doc: '', importe: 40, iva: '21', vence: '', pagado: hoyM });   // la da por pagada
  d.repasos.push({ id: 'rj1', obra: 'o1', desc: 'Sellar plato de ducha', quien: '', estado: 'pendiente', fecha: hoyM });
  d.costes.find((c) => c.id === 'k1').pagado = true;                 // pagar es cosa de la oficina
  d.proveedores.push({ id: 'prN', nombre: 'Hormigones del Moncayo', tipo: 'mat', telefono: '', diasPago: 60 });
  d.obras[0].partidas[0].av = 60;
  d.obras[0].partidas[0].pv = 1;                                     // intenta poner precio
  d.obras[0].nombre = 'Cambiado por el jefe';
  d.obras.push({ id: 'oX', nombre: 'Obra nueva del jefe', estado: 'curso', capitulos: [], partidas: [] });
  d.trabajadores[0].nombre = 'Otro nombre';
  d.ajustes.negocio = 'Otra empresa';
  const r = await guardarDatos(tokJefe, d, e.actualizado);
  assert.equal(r.status, 200);
  const b = await r.json();
  assert.ok(b.datos, 'devuelve los datos como han quedado');
  assert.deepEqual(b.datos.obras.map((o) => o.id), ['o1']);
  const full = (await lib.leer(emp3.clave)).datos;
  assert.ok(full.partes.some((x) => x.id === 'pj1'));
  assert.ok(!full.partes.some((x) => x.id === 'pj2'));
  assert.equal(full.costes.find((c) => c.id === 'kj1').importe, 208);
  assert.equal(full.costes.find((c) => c.id === 'k1').pagado, false);
  assert.equal(full.costes.find((c) => c.id === 'kj2').pagado, false);   // entra como no pagada
  assert.ok(full.repasos.some((x) => x.id === 'rj1'));
  assert.ok(full.proveedores.some((x) => x.id === 'prN'));
  const o1 = full.obras.find((o) => o.id === 'o1');
  assert.equal(o1.partidas[0].av, 60);
  assert.equal(o1.partidas[0].pv, 33);
  assert.equal(o1.partidas[0].mo, 10);
  assert.equal(o1.nombre, 'Reforma Delicias 32');
  assert.equal(o1.cobro, 'hitos');
  assert.ok(!full.obras.some((o) => o.id === 'oX'));
  assert.equal(full.trabajadores[0].nombre, 'Antonio Gil');
  assert.equal(full.trabajadores[0].costeHora, 22);
  assert.equal(full.ajustes.negocio, 'Reformas Ebro');
  assert.equal(full.facturas.length, 1);
  assert.equal(full.obras.find((o) => o.id === 'o2').nombre, 'Baño c/ Predicadores');
});
await comprobar('el jefe de obra puede quitar partes y repasos de sus obras, pero no compras', async () => {
  const e = await estadoDe(tokJefe), d = structuredClone(e.datos);
  d.partes = d.partes.filter((x) => x.id !== 'pj1');
  d.repasos = d.repasos.filter((x) => x.id !== 'rj1');
  d.costes = d.costes.filter((x) => x.id !== 'kj1');
  const b = await (await guardarDatos(tokJefe, d, e.actualizado)).json();
  const full = (await lib.leer(emp3.clave)).datos;
  assert.ok(!full.partes.some((x) => x.id === 'pj1'));
  assert.ok(!full.repasos.some((x) => x.id === 'rj1'));
  assert.ok(full.costes.some((x) => x.id === 'kj1'));
  assert.ok(b.datos.costes.some((x) => x.id === 'kj1'));
});
await comprobar('el jefe de obra no recoge el buzón ni crea enlaces, y siempre dice de qué versión parte', async () => {
  assert.equal((await buzonF(peticion('/api/prueba/buzon', { token: tokJefe }))).status, 403);
  assert.equal((await accesosF(peticion('/api/prueba/accesos', { token: tokJefe }))).status, 403);
  assert.equal((await guardarDatos(tokJefe, (await estadoDe(tokJefe)).datos)).status, 400);
  const vieja = await guardarDatos(tokJefe, (await estadoDe(tokJefe)).datos, '2000-01-01T00:00:00.000Z');
  assert.equal(vieja.status, 409);
  const v = await vieja.json();
  assert.deepEqual(v.datos.obras.map((o) => o.id), ['o1']);      // el 409 también va filtrado
  assert.deepEqual(v.datos.facturas, []);
});
await comprobar('la oficina ve todo, pero no cambia los ajustes ni borra obras ni compras (se recuperan)', async () => {
  const e = await estadoDe(tokOfi);
  assert.equal(e.rol, 'oficina');
  assert.equal(e.email, undefined);
  assert.equal(e.datos.facturas.length, 1);
  assert.equal(e.datos.obras.length, 3);
  const d = structuredClone(e.datos);
  d.ajustes.negocio = 'La oficina cambia el nombre';
  d.obras = d.obras.filter((o) => o.id !== 'o2');
  d.costes = d.costes.filter((c) => c.id !== 'k2');
  d.clientes.push({ id: 'clN', nombre: 'Cliente nuevo' });
  d.facturas[0].importe = 5100;
  d.partes = d.partes.filter((x) => x.id !== 'pj1');
  d.partes.push({ id: 'po1', fecha: hoyM, trabajador: 't2', obra: 'o2', cap: '', horas: 4, nota: '' });
  const b = await (await guardarDatos(tokOfi, d, e.actualizado)).json();
  assert.ok(b.datos);
  const full = (await lib.leer(emp3.clave)).datos;
  assert.equal(full.ajustes.negocio, 'Reformas Ebro');
  assert.ok(full.obras.some((o) => o.id === 'o2'));
  assert.ok(full.costes.some((c) => c.id === 'k2'));
  assert.ok(full.clientes.some((c) => c.id === 'clN'));
  assert.equal(full.facturas[0].importe, 5100);
  assert.ok(full.partes.some((x) => x.id === 'po1'));
  assert.ok(b.datos.obras.some((o) => o.id === 'o2'));
});
await comprobar('la oficina recoge el buzón y lee albaranes; no gestiona los enlaces', async () => {
  assert.equal((await buzonF(peticion('/api/prueba/buzon', { token: tokOfi }))).status, 200);
  assert.equal((await accesosF(peticion('/api/prueba/accesos', { token: tokOfi }))).status, 403);
  respuestaIA = { lineas: [] };
  assert.equal((await leer(peticion('/api/prueba/leer', { metodo: 'POST', token: tokOfi, cuerpo: { tipo: 'albaran-obra', imagen: 'QUJD' } }), ctx())).status, 200);
  assert.equal((await leer(peticion('/api/prueba/leer', { metodo: 'POST', token: tokJefe, cuerpo: { tipo: 'albaran-obra', imagen: 'QUJD' } }), ctx())).status, 200);
});
await comprobar('el dueño sigue guardando todo, y al quitar un acceso deja de entrar', async () => {
  const v = (await estadoDe(emp3.token)).actualizado;
  const d = (await lib.leer(emp3.clave)).datos; d.ajustes.negocio = 'Nombre del dueño';
  assert.equal((await guardarDatos(emp3.token, d, v)).status, 200);
  const acc = (await (await accesosF(peticion('/api/prueba/accesos', { token: emp3.token }))).json()).accesos.find((a) => a.rol === 'oficina');
  assert.equal((await accesosF(peticion(`/api/prueba/accesos?id=${acc.id}`, { metodo: 'DELETE', token: emp3.token }))).status, 200);
  assert.equal((await estadoF(peticion('/api/prueba/estado', { token: tokOfi }))).status, 401);
  assert.equal((await guardarDatos(tokOfi, d, null)).status, 401);
});

/* ===== Fotos de obra ===== */
const fotosF = await fn('fotos');
const jpg = (n = 2000, semilla = 1) => { const b = Buffer.alloc(n, semilla); b[0] = 0xff; b[1] = 0xd8; b[2] = 0xff; b[3] = 0xe0; return b; };
const idF = () => 'f' + Math.random().toString(36).slice(2, 12);
const subirFoto = (token, extra = {}) => fotosF(peticion('/api/prueba/fotos', { metodo: 'POST', token, cuerpo: { id: idF(), obra: 'o1', donde: 'avance', ref: '', nota: 'Tabique terminado', imagen: jpg().toString('base64'), ...extra } }));
const listaFotos = async (token) => (await (await fotosF(peticion('/api/prueba/fotos', { token }))).json()).fotos;
let fotoDueno, fotoJefe, fotoO2;
await comprobar('fotos: el dueño sube a cualquier obra; la foto va aparte de los datos y no dice qué enlace la subió', async () => {
  const antes = JSON.stringify((await lib.leer(emp3.clave)).datos).length;
  const r = await subirFoto(emp3.token, { obra: 'o2', donde: 'incidencia', ref: 'i9' });
  assert.equal(r.status, 200);
  fotoO2 = (await r.json()).foto;
  assert.equal(fotoO2.quitar, true);
  assert.equal(fotoO2.autor, undefined);
  fotoDueno = (await (await subirFoto(emp3.token)).json()).foto;
  assert.equal(JSON.stringify((await lib.leer(emp3.clave)).datos).length, antes);   // los 400 KB de datos no cambian
  const l = await listaFotos(emp3.token);
  assert.deepEqual(l.map((f) => f.id).sort(), [fotoO2.id, fotoDueno.id].sort());
  const img = await fotosF(peticion(`/api/prueba/fotos?id=${fotoDueno.id}`, { token: emp3.token }));
  assert.equal(img.status, 200);
  assert.equal(img.headers.get('content-type'), 'image/jpeg');
  assert.ok(Buffer.from(await img.arrayBuffer()).equals(jpg()));
});
await comprobar('fotos: el jefe de obra sube y ve solo las de sus obras, y solo quita las suyas', async () => {
  const r = await subirFoto(tokJefe, { donde: 'repaso', ref: 'rj2' });
  assert.equal(r.status, 200);
  fotoJefe = (await r.json()).foto;
  assert.equal(fotoJefe.quien, 'Antonio Gil');
  assert.equal((await subirFoto(tokJefe, { obra: 'o2' })).status, 403);              // no es su obra
  assert.equal((await subirFoto(tokJefe, { obra: 'no-existe' })).status, 403);
  const l = await listaFotos(tokJefe);
  assert.deepEqual(l.map((f) => f.id).sort(), [fotoDueno.id, fotoJefe.id].sort());
  assert.equal(l.find((f) => f.id === fotoDueno.id).quitar, false);
  assert.equal(l.find((f) => f.id === fotoJefe.id).quitar, true);
  assert.equal((await fotosF(peticion(`/api/prueba/fotos?id=${fotoO2.id}`, { token: tokJefe }))).status, 404);
  assert.equal((await fotosF(peticion(`/api/prueba/fotos?id=${fotoDueno.id}`, { token: tokJefe }))).status, 200);
  assert.equal((await fotosF(peticion(`/api/prueba/fotos?id=${fotoDueno.id}`, { metodo: 'DELETE', token: tokJefe }))).status, 403);
  assert.equal((await fotosF(peticion(`/api/prueba/fotos?id=${fotoO2.id}`, { metodo: 'DELETE', token: tokJefe }))).status, 403);
  const fj = (await (await subirFoto(tokJefe)).json()).foto;
  assert.equal((await fotosF(peticion(`/api/prueba/fotos?id=${fj.id}`, { metodo: 'DELETE', token: tokJefe }))).status, 200);
  assert.equal(await lib.leerFoto(emp3.clave, fj.id), null);
  assert.ok(!(await lib.leer(emp3.clave)).fotos.some((f) => f.id === fj.id));
});
await comprobar('fotos: la oficina ve y quita todas; el enlace de partes del trabajador no sirve', async () => {
  const ofi = (await crearAcc({ rol: 'oficina', trabajador: 't2' })).token;
  const tra = (await crearAcc({ rol: 'trabajador', trabajador: 't2' })).token;
  assert.equal((await listaFotos(ofi)).length, 3);
  assert.equal((await fotosF(peticion('/api/prueba/fotos', { token: tra }))).status, 403);
  assert.equal((await subirFoto(tra)).status, 403);
  assert.equal((await fotosF(peticion('/api/prueba/fotos', { token: 'x'.repeat(40) }))).status, 401);
  const f = (await (await subirFoto(ofi, { obra: 'o2' })).json()).foto;
  assert.equal((await fotosF(peticion(`/api/prueba/fotos?id=${f.id}`, { metodo: 'DELETE', token: ofi }))).status, 200);
});
await comprobar('fotos: solo JPEG, de tamaño razonable, con id válido y sin repetir; en restauración no hay fotos', async () => {
  assert.equal((await subirFoto(emp3.token, { imagen: Buffer.from('<svg onload=alert(1)>'.repeat(10)).toString('base64') })).status, 400);
  assert.equal((await subirFoto(emp3.token, { imagen: jpg(410_000).toString('base64') })).status, 413);
  assert.equal((await subirFoto(emp3.token, { id: '../../x' })).status, 400);
  assert.equal((await subirFoto(emp3.token, { donde: 'otra-cosa' })).status, 400);
  assert.equal((await subirFoto(emp3.token, { id: fotoDueno.id })).status, 409);
  assert.equal((await fotosF(peticion('/api/prueba/fotos', { token: restauracion.token }))).status, 400);
});
await comprobar('fotos: varias a la vez no se pisan, y no pasan de 60 por prueba', async () => {
  const rs = await Promise.all(Array.from({ length: 5 }, () => subirFoto(emp3.token)));
  assert.deepEqual(rs.map((r) => r.status), [200, 200, 200, 200, 200]);
  let n = (await lib.leer(emp3.clave)).fotos.length;
  assert.equal(n, 8);
  while (n < lib.MAX_FOTOS) { assert.equal((await subirFoto(emp3.token)).status, 200); n++; }
  const r = await subirFoto(emp3.token);
  assert.equal(r.status, 409);
  assert.equal((await r.json()).error, 'demasiadas');
  assert.equal((await lib.leer(emp3.clave)).fotos.length, lib.MAX_FOTOS);
});
await comprobar('fotos: terminada la prueba se ven y se descargan, pero no se suben ni se quitan; se borran con la prueba', async () => {
  await lib.actualizarPrueba(emp3.clave, (x) => { x.fin = '2000-01-01T00:00:00.000Z'; });
  assert.equal((await subirFoto(emp3.token)).status, 403);
  assert.equal((await fotosF(peticion(`/api/prueba/fotos?id=${fotoDueno.id}`, { metodo: 'DELETE', token: emp3.token }))).status, 403);
  const l = await listaFotos(emp3.token);
  assert.equal(l.length, lib.MAX_FOTOS);
  assert.ok(l.every((f) => f.quitar === false));
  assert.equal((await fotosF(peticion(`/api/prueba/fotos?id=${fotoDueno.id}`, { token: emp3.token }))).status, 200);
  const r = await lib.leer(emp3.clave);
  await lib.borrarPrueba(emp3.clave, r);
  assert.equal(await lib.leer(emp3.clave), null);
  for (const f of r.fotos) assert.equal(await lib.leerFoto(emp3.clave, f.id), null);
});

await blobs.stop();
fs.rmSync(carpeta, { recursive: true, force: true });
console.log(process.exitCode ? '\nHAY FALLOS' : `\nTodo bien: ${pasadas} comprobaciones`);
