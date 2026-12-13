// Envía un evento a la analítica sin cookies (Umami o Plausible), si está activada en sitio.yaml.
// Ej.: medir('Descarga', { sector: 'restauracion', recurso: 'escandallo' })
type Datos = Record<string, string | number | boolean>;
declare global {
  interface Window {
    umami?: { track: (evento: string, datos?: Datos) => void };
    plausible?: (evento: string, opciones?: { props?: Datos }) => void;
  }
}
export function medir(evento: string, datos: Datos = {}) {
  const intentar = (n = 0) => {
    if (window.umami) return window.umami.track(evento, datos);
    if (window.plausible) return window.plausible(evento, { props: datos });
    if (n < 20) setTimeout(() => intentar(n + 1), 250); // el script de analítica carga en diferido
  };
  intentar();
}
