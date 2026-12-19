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

// Netlify Blobs local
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

await blobs.stop();
fs.rmSync(carpeta, { recursive: true, force: true });
console.log(process.exitCode ? '\nHAY FALLOS' : `\nTodo bien: ${pasadas} comprobaciones`);
