// POST /api/prueba/leer · Lee con IA la foto de un albarán o del ticket de cierre de caja (informe Z)
//   Authorization: Bearer <token de la prueba>
//   { tipo: "albaran" | "cierre" | "albaran-obra", imagen: <JPEG en base64>, contexto: {…} }
//   · restauración: "albaran" (contexto { productos, proveedores }) y "cierre"
//   · construcción: "albaran-obra" (contexto { obras: [{ id, codigo, nombre, direccion, cliente, capitulos: [{ id, nombre }] }], proveedores })
//   → { ok, resultado }  (el programa enseña lo leído y la persona lo revisa antes de guardar)
// Sin ANTHROPIC_API_KEY responde 503 y el programa pide apuntarlo a mano.
import { json, autorizar, activa, dentroDelLimite, sumarLectura } from '../lib/prueba.mjs';

const MAX_IMAGEN = 2_000_000;      // caracteres de base64 (unos 1,5 MB); el programa reduce la foto a 1600 px
const MAX_LECTURAS = 40;           // por prueba
const MODELO = process.env.ANTHROPIC_MODEL || 'claude-haiku-5-5';

const HERRAMIENTAS = {
  albaran: {
    name: 'apuntar_albaran',
    description: 'Datos del albarán o factura de proveedor leídos de la foto.',
    input_schema: {
      type: 'object',
      properties: {
        proveedor: { type: 'string', description: 'Nombre del proveedor tal como aparece' },
        numero: { type: 'string', description: 'Número de albarán o factura' },
        fecha: { type: 'string', description: 'Fecha del documento en formato AAAA-MM-DD' },
        lineas: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              descripcion: { type: 'string', description: 'Texto de la línea tal como aparece' },
              producto_id: { type: 'string', description: 'id del producto del local al que corresponde, o vacío si no corresponde a ninguno' },
              paquetes: { type: 'number', description: 'Cantidad expresada en paquetes del formato de compra del producto del local (o del producto nuevo)' },
              precio_paquete: { type: 'number', description: 'Precio de un paquete, SIN IVA' },
              iva: { type: 'number', description: 'Tipo de IVA de la línea (4, 10 o 21) si aparece' },
              nuevo_nombre: { type: 'string', description: 'Solo si no corresponde a ningún producto: nombre corto y claro' },
              nuevo_unidad: { type: 'string', enum: ['kg', 'l', 'ud'], description: 'Solo si es nuevo: unidad en la que se mide' },
              nuevo_cantidad: { type: 'number', description: 'Solo si es nuevo: cuánto trae cada paquete en esa unidad' },
            },
            required: ['descripcion', 'paquetes', 'precio_paquete'],
          },
        },
        total_sin_iva: { type: 'number' },
      },
      required: ['lineas'],
    },
  },
  cierre: {
    name: 'apuntar_cierre',
    description: 'Totales del ticket de cierre de caja (informe Z) leídos de la foto.',
    input_schema: {
      type: 'object',
      properties: {
        fecha: { type: 'string', description: 'Fecha del cierre en formato AAAA-MM-DD' },
        total: { type: 'number', description: 'Total vendido CON IVA' },
        comida: { type: 'number', description: 'Vendido en el turno de mediodía, solo si el ticket lo separa' },
        cena: { type: 'number', description: 'Vendido en el turno de noche, solo si el ticket lo separa' },
        delivery: { type: 'number', description: 'Ventas de reparto o plataformas, si aparecen' },
        efectivo: { type: 'number' },
        tarjeta: { type: 'number' },
        comensales: { type: 'number' },
      },
      required: ['total'],
    },
  },
  'albaran-obra': {
    name: 'apuntar_albaran_obra',
    description: 'Datos del albarán o la factura de un proveedor de una empresa de construcción o reformas, leídos de la foto.',
    input_schema: {
      type: 'object',
      properties: {
        proveedor: { type: 'string', description: 'Nombre del proveedor tal como aparece' },
        numero: { type: 'string', description: 'Número de albarán o factura' },
        fecha: { type: 'string', description: 'Fecha del documento en formato AAAA-MM-DD' },
        es_factura: { type: 'boolean', description: 'true si es una factura; false si es un albarán de entrega' },
        vence: { type: 'string', description: 'Fecha de vencimiento del pago, solo si aparece, en formato AAAA-MM-DD' },
        tipo: { type: 'string', enum: ['mat', 'maq', 'sub', 'otros'], description: 'mat: materiales; maq: alquiler de maquinaria, grúas o vehículos; sub: trabajos de una subcontrata; otros: otros gastos de obra' },
        obra_id: { type: 'string', description: 'id de la obra de la lista a la que corresponde, o vacío si no se sabe con seguridad' },
        lineas: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              descripcion: { type: 'string', description: 'Texto de la línea tal como aparece' },
              cantidad: { type: 'number' },
              unidad: { type: 'string', description: 'ud, m², m³, kg, saco, h… tal como aparece' },
              precio_unidad: { type: 'number', description: 'Precio de una unidad, SIN IVA' },
              importe: { type: 'number', description: 'Importe de la línea SIN IVA (negativo si es un descuento)' },
              iva: { type: 'number', enum: [21, 10, 4, 0], description: 'Tipo de IVA de la línea; 0 si es inversión del sujeto pasivo' },
              capitulo_id: { type: 'string', description: 'id del capítulo de esa obra al que corresponde la línea, o vacío si no está claro' },
            },
            required: ['descripcion', 'importe'],
          },
        },
        total_sin_iva: { type: 'number' },
        total_con_iva: { type: 'number' },
      },
      required: ['lineas'],
    },
  },
};
// Qué documentos puede leer el programa de cada sector
const TIPOS_SECTOR = { restauracion: ['albaran', 'cierre'], reformas: ['albaran-obra'] };

const txt = (v, n) => String(v ?? '').slice(0, n);
function contextoObra(contexto) {
  const obras = (Array.isArray(contexto?.obras) ? contexto.obras : []).slice(0, 40).map((o) => ({
    id: txt(o.id, 20), codigo: txt(o.codigo, 20), nombre: txt(o.nombre, 100), direccion: txt(o.direccion, 120), cliente: txt(o.cliente, 80),
    capitulos: (Array.isArray(o.capitulos) ? o.capitulos : []).slice(0, 30).map((c) => ({ id: txt(c.id, 20), nombre: txt(c.nombre, 60) })),
  }));
  const proveedores = (Array.isArray(contexto?.proveedores) ? contexto.proveedores : []).slice(0, 150).map((x) => txt(x, 80));
  return [
    'Es la foto de un albarán o una factura de un proveedor de una empresa de construcción o reformas en España.',
    'Rellena la herramienta. Reglas:',
    '- Importes SIN IVA. Si el documento solo da importes con IVA, quítale el IVA.',
    '- IVA de cada línea: el que aparezca (21, 10 o 4). Si el documento dice «inversión del sujeto pasivo», pon 0.',
    '- Incluye los portes, el alquiler y las tasas como líneas si tienen importe; los descuentos, como líneas con importe negativo.',
    '- Obra: compárala con la lista por la dirección de entrega, el nombre, el código o la referencia de obra del documento. Si no coincide claramente con una, deja obra_id vacío.',
    '- Capítulo de cada línea: el capítulo de esa obra que mejor encaje con lo que se compra (por ejemplo, cemento o ladrillo en albañilería, tubo de PVC en fontanería). Si no está claro, déjalo vacío.',
    '- Si algo no se lee, déjalo vacío. No inventes nada.',
    `Proveedores de la empresa: ${JSON.stringify(proveedores)}`,
    `Obras en marcha: ${JSON.stringify(obras)}`,
  ].join('\n');
}

function instrucciones(tipo, contexto) {
  if (tipo === 'albaran-obra') return contextoObra(contexto);
  if (tipo === 'cierre') {
    return 'Es la foto del ticket de cierre de caja (informe Z) de un bar o restaurante en España. Rellena la herramienta con los importes CON IVA tal como salen. Si un dato no aparece o no se lee, déjalo vacío: no inventes nada.';
  }
  const productos = (Array.isArray(contexto?.productos) ? contexto.productos : []).slice(0, 300).map((p) => ({
    id: String(p.id ?? '').slice(0, 20), nombre: String(p.nombre ?? '').slice(0, 80), unidad: ['kg', 'l', 'ud'].includes(p.unidad) ? p.unidad : 'ud',
    paquete: Number(p.paquete) || 1, precio: Number(p.precio) || 0, proveedor: String(p.proveedor ?? '').slice(0, 80),
  }));
  const proveedores = (Array.isArray(contexto?.proveedores) ? contexto.proveedores : []).slice(0, 100).map((x) => String(x).slice(0, 80));
  return [
    'Es la foto de un albarán o factura de un proveedor de un bar o restaurante en España.',
    'Rellena la herramienta. Reglas:',
    '- Precios SIN IVA. Si el documento solo da importes con IVA, quítale el IVA.',
    '- Para cada línea, si corresponde a uno de los productos del local de la lista, pon su id en producto_id y expresa la cantidad en paquetes de su formato (campo "paquete", en su unidad) y el precio por paquete. Ejemplo: producto en paquetes de 5 l y el albarán trae 10 l a 6 €/l → paquetes 2 y precio_paquete 30.',
    '- Si no corresponde a ninguno, deja producto_id vacío y rellena nuevo_nombre, nuevo_unidad y nuevo_cantidad.',
    '- No incluyas portes, descuentos globales ni envases retornables como productos.',
    '- Si algo no se lee, déjalo vacío. No inventes nada.',
    `Proveedores del local: ${JSON.stringify(proveedores)}`,
    `Productos del local: ${JSON.stringify(productos)}`,
  ].join('\n');
}

export default async (req, context) => {
  if (req.method !== 'POST') return json({ error: 'metodo' }, 405);
  if (!process.env.ANTHROPIC_API_KEY) return json({ error: 'sin_ia' }, 503);
  const a = await autorizar(req, ['dueno', 'oficina', 'jefe']);   // el trabajador solo apunta partes
  if (a.resp) return a.resp;
  const { p } = a;
  if (!activa(p.r)) return json({ error: 'terminada' }, 403);

  const texto = await req.text();
  if (texto.length > MAX_IMAGEN + 100_000) return json({ error: 'grande' }, 413);
  let b; try { b = JSON.parse(texto); } catch { return json({ error: 'datos' }, 400); }
  const tipo = b?.tipo;
  const imagen = String(b?.imagen ?? '');
  if (!HERRAMIENTAS[tipo] || !(TIPOS_SECTOR[p.r.sector] ?? []).includes(tipo)) return json({ error: 'datos' }, 400);
  if (!imagen || imagen.length > MAX_IMAGEN || !/^[A-Za-z0-9+/]+=*$/.test(imagen)) return json({ error: 'datos' }, 400);

  const ip = context?.ip || req.headers.get('x-nf-client-connection-ip') || '';
  if (!(await dentroDelLimite(ip, 'leer', 80))) return json({ error: 'limite' }, 429);
  if (!(await sumarLectura(p.clave, MAX_LECTURAS))) return json({ error: 'maximo' }, 429);

  const h = HERRAMIENTAS[tipo];
  let resp;
  try {
    resp = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: { 'x-api-key': process.env.ANTHROPIC_API_KEY, 'anthropic-version': '2023-06-01', 'content-type': 'application/json' },
      body: JSON.stringify({
        model: MODELO, max_tokens: 2000,
        tools: [h], tool_choice: { type: 'tool', name: h.name },
        messages: [{ role: 'user', content: [
          { type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: imagen } },
          { type: 'text', text: instrucciones(tipo, b.contexto) },
        ] }],
      }),
      signal: AbortSignal.timeout(25_000),
    });
  } catch (e) {
    console.error('Lectura con IA: sin respuesta', e);
    return json({ error: 'ia' }, 502);
  }
  if (!resp.ok) { console.error('Lectura con IA respondió', resp.status, (await resp.text()).slice(0, 500)); return json({ error: 'ia' }, 502); }
  const data = await resp.json();
  const resultado = data?.content?.find((c) => c.type === 'tool_use')?.input;
  if (!resultado || typeof resultado !== 'object') return json({ error: 'ia' }, 502);
  return json({ ok: true, resultado });
};
export const config = { path: '/api/prueba/leer' };
