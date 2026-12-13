// Pestañas accesibles: clic, flechas, Inicio y Fin. Sirve para cualquier
// [role="tablist"][data-pestanas] de la página (sectores de la demo, módulos del programa…).
function iniciar(lista: HTMLElement) {
  if (lista.dataset.listo) return;
  lista.dataset.listo = '1';
  const tabs = [...lista.querySelectorAll<HTMLElement>(':scope [role="tab"]')].filter((t) => t.closest('[role="tablist"]') === lista);
  const activar = (t: HTMLElement, foco = false) => {
    tabs.forEach((x) => {
      const si = x === t;
      x.setAttribute('aria-selected', String(si));
      x.tabIndex = si ? 0 : -1;
      const panel = document.getElementById(x.getAttribute('aria-controls')!);
      if (panel) panel.hidden = !si;
    });
    if (foco) t.focus();
    t.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  };
  tabs.forEach((t, i) => {
    t.addEventListener('click', () => activar(t));
    t.addEventListener('keydown', (e) => {
      const mover = ({ ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 } as Record<string, number>)[e.key];
      if (mover) { e.preventDefault(); activar(tabs[(i + mover + tabs.length) % tabs.length], true); }
      if (e.key === 'Home') { e.preventDefault(); activar(tabs[0], true); }
      if (e.key === 'End') { e.preventDefault(); activar(tabs[tabs.length - 1], true); }
    });
  });
}
document.querySelectorAll<HTMLElement>('[role="tablist"][data-pestanas]').forEach(iniciar);
