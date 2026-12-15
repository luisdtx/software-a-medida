// Preguntas frecuentes. Las marcadas con portada: true salen en la portada.
// Los precios y plazos salen del archivo de configuración.
import { sitio, precios } from '../config';

const e = precios.empresas, t = precios.trabajadores;
const sinPermanencia = !sitio.condiciones.permanencia;

export interface Pregunta { id: string; pregunta: string; respuesta: string; portada?: boolean; grupo: string }

export const preguntas: Pregunta[] = [
  {
    id: 'para-quien', grupo: 'El servicio', portada: true,
    pregunta: '¿Para quién es esto?',
    respuesta:
      'Para empresas y negocios de cualquier sector y tamaño que quieren controlar o entender mejor su trabajo: costes, ventas, stock, personal, flota, producción… Y también para trabajadores por cuenta ajena que saben que irían mejor con su propio programa: jefes de almacén, encargados, comerciales, administrativos, jefes de taller.',
  },
  {
    id: 'informatica', grupo: 'El servicio',
    pregunta: '¿Necesito saber informática?',
    respuesta:
      'No. Tú nos cuentas con tus palabras qué quieres saber o controlar, y nosotros nos encargamos de todo lo demás. Si sabes usar WhatsApp, sabes usar tu programa.',
  },
  {
    id: 'como-se-usa', grupo: 'El servicio',
    pregunta: '¿Cómo uso mi programa? ¿Tengo que instalar algo?',
    respuesta:
      'No hay que instalar nada. Tu programa es una aplicación web: entras desde el navegador del ordenador o desde el móvil, con tu usuario y contraseña, estés donde estés.',
  },
  {
    id: 'plantillas', grupo: 'El servicio', portada: true,
    pregunta: '¿Qué son las plantillas gratis?',
    respuesta:
      'Herramientas interactivas para tu sector (por ejemplo, el escandallo de platos o el control de mermas de un restaurante) que se abren en el navegador. Son la versión manual de lo que hace el programa: las usas gratis y, si un día quieres que se haga solo, nos mandas tu plantilla y cargamos tus datos en tu programa.',
  },
  {
    id: 'boceto', grupo: 'El servicio', portada: true,
    pregunta: '¿Puedo ver algo antes de pagar?',
    respuesta: [
      sitio.prueba.activa ? `Sí. Puedes probar gratis durante ${sitio.prueba.dias} días una versión básica del programa de tu sector, sin tarjeta y sin compromiso.` : 'Sí.',
      sitio.condiciones.boceto_gratis ? 'Y antes de que pagues nada por el tuyo, te enseñamos un boceto de cómo será. Si te convence, seguimos; si no, no pasa nada.' : '',
    ].join(' ').trim(),
  },
  {
    id: 'plazo', grupo: 'El servicio',
    pregunta: '¿Cuánto se tarda en tener el programa?',
    respuesta:
      'Depende de lo que necesites. Cuando te enseñamos el boceto te damos una fecha de entrega concreta para tu caso.',
  },
  {
    id: 'puesta', grupo: 'Precios y contratación',
    pregunta: '¿Qué incluye la puesta en marcha?',
    respuesta:
      `Todo lo necesario para que tu programa quede completo, tal y como lo quieres: entender tu idea, diseñarlo, crearlo, cargar tus datos iniciales y explicarte cómo se usa. Es un pago único: ${e.puesta.principal} ${e.puesta.ivaIncluido ? 'IVA incluido' : '+ IVA'} para empresas y ${t.puesta.principal} ${t.puesta.ivaIncluido ? 'IVA incluido' : '+ IVA'} para el programa de un trabajador.`,
  },
  {
    id: 'cuota', grupo: 'Precios y contratación',
    pregunta: '¿Qué incluye la cuota mensual?',
    respuesta:
      `${sitio.precios.cuota_incluye.join('. ')}. Son ${e.cuota.principal}/mes ${e.cuota.ivaIncluido ? 'IVA incluido' : '+ IVA'} para empresas y ${t.cuota.principal}/mes ${t.cuota.ivaIncluido ? 'IVA incluido' : '+ IVA'} para el programa de un trabajador.`,
  },
  {
    id: 'por-que-barato', grupo: 'Precios y contratación', portada: true,
    pregunta: '¿Por qué es tan barato? ¿Dónde está la trampa?',
    respuesta:
      'No hay trampa: cuesta menos porque lo hacemos de otra manera. Programamos con herramientas de inteligencia artificial, que hacen en días lo que antes llevaba meses a un equipo; las cuentas que son iguales en todos los negocios ya están hechas y probadas; no tenemos comerciales, oficinas ni inversores que pagar; y la nube nos cuesta céntimos por cliente. Además, en un solo programa tienes lo que otros venden en varias suscripciones.'
      + (sitio.prueba.activa ? ` Y no tienes que fiarte: lo pruebas ${sitio.prueba.dias} días gratis${sinPermanencia ? ' y, si contratas, no hay permanencia' : ''}.` : ''),
  },
  {
    id: 'ampliaciones', grupo: 'Precios y contratación', portada: true,
    pregunta: '¿Y si más adelante quiero añadir cosas?',
    respuesta:
      `Tu programa crece cuando tú quieras. Los ajustes y mejoras del día a día (un dato nuevo, otro informe, cambiar una pantalla) van incluidos en la cuota. ${sitio.precios.ampliaciones}`,
  },
  {
    id: 'permanencia', grupo: 'Precios y contratación',
    pregunta: '¿Hay permanencia?',
    respuesta: sinPermanencia
      ? `No. ${sitio.condiciones.baja}`
      : 'Consulta las condiciones de contratación.',
  },
  {
    id: 'baja', grupo: 'Precios y contratación',
    pregunta: '¿Qué pasa con mis datos si me doy de baja?',
    respuesta:
      `Tus datos son tuyos. Puedes descargarlos en Excel cuando quieras, también antes de irte. Tras la baja los conservamos ${sitio.condiciones.dias_borrado_tras_baja} días por si cambias de idea y después se borran.`,
  },
  {
    id: 'impuestos', grupo: 'Qué hace y qué no', portada: true,
    pregunta: '¿Sirve para hacer los impuestos o la contabilidad oficial?',
    respuesta:
      'No. Tu programa es una herramienta interna de gestión y análisis: no presenta impuestos ni hace trámites con Hacienda, la Seguridad Social u otros organismos, y no sustituye a tu gestoría ni a tu programa de facturación. Convive con ellos: tu gestoría sigue con lo suyo y tú tienes, por fin, tus números claros.',
  },
  {
    id: 'datos', grupo: 'Qué hace y qué no', portada: true,
    pregunta: '¿Dónde se guardan mis datos?',
    respuesta:
      'En la nube, en servidores de la Unión Europea y con copias de seguridad automáticas. Tu programa lo usáis tú y las personas a las que des acceso; nosotros solo entramos cuando hace falta para mantenerlo o mejorarlo. Nunca usamos tus datos para nada más.',
  },
  {
    id: 'trabajador', grupo: 'Para trabajadores',
    pregunta: '¿Lo puedo contratar yo como trabajador?',
    respuesta:
      'El programa lo contrata tu empresa, o tú si eres autónomo. Así puede usar sin problemas los datos de la empresa (clientes, ventas, personal…). Lo que sí puedes hacer tú, gratis y sin pedir permiso a nadie, es usar las plantillas, la demo y la prueba, y enseñarle a tu empresa lo que has conseguido.',
  },
  {
    id: 'espana', grupo: 'El servicio', portada: true,
    pregunta: '¿Trabajáis en toda España?',
    respuesta:
      `Sí. Somos de ${sitio.marca.origen}, pero todo el servicio es 100 % online: nos cuentas tu idea, te enseñamos el boceto y usas tu programa desde cualquier lugar.`,
  },
];
