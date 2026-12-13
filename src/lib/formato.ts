// Formatos de números en castellano (1.234,5 €)
const nf = (dec = 0) => new Intl.NumberFormat('es-ES', { minimumFractionDigits: dec, maximumFractionDigits: dec, useGrouping: true });
// es-ES no separa los miles en números de 4 cifras; lo forzamos para que se lea mejor (4.250 €)
const agrupar = (n: number, dec = 0) => {
  const s = nf(dec).format(Math.abs(n));
  const [ent, frac] = s.split(',');
  const entero = ent.replace(/\./g, '').replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return (n < 0 ? '−' : '') + entero + (frac ? ',' + frac : '');
};
export const num = (n: number, dec = 0) => agrupar(n, dec);
export const eur = (n: number, dec = 0) => `${agrupar(n, dec)} €`;
export const pct = (n: number, dec = 0) => `${agrupar(n, dec)} %`;
export type Formato = 'eur' | 'eur2' | 'pct' | 'num' | 'num1' | 'h' | 'dias' | 'eurh' | 'eurkm' | 'min' | 'h1';
export function formatear(n: number, f: Formato = 'num') {
  switch (f) {
    case 'eur': return eur(n);
    case 'eur2': return eur(n, 2);
    case 'pct': return pct(n, n % 1 ? 1 : 0);
    case 'num1': return num(n, 1);
    case 'h': return `${num(n)} h`;
    case 'dias': return `${num(n)} días`;
    case 'eurh': return `${num(n)} €/h`;
    case 'eurkm': return `${num(n, 2)} €/km`;
    case 'min': return `${num(n)} min`;
    case 'h1': return `${num(n, 1)} h`;
    default: return num(n);
  }
}
