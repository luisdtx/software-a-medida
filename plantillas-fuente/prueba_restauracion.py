"""Programa de prueba de restauración (versión básica de 7 días).

Genera:
  · public/prueba/restauracion/index.html  → modo "servidor": exige el enlace personal del email,
    los días y los datos los controla el servidor (netlify/functions/prueba-*.mjs).
  · ../vista-previa/prueba-restauracion.html (fuera de la web) → modo "local", solo para enseñarlo.
"""
import sys
from pathlib import Path
from comun import BASE_CSS, EXTRA_CSS

RAIZ = Path(__file__).parent.parent

CSS = r"""
.cab-der{display:flex;flex-wrap:wrap;gap:8px;align-items:center;padding-bottom:14px}
.dias{display:inline-flex;align-items:center;gap:8px;background:var(--naranja);color:var(--tinta);font-weight:700;border-radius:99px;padding:6px 12px;font-size:.9rem}
.estado-guardado{font-size:.84rem;color:var(--cab-suave);min-width:80px}
.prueba-in strong{font-weight:700}
.bloque h2{font-size:1.3rem;margin:0 0 4px}
.dos-col > .bloque + .bloque{margin-top:0}
.dos-col + .bloque,.bloque + .dos-col{margin-top:20px}
.alta-pie{display:flex;flex-wrap:wrap;gap:10px 18px;align-items:center;justify-content:flex-end;margin-top:14px}
.alta-pie p{margin:0;color:var(--gris);font-weight:600}
.alta .grid-campos{grid-template-columns:repeat(auto-fit,minmax(140px,1fr))}
.cab-tabla{display:flex;flex-wrap:wrap;gap:10px 20px;align-items:center;justify-content:space-between;margin-bottom:12px}
.cab-tabla h2{margin:0}
.filtro{display:flex;align-items:center;gap:8px;color:var(--gris);font-size:.92rem}
.platos{grid-template-columns:260px minmax(0,1fr)}
@media (max-width:820px){.platos{grid-template-columns:minmax(0,1fr)}}
.progreso{position:relative;height:26px;background:var(--sel);border-radius:6px;overflow:hidden;margin:14px 0 6px}
.progreso .hecho{height:100%;background:var(--margen)}
.progreso .hecho.corto{background:var(--naranja)}
.progreso .meta{position:absolute;top:-4px;bottom:-4px;width:3px;background:var(--tinta)}
.progreso-pie{display:flex;justify-content:space-between;font-size:.86rem;color:var(--gris)}
.cifras-2{grid-template-columns:1fr 1fr}
.cifras-2 div:nth-child(3){padding-left:0;border-left:0}
.cifras-2 div:nth-child(n+3){border-top:1px solid var(--linea)}
.avisos-lista{list-style:none;margin:0;padding:0}
.avisos-lista li{display:flex;gap:10px;align-items:flex-start;padding:10px 0;border-top:1px solid var(--linea-suave)}
.avisos-lista li:first-child{border-top:0}
.avisos-lista .punto{margin-top:7px}
.avisos-lista a{color:var(--tinta);text-decoration-color:var(--naranja);text-decoration-thickness:2px;text-underline-offset:3px}
.pantalla{max-width:620px;margin:40px auto;background:var(--papel);border:1px solid var(--linea);border-radius:var(--radio);padding:28px}
.pantalla h2{font-size:1.6rem;letter-spacing:-.03em;margin:0 0 10px;line-height:1.15}
.pantalla p{color:var(--gris)}
.pantalla form{display:flex;flex-wrap:wrap;gap:10px;margin-top:16px}
.pantalla input{flex:1 1 220px}
.pantalla .btns{display:flex;flex-wrap:wrap;gap:10px;margin-top:18px}
.btn-sec{display:inline-flex;align-items:center;background:var(--papel);border:2px solid var(--tinta);color:var(--tinta);border-radius:12px;padding:8px 14px;font-weight:600;text-decoration:none;cursor:pointer}
.oculto{display:none !important}
.cuadrante td{padding:5px 4px}
.cuadrante input.turno{width:100%;min-width:100px;font-size:.86rem;padding:6px 5px}
.cuadrante input.turno.error{border-color:var(--coste);background:var(--coste-suave)}
.grafico-dias{width:100%;height:auto;display:block}
.grafico-dias text{font-family:var(--fuente);fill:var(--gris);font-size:11px}
.solo-lectura .campo,.solo-lectura button.btn,.solo-lectura .btn-linea,.solo-lectura .quitar{pointer-events:none;opacity:.55}
@media print{.dias,.estado-guardado,.cab-der{display:none !important}}

/* ===== Ventana de programa, igual que la demo de la web ===== */
body{background:#FAF7F2}
.pagina{max-width:1280px;margin:0 auto;padding:20px}
.app{background:#fff;border:1px solid var(--linea);border-radius:20px;overflow:hidden;box-shadow:0 1px 0 rgb(23 20 15 / .04),0 12px 40px -12px rgb(23 20 15 / .18)}
.topbar{display:flex;align-items:center;gap:12px;height:56px;border-bottom:1px solid var(--linea);padding:0 16px;background:#fff}
.tb-marca{display:flex;align-items:center;gap:8px;min-width:0;width:12.25rem;flex:none;font-weight:600;font-size:.875rem}
.tb-marca img{width:26px;height:26px;border-radius:6px;flex:none}
.tb-marca span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.tb-der{margin-left:auto;display:flex;gap:8px;align-items:center;min-width:0}
.pill-prueba{border-radius:99px;border:1px solid rgb(242 84 13 / .35);background:#FFF6F0;color:#B93A06;padding:4px 10px;font-size:.75rem;font-weight:600;white-space:nowrap}
#guardado{font-size:.78rem;color:var(--gris);white-space:nowrap}
.tb-btn{display:inline-flex;align-items:center;gap:6px;height:36px;border:1px solid var(--linea);border-radius:8px;padding:0 12px;font-size:.82rem;font-weight:500;background:#fff;color:var(--tinta);cursor:pointer}
.tb-btn:hover{border-color:var(--tinta)}
.tb-btn svg{width:16px;height:16px;color:var(--gris)}
.avatar{width:36px;height:36px;border-radius:99px;background:var(--tinta);color:#FAF7F2;display:grid;place-items:center;font-size:.72rem;font-weight:700;flex:none}
.app-cuerpo{display:grid;grid-template-columns:13.75rem minmax(0,1fr)}
.lateral{background:#FBF9F6;border-right:1px solid var(--linea);padding:16px 12px}
.lat-tit{padding:0 12px 8px;font-size:.7rem;font-weight:600;text-transform:uppercase;letter-spacing:.06em;color:var(--gris);margin:0}
.lat-mods{display:flex;flex-direction:column;gap:4px;padding:0;margin:0;max-width:none;overflow:visible}
.lateral .pestana{display:flex;align-items:center;gap:10px;min-height:40px;border-radius:8px;padding:0 12px;text-align:left;font-size:.86rem;font-weight:500;color:var(--gris);border:0;background:none;white-space:nowrap}
.lateral .pestana:hover{background:#fff;color:var(--tinta)}
.lateral .pestana[aria-selected="true"]{background:#fff;color:var(--tinta);font-weight:600;box-shadow:0 0 0 1px var(--linea);border-bottom:0}
.lateral .pestana.venta[aria-selected="false"]{color:#B93A06}
.lateral svg{width:16px;height:16px;flex:none}
.lat-mas{list-style:none;margin:0;padding:0}
.lat-mas li{display:flex;align-items:center;gap:10px;min-height:36px;padding:0 12px;font-size:.84rem;color:var(--gris)}
.lat-mas svg{opacity:.7}
.lat-anadir{display:flex;align-items:center;gap:10px;min-height:40px;border:1px dashed rgb(185 58 6 / .6);border-radius:8px;padding:0 12px;font-size:.86rem;font-weight:600;color:#B93A06;text-decoration:none;margin-top:12px}
.lat-anadir:hover{background:#fff}
.lat-prueba{margin-top:20px;padding:12px;border-radius:10px;background:#fff;border:1px solid var(--linea);font-size:.8rem;color:var(--gris);line-height:1.45}
.lat-prueba strong{color:var(--tinta)}
.lat-prueba a{color:var(--tinta);font-weight:600;text-decoration-color:var(--naranja);text-decoration-thickness:2px;text-underline-offset:3px}
.contenido{background:#FDFCFA;padding:24px;min-width:0;max-width:none;margin:0}
.vista-cab{margin-bottom:18px}
.miga{display:flex;align-items:center;gap:4px;font-size:.78rem;color:var(--gris);margin:0}
.miga svg{width:12px;height:12px}
.vista-tit{font-size:1.25rem;font-weight:700;letter-spacing:-.02em;margin:4px 0 0;line-height:1.2}
.vista-meta{font-size:.8rem;color:var(--gris);margin:4px 0 0}
/* Pregunta y respuesta */
.pregunta{border:1px solid rgb(242 84 13 / .3);background:#FFF6F0;border-radius:12px;padding:20px;margin:0 0 16px}
.preg-etq{display:flex;gap:6px;align-items:center;font-size:.78rem;font-weight:600;color:#B93A06;margin:0}
.preg-etq svg{width:16px;height:16px}
.preg-tit{font-size:1.125rem;font-weight:700;margin:4px 0 0;letter-spacing:-.01em}
.preg-resp{font-size:.94rem;margin:8px 0 0;line-height:1.6;max-width:none}
.preg-resp a{color:var(--tinta);text-decoration-color:var(--naranja);text-decoration-thickness:2px}
.pregunta .progreso{background:#fff;border:1px solid rgb(242 84 13 / .2)}
/* Indicadores */
.kpis,.cifras{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px;border:0;margin:0 0 16px}
.kpi,.cifras > div,.cifras > div + div{background:#fff;border:1px solid var(--linea);border-radius:12px;padding:14px 16px}
.kpi-etq,.cifras span{font-size:.82rem;color:var(--gris);margin:0;display:block}
.kpi-val,.cifras strong{font-size:1.55rem;font-weight:600;letter-spacing:-.02em;margin:4px 0 0;line-height:1.15;display:block}
.kpi-per{font-size:.78rem;color:var(--gris);margin:6px 0 0}
/* Bloques */
.bloques{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px}
.caja,.bloque{background:#fff;border:1px solid var(--linea);border-radius:12px;padding:20px;min-width:0}
.bloque + .bloque,.dos-col + .bloque,.bloque + .dos-col,.alta + .bloque,.alta + .dos-col{margin-top:16px}
.dos-col{gap:16px}
.caja.completo{grid-column:1/-1}
.caja-cab{display:flex;justify-content:space-between;align-items:baseline;gap:12px}
.caja-tit,.bloque h2,.cab-tabla h2{font-size:.875rem;font-weight:600;margin:0;letter-spacing:0}
.bloque > p.intro{font-size:.84rem;margin:4px 0 14px}
.caja-nota{font-size:.75rem;color:var(--gris);margin:0}
#grafico-ventas{margin-top:12px}
/* Avisos como en la demo */
.avisos-lista{list-style:none;margin:12px 0 0;padding:0}
.avisos-lista li{display:flex;gap:12px;padding:10px 0;border-top:1px solid rgb(229 221 209 / .8)}
.avisos-lista li:first-child{border-top:0;padding-top:0}
.av-ico{width:28px;height:28px;border-radius:8px;display:grid;place-items:center;flex:none;margin-top:2px}
.av-ico svg{width:16px;height:16px}
.av-alto{background:#FBEAE8;color:#B3261E}.av-medio{background:#FDF2DC;color:#8A5300}.av-ok{background:#E6F2EA;color:#1D6B3A}
.av-tit{font-size:.86rem;font-weight:600;margin:0;line-height:1.35}
.av-tit a{font-weight:500;color:var(--gris);margin-left:4px}
.av-det{font-size:.8rem;color:var(--gris);margin:2px 0 0;line-height:1.35}
.sr-only{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)}
/* Tablas como en la demo */
.tabla-demo,.tabla,.tabla-lineas{width:100%;border-collapse:collapse;font-size:.875rem}
.tabla-demo{margin-top:12px}
.tabla-demo th,.tabla th,.tabla-lineas th{font-size:.78rem;color:var(--gris);font-weight:500;text-align:left;padding:0 12px 8px 0;border-bottom:1px solid var(--linea);white-space:nowrap}
.tabla-demo td{padding:10px 12px 10px 0;border-bottom:1px solid rgb(229 221 209 / .7);white-space:nowrap}
.tabla-demo tr:last-child td{border-bottom:0}
.tabla-demo td:first-child{font-weight:600}
.tabla td,.tabla-lineas td{border-top:0;border-bottom:1px solid rgb(229 221 209 / .7)}
.dcha{text-align:right !important}
.estado{display:inline-flex;align-items:center;gap:6px;border-radius:99px;padding:2px 8px;font-size:.75rem;font-weight:600;white-space:nowrap}
.estado i{width:6px;height:6px;border-radius:99px;background:currentColor}
.e-ok{background:#E6F2EA;color:#1D6B3A}.e-medio{background:#FDF2DC;color:#8A5300}.e-alto{background:#FBEAE8;color:#B3261E}
/* Campos y botones como en la web */
.campo{border:2px solid var(--linea);border-radius:12px;min-height:44px;padding:8px 12px}
.campo:hover{border-color:rgb(23 20 15 / .3)}
.campo:focus{border-color:var(--tinta);outline:none}
.tabla .campo,.tabla-lineas .campo,.cuadrante .campo{min-height:38px;border-radius:10px;padding:6px 10px}
.btn{border-radius:12px;min-height:44px;padding:0 18px}
.btn-linea{border-radius:12px}
/* Ficha de plato dentro del programa */
.lista,.ficha{border-radius:12px}
.aviso{border-radius:12px;margin-bottom:16px}
/* Pantallas de acceso */
.pantallas .pantalla{border-radius:20px;box-shadow:0 1px 0 rgb(23 20 15 / .04),0 12px 40px -12px rgb(23 20 15 / .18)}
.pagina > footer{padding:18px 4px 0;margin:0;max-width:none}
.pantalla p a{color:var(--tinta);font-weight:600;text-decoration-color:var(--naranja);text-decoration-thickness:2px;text-underline-offset:3px}
.pantalla a.btn{text-decoration:none;display:inline-flex;align-items:center}
/* Móvil */
@media (max-width:1024px){
  .app-cuerpo{grid-template-columns:minmax(0,1fr)}
  .lateral{border-right:0;border-bottom:1px solid var(--linea);padding:8px 12px}
  .lateral > .lat-tit,.lat-extra{display:none}
  .lat-mods{flex-direction:row;overflow-x:auto;scrollbar-width:none}
  .lat-mods::-webkit-scrollbar{display:none}
  .lateral .pestana{flex:none;min-height:44px}
}
@media (max-width:820px){
  .kpis,.cifras{grid-template-columns:repeat(2,minmax(0,1fr))}
  .bloques{grid-template-columns:minmax(0,1fr)}
  .tb-marca{width:auto;flex:1 1 0;min-width:0}
  .tb-der{flex:none}
  .tb-btn span,#guardado,.avatar{display:none}
  .tb-btn{padding:0 9px}
  .pill-prueba{font-size:.7rem;padding:3px 8px}
}
@media (max-width:520px){
  .pagina{padding:8px}
  .contenido{padding:14px}
  .app{border-radius:14px}
  .kpi-val,.cifras strong{font-size:1.25rem}
}
@media print{.topbar,.lateral,.pagina > footer{display:none !important}.app{border:0;box-shadow:none}.app-cuerpo{display:block}}
"""

HTML = r"""<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>Tu programa de restauración (prueba) · Software a Medida</title>
<style>
__CSS__
</style>
</head>
<body>
<div class="pagina">
<div class="app oculto" id="app-shell">
  <div class="topbar">
    <div class="tb-marca"><img src="/marca/icono.svg" alt="" width="26" height="26"><span id="titulo">Tu restaurante</span></div>
    <div class="tb-der">
      <span class="pill-prueba" id="dias"></span>
      <span id="guardado" aria-live="polite"></span>
      <button class="tb-btn" id="descargar" type="button"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 15V3" /> <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" /> <path d="m7 10 5 5 5-5" /></svg><span>Descargar mis datos</span></button>
      <span class="avatar" aria-hidden="true">TU</span>
    </div>
  </div>
  <div class="app-cuerpo">
    <aside class="lateral">
      <p class="lat-tit">Módulos</p>
      <nav class="lat-mods" role="tablist" aria-label="Módulos del programa" id="nav">
        <button class="pestana" role="tab" data-ir="inicio" aria-selected="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect width="7" height="9" x="3" y="3" rx="1" /> <rect width="7" height="5" x="14" y="3" rx="1" /> <rect width="7" height="9" x="14" y="12" rx="1" /> <rect width="7" height="5" x="3" y="16" rx="1" /></svg>Inicio</button>
        <button class="pestana" role="tab" data-ir="ventas" aria-selected="false"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 21v-6" /> <path d="M12 21V3" /> <path d="M19 21V9" /></svg>Ventas</button>
        <button class="pestana" role="tab" data-ir="carta" aria-selected="false"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 11v5" /> <path d="M14 11v5" /> <path d="M6 12.65c0-.457-.316-.844-.727-1.041A4 4 0 0 1 7.52 4.034a1.53 1.53 0 0 0 1.367-.547 4 4 0 0 1 6.225 0 1.53 1.53 0 0 0 1.367.547 4 4 0 0 1 2.248 7.575c-.411.197-.727.584-.727 1.04V19a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2z" /> <path d="M6 16h12" /></svg>Escandallo</button>
        <button class="pestana" role="tab" data-ir="ingredientes" aria-selected="false"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 21.73a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73z" /> <path d="M12 22V12" /> <polyline points="3.29 7 12 12 20.71 7" /> <path d="m7.5 4.27 9 5.15" /></svg>Ingredientes</button>
        <button class="pestana" role="tab" data-ir="mermas" aria-selected="false"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 11v6" /> <path d="M14 11v6" /> <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6" /> <path d="M3 6h18" /> <path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" /></svg>Mermas</button>
        <button class="pestana" role="tab" data-ir="equipo" aria-selected="false"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" /> <path d="M16 3.128a4 4 0 0 1 0 7.744" /> <path d="M22 21v-2a4 4 0 0 0-3-3.87" /> <circle cx="9" cy="7" r="4" /></svg>Equipo y turnos</button>
        <button class="pestana" role="tab" data-ir="gastos" aria-selected="false"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 5H3" /> <path d="M12 19H3" /> <path d="M14 3v4" /> <path d="M16 17v4" /> <path d="M21 12h-9" /> <path d="M21 19h-5" /> <path d="M21 5h-7" /> <path d="M8 10v4" /> <path d="M8 12H3" /></svg>Gastos y ajustes</button>
        <button class="pestana venta" role="tab" data-ir="medida" aria-selected="false"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11.017 2.814a1 1 0 0 1 1.966 0l1.051 5.558a2 2 0 0 0 1.594 1.594l5.558 1.051a1 1 0 0 1 0 1.966l-5.558 1.051a2 2 0 0 0-1.594 1.594l-1.051 5.558a1 1 0 0 1-1.966 0l-1.051-5.558a2 2 0 0 0-1.594-1.594l-5.558-1.051a1 1 0 0 1 0-1.966l5.558-1.051a2 2 0 0 0 1.594-1.594z" /> <path d="M20 2v4" /> <path d="M22 4h-4" /> <circle cx="4" cy="20" r="2" /></svg>Tu programa a medida</button>
      </nav>
      <div class="lat-extra">
        <p class="lat-tit" style="margin-top:22px">Más módulos que puedes pedir</p>
        <ul class="lat-mas">
        <li><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m2.05 2.05 1.099-.028a1 1 0 0 1 1.008.815l2.69 14.347A1 1 0 0 0 7.83 18H18" /> <path d="M4.563 5h16.435a1 1 0 0 1 .981 1.204l-1.026 6.226A2 2 0 0 1 18.962 14H6.25" /> <circle cx="18" cy="20" r="2" /> <circle cx="8" cy="20" r="2" /></svg>Compras y proveedores</li>
        <li><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 2v3" /> <path d="M16 2v3" /> <rect x="3" y="3" width="18" height="18" rx="2" /> <path d="M3 9h18" /> <path d="m9 15 2 2 4-4" /></svg>Reservas y ocupación</li>
        <li><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 21V10a1 1 0 0 0-1-1H7a1 1 0 0 0-1 1v11" /> <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V8a2 2 0 0 1 1.132-1.803l7.95-3.974a2 2 0 0 1 1.837 0l7.948 3.974A2 2 0 0 1 22 8z" /> <path d="M6 13h12" /> <path d="M6 17h12" /></svg>Inventario de almacén</li>
        <li><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect width="20" height="12" x="2" y="6" rx="2" /> <circle cx="12" cy="12" r="2" /> <path d="M6 12h.01M18 12h.01" /></svg>Caja y tesorería</li>
        </ul>
        <a class="lat-anadir" href="/contacto/?tipo=empresa&amp;sector=restauracion"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10" /> <path d="M8 12h8" /> <path d="M12 8v8" /></svg>Añadir más módulos</a>
        <div class="lat-prueba" id="franja"><span id="franja-texto"></span> Es una versión básica: el tuyo se hace a tu manera y con todo lo que necesites. <a href="#" data-ir-link="medida">Ver qué cambia</a></div>
      </div>
    </aside>
    <main class="contenido" id="app">

  <div class="aviso oculto" id="aviso-ejemplo">
    <p>Tu programa viene con datos de ejemplo de un bar para que veas cómo funciona. Cuando quieras, bórralos y empieza con los tuyos.</p>
    <button class="btn" id="empezar" type="button">Empezar con mis datos</button>
  </div>

  <!-- INICIO -->
  <section class="vista" data-vista="inicio" hidden>
    <div class="vista-cab"><p class="miga">Restauración<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 18 6-6-6-6" /></svg>Inicio</p><h2 class="vista-tit">Cómo va el mes</h2><p class="vista-meta">Se actualiza solo con lo que apuntas en cada módulo.</p></div>
    <div class="pregunta" id="hero-inicio" aria-live="polite"></div>
    <div class="kpis" id="cifras-inicio"></div>
    <div class="bloques">
      <div class="caja completo"><p class="caja-tit">Ventas de cada día este mes</p><div id="grafico-ventas"></div></div>
      <div class="caja"><div class="caja-cab"><p class="caja-tit">Avisos</p><p class="caja-nota" id="avisos-n"></p></div><ul class="avisos-lista" id="avisos"></ul></div>
      <div class="caja"><p class="caja-tit">Los platos que menos te dejan</p><div id="peores-platos"></div></div>
    </div>
  </section>

  <!-- VENTAS -->
  <section class="vista" data-vista="ventas" hidden>
    <div class="vista-cab"><p class="miga">Restauración<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 18 6-6-6-6" /></svg>Ventas</p><h2 class="vista-tit">Ventas por día</h2><p class="vista-meta">El total de cada día, con IVA.</p></div>
    <form class="bloque alta" id="f-venta" autocomplete="off">
      <h2>Apuntar la venta del día</h2>
      <p class="intro">El total de la caja de hoy, con IVA. Si ya habías apuntado ese día, se suma.</p>
      <div class="grid-campos">
        <div><label for="v-fecha">Fecha</label><input class="campo" type="date" id="v-fecha" required></div>
        <div><label for="v-importe">Total vendido con IVA (€)</label><input class="campo dcha num" id="v-importe" inputmode="decimal" placeholder="0,00" required></div>
        <div><label for="v-clientes">Clientes (opcional)</label><input class="campo dcha num" id="v-clientes" inputmode="numeric" placeholder="0"></div>
      </div>
      <div class="alta-pie"><p id="v-msg" aria-live="polite"></p><button class="btn" type="submit">Apuntar venta</button></div>
    </form>
    <div class="bloque">
      <div class="cab-tabla"><h2>Ventas del mes</h2><label class="filtro">Mes <input class="campo" type="month" id="v-mes"></label></div>
      <div class="cifras" id="cifras-ventas" style="margin-bottom:16px"></div>
      <div class="scroll"><table class="tabla" style="min-width:520px">
        <thead><tr><th>Día</th><th class="dcha">Vendido con IVA</th><th class="dcha">Clientes</th><th class="dcha">Gasto medio</th><th></th></tr></thead>
        <tbody id="cuerpo-ventas"></tbody>
      </table></div>
    </div>
  </section>

  <!-- CARTA -->
  <section class="vista" data-vista="carta" hidden>
    <div class="vista-cab"><p class="miga">Restauración<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 18 6-6-6-6" /></svg>Escandallo</p><h2 class="vista-tit">Escandallo de la carta</h2><p class="vista-meta">Coste y margen de cada plato con los precios de tus ingredientes.</p></div>
    <div class="platos">
      <nav class="lista" aria-label="Lista de platos"><h2>Tu carta</h2><ul id="lista-platos"></ul>
        <button class="btn-linea" id="nuevo-plato" type="button">+ Añadir plato</button></nav>
      <article class="ficha" id="ficha-plato"></article>
    </div>
  </section>

  <!-- INGREDIENTES -->
  <section class="vista" data-vista="ingredientes" hidden>
    <div class="vista-cab"><p class="miga">Restauración<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 18 6-6-6-6" /></svg>Ingredientes</p><h2 class="vista-tit">Ingredientes y precios</h2><p class="vista-meta">Si cambias un precio, se recalculan todos los platos que lo llevan.</p></div>
    <div class="bloque">
      <h2>Ingredientes y precios de compra</h2>
      <p class="intro">Lo que pagas al proveedor, sin IVA, y lo que se pierde al limpiar. Si cambias un precio, se recalculan todos los platos que lo llevan.</p>
      <div class="scroll"><table class="tabla" style="min-width:760px">
        <thead><tr><th>Ingrediente</th><th>Se compra por</th><th class="dcha">Cantidad del paquete</th><th class="dcha">Precio del paquete (€)</th><th class="dcha">Merma (%)</th><th class="dcha">Coste real</th><th>En platos</th><th></th></tr></thead>
        <tbody id="cuerpo-ing"></tbody>
      </table></div>
      <button class="btn-linea" id="nuevo-ing" type="button" style="margin-top:10px">+ Añadir ingrediente</button>
      <p class="nota" id="msg-ing" aria-live="polite"></p>
    </div>
  </section>

  <!-- MERMAS -->
  <section class="vista" data-vista="mermas" hidden>
    <div class="vista-cab"><p class="miga">Restauración<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 18 6-6-6-6" /></svg>Mermas</p><h2 class="vista-tit">Mermas</h2><p class="vista-meta">Lo que se tira, en euros y por motivo.</p></div>
    <form class="bloque alta" id="f-merma" autocomplete="off">
      <h2>Apuntar lo que se tira</h2>
      <div class="grid-campos">
        <div><label for="m-fecha">Fecha</label><input class="campo" type="date" id="m-fecha" required></div>
        <div><label for="m-producto">Producto</label><input class="campo" id="m-producto" list="m-productos" placeholder="Ej. Pan de bocadillo" required></div>
        <div><label for="m-cantidad">Cantidad</label><input class="campo dcha num" id="m-cantidad" inputmode="decimal" required></div>
        <div><label for="m-unidad">Unidad</label><select class="campo" id="m-unidad"><option value="ud">unidades</option><option value="kg">kg</option><option value="l">litros</option><option value="rac">raciones</option></select></div>
        <div><label for="m-coste">Coste por unidad (€)</label><input class="campo dcha num" id="m-coste" inputmode="decimal" required></div>
        <div><label for="m-motivo">Motivo</label><select class="campo" id="m-motivo"></select></div>
      </div>
      <datalist id="m-productos"></datalist>
      <div class="alta-pie"><p id="m-msg" aria-live="polite"></p><button class="btn" type="submit">Apuntar merma</button></div>
    </form>
    <div class="dos-col">
      <div class="bloque"><div class="cab-tabla"><h2>Mermas del mes</h2><label class="filtro">Mes <input class="campo" type="month" id="m-mes"></label></div>
        <div class="scroll"><table class="tabla" style="min-width:420px"><thead><tr><th>Fecha</th><th>Producto</th><th>Motivo</th><th class="dcha">Perdido</th><th></th></tr></thead><tbody id="cuerpo-mermas"></tbody></table></div></div>
      <div class="bloque" style="margin-top:0"><h2>Por motivo</h2><div class="barras" id="mermas-motivo"></div></div>
    </div>
  </section>

  <!-- EQUIPO -->
  <section class="vista" data-vista="equipo" hidden>
    <div class="vista-cab"><p class="miga">Restauración<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 18 6-6-6-6" /></svg>Equipo y turnos</p><h2 class="vista-tit">Equipo y cuadrante</h2><p class="vista-meta">Lo que te cuesta cada persona y los turnos de la semana.</p></div>
    <div class="bloque">
      <h2>Tu equipo</h2>
      <p class="intro">El coste de cada persona entra solo en tus gastos del mes y en el punto de equilibrio.</p>
      <div class="scroll"><table class="tabla" style="min-width:780px">
        <thead><tr><th>Nombre</th><th>Puesto</th><th class="dcha">Bruto al mes (€)</th><th class="dcha">Pagas</th><th class="dcha">Horas/semana</th><th class="dcha">Te cuesta al mes</th><th></th></tr></thead>
        <tbody id="cuerpo-emp"></tbody>
        <tfoot><tr><td colspan="5">Total al mes</td><td class="dcha num" id="total-emp"></td><td></td></tr></tfoot>
      </table></div>
      <button class="btn-linea" id="nuevo-emp" type="button" style="margin-top:10px">+ Añadir persona</button>
    </div>
    <div class="bloque">
      <h2>Cuadrante de la semana</h2>
      <p class="intro">Turnos como <strong>10-16</strong> o partidos <strong>10-14/20-24</strong>. En blanco, día libre.</p>
      <div class="scroll"><table class="tabla cuadrante" style="min-width:900px">
        <thead><tr><th>Persona</th><th>Lunes</th><th>Martes</th><th>Miércoles</th><th>Jueves</th><th>Viernes</th><th>Sábado</th><th>Domingo</th><th class="dcha">Horas</th><th class="dcha">Contrato</th></tr></thead>
        <tbody id="cuerpo-cuad"></tbody>
      </table></div>
      <p class="legal">El cuadrante sirve para organizarte. No sustituye al registro de jornada obligatorio ni a las nóminas.</p>
    </div>
  </section>

  <!-- GASTOS Y AJUSTES -->
  <section class="vista" data-vista="gastos" hidden>
    <div class="vista-cab"><p class="miga">Restauración<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 18 6-6-6-6" /></svg>Gastos y ajustes</p><h2 class="vista-tit">Gastos fijos y ajustes</h2><p class="vista-meta">Lo que pagas cada mes y cómo trabaja tu local.</p></div>
    <div class="dos-col">
      <div class="bloque">
        <h2>Gastos fijos de cada mes</h2>
        <p class="intro">Sin los sueldos: esos salen solos de “Equipo”.</p>
        <table class="tabla"><thead><tr><th>Gasto</th><th class="dcha">€ al mes</th><th></th></tr></thead><tbody id="cuerpo-fijos"></tbody>
          <tfoot><tr><td>Total (sin sueldos)</td><td class="dcha num" id="total-fijos"></td><td></td></tr></tfoot></table>
        <button class="btn-linea" id="nuevo-fijo" type="button" style="margin-top:10px">+ Añadir gasto</button>
      </div>
      <div class="bloque" style="margin-top:0">
        <h2>Ajustes del local</h2>
        <div class="grid-campos" style="grid-template-columns:1fr 1fr">
          <div><label for="a-negocio">Nombre del local</label><input class="campo" id="a-negocio" data-a="negocio"></div>
          <div><label for="a-iva">IVA que cobras (%)</label><input class="campo dcha num" id="a-iva" data-a="iva" inputmode="decimal"></div>
          <div><label for="a-objetivo">Coste de ingredientes máximo (%)</label><input class="campo dcha num" id="a-objetivo" data-a="objetivo" inputmode="decimal"></div>
          <div><label for="a-otros">Otros gastos que suben con las ventas (%)</label><input class="campo dcha num" id="a-otros" data-a="otros" inputmode="decimal"></div>
          <div><label for="a-dias">Días que abres al mes</label><input class="campo dcha num" id="a-dias" data-a="dias" inputmode="decimal"></div>
          <div><label for="a-ss">Seguridad Social de la empresa (%)</label><input class="campo dcha num" id="a-ss" data-a="ss" inputmode="decimal"></div>
          <div><label for="a-personal">Gasto máximo en personal (% de ventas)</label><input class="campo dcha num" id="a-personal" data-a="objPersonal" inputmode="decimal"></div>
        </div>
        <p class="nota">Otros gastos que suben con las ventas: comisiones de tarjeta, delivery, desechables… La Seguridad Social a cargo de la empresa suele rondar el 30–33 % del bruto; tu gestoría te da la cifra exacta.</p>
      </div>
    </div>
  </section>

  <!-- TU PROGRAMA A MEDIDA -->
  <section class="vista" data-vista="medida" hidden>
    <div class="venta-cab">
      <h2>Esta es la versión básica. Tu programa se hace a tu medida.</h2>
      <p>En estos días has visto cómo se conectan las ventas, la carta, las mermas y el equipo. Tu programa parte de aquí, con lo que te sirva, sin lo que no, y con todo lo que necesites añadir.</p>
    </div>
    <div class="comparar">
      <div>
        <h3>Prueba gratis</h3>
        <ul>
          <li>__DIAS__ días y luego se cierra.</li>
          <li>Las ventas y los precios los metes tú a mano.</li>
          <li>Los gastos se reparten a partes iguales entre todos los platos.</li>
          <li>Pantallas iguales para todos los bares y restaurantes.</li>
          <li>Un solo local y una sola persona.</li>
        </ul>
      </div>
      <div>
        <h3>Tu programa de Software a Medida</h3>
        <ul>
          <li>Para siempre, con tus datos de la prueba ya cargados.</li>
          <li>Metes la factura del proveedor y se actualizan todos los platos.</li>
          <li>Margen real de cada plato con lo que vendes de verdad.</li>
          <li>Avisos al móvil: un plato que deja de ser rentable, un mes que no llega, horas de más.</li>
          <li>Varios locales, encargados con su propio acceso y cada empleado con su horario.</li>
          <li><strong>Y lo que tú quieras:</strong> inventario, pedidos, reservas, cierres de caja… Se añade a tu medida cuando lo pidas (las ampliaciones grandes se presupuestan aparte).</li>
        </ul>
      </div>
    </div>
    <div class="oferta">
      <div class="precio-of num">100 € + 25 €/mes<small>Puesta en marcha y cuota mensual. Precios sin IVA.</small></div>
      <p>Cuéntanos qué te ha gustado y qué echas de menos, y te preparamos tu programa con tus datos de la prueba.</p>
      <a class="btn" href="/contacto/?tipo=empresa&amp;sector=restauracion">Quiero mi programa a medida</a>
    </div>
  </section>

</main>
  </div>
</div>

<!-- PANTALLAS DE ACCESO -->
<div class="pantallas">
  <div class="pantalla" id="cargando"><p>Cargando tu programa…</p></div>
  <div class="pantalla oculto" id="sin-acceso">
    <h2>Entra en tu prueba gratis</h2>
    <p>La prueba del programa es personal: se entra con el enlace que te enviamos por email. Si ya la pediste, escribe tu email y te lo mandamos otra vez.</p>
    <form id="f-reenvio" autocomplete="on">
      <input class="campo" type="email" id="r-email" required placeholder="nombre@tunegocio.es" autocomplete="email" aria-label="Tu email">
      <button class="btn" type="submit">Enviarme el enlace</button>
    </form>
    <p id="r-msg" aria-live="polite"></p>
    <p>¿Todavía no la has pedido? <a href="/restauracion/?recurso=prueba#descarga">Pide tu prueba gratis de __DIAS__ días</a>.</p>
  </div>
  <div class="pantalla oculto" id="terminada">
    <h2>Tu prueba ha terminado</h2>
    <p id="terminada-texto"></p>
    <div class="btns">
      <a class="btn" href="/contacto/?tipo=empresa&amp;sector=restauracion">Quiero mi programa a medida</a>
      <button class="btn-sec" type="button" id="ver-datos">Ver mis datos</button>
      <button class="btn-sec" type="button" id="descargar-fin">Descargar mis datos</button>
    </div>
  </div>
  <div class="pantalla oculto" id="error-carga">
    <h2>No hemos podido abrir tu programa</h2>
    <p>Comprueba tu conexión a internet y vuelve a intentarlo.</p>
    <div class="btns"><button class="btn" type="button" onclick="location.reload()">Volver a intentarlo</button></div>
  </div>
</div>

<footer>
  <p>Prueba gratuita de Software a Medida. Es una herramienta de gestión interna y orientativa: no es contabilidad, no emite facturas ni sustituye a tu gestoría. Tus datos se guardan en nuestro servidor para que puedas entrar desde cualquier dispositivo con tu enlace personal.</p>
</footer>
</div>

<script>
const MODO = "__MODO__";          // "servidor" en la web; "local" solo en la vista previa
const SECTOR = "restauracion";
const API = "/api/prueba";
const DIAS_PRUEBA = __DIAS__;
__JS__
</script>
</body>
</html>
"""

JS = r"""
/* ===== Utilidades ===== */
const $ = (s, c = document) => c.querySelector(s);
const $$ = (s, c = document) => [...c.querySelectorAll(s)];
const uid = () => Math.random().toString(36).slice(2, 9);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
function num(v){
  if (typeof v === "number") return isFinite(v) ? v : 0;
  let s = String(v ?? "").replace(/[€%\s]/g, "");
  if (s.includes(",")) s = s.replace(/\./g, "").replace(",", ".");
  else if (/^-?\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, "");
  const n = parseFloat(s); return isFinite(n) ? n : 0;
}
const vn = v => String(v).trim() === "" ? "" : num(v);
const fEur = (n, d = 2) => (isFinite(n) ? n : 0).toLocaleString("es-ES", {style:"currency", currency:"EUR", minimumFractionDigits:d, maximumFractionDigits:d});
const fEur0 = n => fEur(n, 0);
const fPct = n => isFinite(n) ? (n*100).toLocaleString("es-ES", {maximumFractionDigits:1}) + " %" : "—";
const fNum = (n, d = 1) => (isFinite(n) ? n : 0).toLocaleString("es-ES", {maximumFractionDigits:d});
const ec = n => (n === 0 || n) ? String(n).replace(".", ",") : "";
const iso = f => `${f.getFullYear()}-${String(f.getMonth()+1).padStart(2,"0")}-${String(f.getDate()).padStart(2,"0")}`;
const hoy = () => iso(new Date());
const mesDe = f => f.slice(0, 7);
const fFecha = f => { const [a,m,d] = f.split("-"); return `${d}/${m}`; };
const DIAS_SEM = ["Lunes","Martes","Miércoles","Jueves","Viernes","Sábado","Domingo"];
const UNI = {kg:{uso:"g", f:1000, txt:"kg"}, l:{uso:"ml", f:1000, txt:"litros"}, ud:{uso:"ud", f:1, txt:"unidades"}};
const UD_MERMA = {ud:"ud", kg:"kg", l:"l", rac:"rac."};
const MOTIVOS = ["Caducado","En mal estado","Sobró del día","Error en cocina","Devuelto por un cliente","Rotura o caída","Otros"];

/* ===== Datos de ejemplo: un bar de barrio ===== */
function ejemplo(){
  const I = (nombre, unidad, cantidad, precio, merma) => ({id:uid(), nombre, unidad, cantidad, precio, merma});
  const ing = {calamar:I("Calamar entero","kg",1,9.5,35), pan:I("Pan de bocadillo","ud",1,.35,0), harina:I("Harina de freír","kg",1,.9,0),
    girasol:I("Aceite de girasol","l",5,9,10), mayo:I("Mayonesa","kg",1,4.2,0), patata:I("Patata","kg",10,8,20), huevo:I("Huevo","ud",30,6.3,0),
    cebolla:I("Cebolla","kg",5,4.5,10), oliva:I("Aceite de oliva","l",5,32,0), lechuga:I("Lechuga","ud",1,.8,25), tomate:I("Tomate","kg",1,1.8,10),
    atun:I("Atún en aceite","kg",1,11,0), jamon:I("Jamón serrano","kg",1,22,5), cafe:I("Café en grano","kg",1,16,0), leche:I("Leche","l",1,.95,0)};
  const L = (k, c) => ({id:uid(), ing:ing[k].id, cantidad:c});
  const P = (nombre, precio, lineas) => ({id:uid(), nombre, precio, lineas});
  const platos = [
    P("Bocadillo de calamares", 6.5, [L("calamar",120),L("pan",1),L("harina",20),L("girasol",30),L("mayo",15)]),
    P("Huevos rotos con jamón", 9, [L("patata",200),L("huevo",2),L("jamon",80),L("girasol",40)]),
    P("Ensalada mixta", 7.5, [L("lechuga",.5),L("tomate",150),L("atun",60),L("cebolla",20),L("huevo",1),L("oliva",15)]),
    P("Ración de tortilla de patata", 4, [L("patata",150),L("huevo",1),L("cebolla",30),L("oliva",25)]),
    P("Patatas bravas", 5, [L("patata",250),L("girasol",40),L("mayo",30)]),
    P("Café con leche", 1.6, [L("cafe",8),L("leche",120)])
  ];
  // Ventas de este mes hasta ayer (lunes cerrado), con fines de semana más fuertes
  const ventas = []; const d0 = new Date(); const y = d0.getFullYear(), m = d0.getMonth();
  let semilla = 7; const azar = () => (semilla = (semilla * 9301 + 49297) % 233280) / 233280;
  for (let d = 1; d < d0.getDate(); d++) {
    const f = new Date(y, m, d), wd = f.getDay();
    if (wd === 1) continue;
    const base = wd === 5 ? 760 : wd === 6 ? 900 : wd === 0 ? 700 : 440;
    const imp = Math.round(base * (0.85 + azar() * 0.3));
    ventas.push({id:uid(), fecha:iso(f), importe:imp, clientes:Math.round(imp / 12.5)});
  }
  const dd = n => { const f = new Date(); f.setDate(f.getDate() - n); return iso(f); };
  const mermas = [["Pan de bocadillo",16,"ud",.35,"Sobró del día",1],["Tortilla de patata entera",1,"ud",4.2,"Sobró del día",2],["Leche",6,"l",.95,"Caducado",3],
    ["Calamar entero",1.2,"kg",9.5,"En mal estado",5],["Entrecot",1,"rac",7.5,"Devuelto por un cliente",6],["Croquetas caseras",4,"rac",1.1,"Error en cocina",8]]
    .map(([producto,cantidad,unidad,coste,motivo,n]) => ({id:uid(), fecha:dd(n), producto, cantidad, unidad, coste, motivo}));
  const E = (nombre, puesto, bruto, pagas, horas, turnos) => ({id:uid(), nombre, puesto, bruto, pagas, horas, turnos});
  return {v:1, ejemplo:true,
    ajustes:{negocio:"Bar Ejemplo", iva:10, objetivo:30, otros:3, dias:26, ss:32, objPersonal:35},
    ingredientes:Object.values(ing), platos, ventas, mermas,
    empleados:[E("Ana","Camarera",1350,14,40,["","10-16","10-16","10-16/20-23","10-16/20-24","12-16/20-24",""]),
               E("Jorge","Cocinero",1550,14,40,["","11-16/20-23","11-16/20-23","11-16/20-23","11-16/20-24","11-16/20-24",""]),
               E("Lucía","Camarera de fin de semana",650,14,20,["","","","","20-24","11-16/20-24","11-17"])],
    fijos:[["Alquiler",1200],["Luz, agua y gas",450],["Tu cuota de autónomo",310],["Seguros",120],["Gestoría",90],["Préstamos y renting",180],["Otros",150]].map(([n,i]) => ({id:uid(), nombre:n, importe:i}))
  };
}
function vacio(){
  return {v:1, ejemplo:false, ajustes:{negocio:"", iva:10, objetivo:30, otros:3, dias:26, ss:32, objPersonal:35},
    ingredientes:[], platos:[], ventas:[], mermas:[], empleados:[],
    fijos:["Alquiler","Luz, agua y gas","Tu cuota de autónomo","Seguros","Gestoría"].map(n => ({id:uid(), nombre:n, importe:""}))};
}
const valido = d => d && d.v === 1 && Array.isArray(d.platos) && Array.isArray(d.ventas) && d.ajustes;

/* ===== Acceso y guardado (el servidor manda) ===== */
let D = null, token = null, estado = null, soloLectura = false, vistaActual = "inicio";
const CLAVE_ENLACE = "sam-prueba-" + SECTOR;
const CLAVE_LOCAL = "sam-prueba-local-" + SECTOR;

async function api(ruta, opciones = {}){
  return fetch(API + ruta, {...opciones, headers:{"content-type":"application/json", ...(token ? {authorization:"Bearer " + token} : {}), ...(opciones.headers || {})}});
}

function mostrar(id){ ["cargando","sin-acceso","terminada","error-carga"].forEach(x => $("#" + x).classList.toggle("oculto", x !== id)); }

async function arrancar(){
  if (MODO === "local") {
    try { const g = JSON.parse(localStorage.getItem(CLAVE_LOCAL)); if (valido(g)) D = g; } catch(e) {}
    D = D || ejemplo();
    const fin = new Date(Date.now() + 5 * 864e5);
    estado = {activa:true, diasRestantes:5, fin:fin.toISOString()};
    return abrirPrograma();
  }
  const u = new URL(location.href), t = u.searchParams.get("t");
  if (t) { try { localStorage.setItem(CLAVE_ENLACE, t); } catch(e) {} u.searchParams.delete("t"); history.replaceState(null, "", u.pathname + u.search + u.hash); }
  token = t || (() => { try { return localStorage.getItem(CLAVE_ENLACE); } catch(e) { return null; } })();
  if (!token) return mostrar("sin-acceso");
  let r;
  try { r = await api("/estado"); } catch(e) { return mostrar("error-carga"); }
  if (r.status === 401) { try { localStorage.removeItem(CLAVE_ENLACE); } catch(e) {} token = null; return mostrar("sin-acceso"); }
  if (!r.ok) return mostrar("error-carga");
  estado = await r.json();
  D = valido(estado.datos) ? estado.datos : ejemplo();
  if (!estado.activa) return pantallaTerminada();
  abrirPrograma();
}

function fechaLarga(isoStr){ return new Date(isoStr).toLocaleDateString("es-ES", {day:"numeric", month:"long"}); }

function pantallaTerminada(){
  soloLectura = true;
  $("#terminada-texto").textContent = `Tu prueba gratis terminó el ${fechaLarga(estado.fin)}. Tus datos siguen guardados unos días: puedes verlos y descargarlos. Si quieres tu programa a medida, los cargamos en él y no empiezas de cero.`;
  mostrar("terminada");
}

function abrirPrograma(){
  mostrar(null);
  $("#app-shell").classList.remove("oculto");
  document.body.classList.toggle("solo-lectura", soloLectura);
  const n = estado.diasRestantes;
  $("#dias").textContent = soloLectura ? "Prueba terminada" : (n <= 1 ? "Prueba gratis · último día" : `Prueba gratis · quedan ${n} días`);
  $("#franja-texto").innerHTML = soloLectura ? `<strong>Tu prueba ha terminado.</strong> Puedes ver tus datos, pero ya no se guardan cambios.`
    : `<strong>Prueba gratis hasta el ${fechaLarga(estado.fin)}.</strong>${MODO === "local" ? " (Vista previa: los datos se guardan solo en este navegador.)" : ""}`;
  $("#aviso-ejemplo").classList.toggle("oculto", !D.ejemplo || soloLectura);
  rellenarSelects();
  irA("inicio");
}

let tGuardar, guardando = false, pendiente = false;
function guardar(){
  if (soloLectura) return;
  $("#guardado").textContent = "Guardando…";
  clearTimeout(tGuardar);
  tGuardar = setTimeout(enviar, 700);
}
async function enviar(){
  if (MODO === "local") { try { localStorage.setItem(CLAVE_LOCAL, JSON.stringify(D)); } catch(e) {} $("#guardado").textContent = "Guardado"; return; }
  if (guardando) { pendiente = true; return; }
  guardando = true;
  try {
    const r = await api("/datos", {method:"PUT", body:JSON.stringify({datos:D})});
    if (r.status === 403) { estado.activa = false; return pantallaTerminada(); }
    if (r.status === 401) { $("#guardado").textContent = "Enlace caducado: pide uno nuevo"; return; }
    $("#guardado").textContent = r.ok ? "Guardado" : "No se ha podido guardar";
  } catch(e) { $("#guardado").textContent = "Sin conexión: se guardará al volver"; pendiente = true; setTimeout(() => { if (pendiente) { pendiente = false; enviar(); } }, 5000); }
  finally { guardando = false; if (pendiente) { pendiente = false; enviar(); } }
}
window.addEventListener("beforeunload", e => { if ($("#guardado").textContent === "Guardando…") { enviar(); } });

function descargarDatos(){
  const b = new Blob([JSON.stringify({app:"prueba-restauracion", version:1, guardado:new Date().toISOString(), datos:D}, null, 2)], {type:"application/json"});
  const a = document.createElement("a"); a.href = URL.createObjectURL(b); a.download = `mi-programa-restauracion-${hoy()}.json`;
  document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

/* ===== Cálculos ===== */
const ingPorId = id => D.ingredientes.find(i => i.id === id);
function costeReal(i){ const c = num(i.cantidad), m = Math.min(num(i.merma), 99); return c > 0 ? num(i.precio) / c / (1 - m/100) : 0; }
function costeLinea(l){ const i = ingPorId(l.ing); return i ? num(l.cantidad) / UNI[i.unidad].f * costeReal(i) : 0; }
function calcPlato(p){
  const iva = num(D.ajustes.iva)/100, obj = num(D.ajustes.objetivo)/100, precio = num(p.precio);
  const coste = p.lineas.reduce((s,l) => s + costeLinea(l), 0), sinIva = precio / (1 + iva), margen = sinIva - coste;
  const pct = sinIva > 0 ? coste / sinIva : NaN;
  const est = precio > 0 && coste > 0 ? (pct <= obj ? "ok" : pct <= obj + .05 ? "justo" : "mal") : "vacio";
  return {precio, coste, sinIva, iva:precio - sinIva, margen, pct, est, recomendado: obj > 0 && coste > 0 ? Math.ceil(coste/obj*(1+iva)*20)/20 : NaN};
}
function costeEmp(e){ return num(e.bruto) * num(e.pagas) / 12 * (1 + num(D.ajustes.ss)/100); }
function horasTurno(txt){
  const s = String(txt || "").trim().toLowerCase(); if (!s) return 0;
  const re = /(\d{1,2})(?:[:.h](\d{2}))?\s*(?:-|–|a)\s*(\d{1,2})(?:[:.h](\d{2}))?/g; let m, t = 0, hay = false;
  while ((m = re.exec(s))) { hay = true; const a = +m[1] + (+m[2]||0)/60; let b = +m[3] + (+m[4]||0)/60; if (a > 24 || b > 24) return NaN; if (b <= a) b += 24; t += b - a; }
  if (hay) return t; const solo = s.match(/^(\d+(?:[.,]\d+)?)\s*h?$/); return solo ? num(solo[1]) : NaN;
}
const horasSemana = e => e.turnos.reduce((s,t) => s + (horasTurno(t) || 0), 0);

function resumenMes(mes = mesDe(hoy())){
  const A = D.ajustes, iva = num(A.iva)/100;
  const platos = D.platos.map(calcPlato).filter(c => c.precio > 0 && c.coste > 0);
  const fc = platos.length ? platos.reduce((s,c) => s + c.pct, 0) / platos.length : 0.30;
  const personal = D.empleados.reduce((s,e) => s + costeEmp(e), 0);
  const fijos = D.fijos.reduce((s,f) => s + num(f.importe), 0) + personal;
  const m = 1 - fc - num(A.otros)/100;
  const equilibrio = m > 0 ? fijos / m * (1 + iva) : NaN;
  const vs = D.ventas.filter(v => mesDe(v.fecha) === mes);
  const vendido = vs.reduce((s,v) => s + num(v.importe), 0);
  const diasConVenta = new Set(vs.map(v => v.fecha)).size;
  const media = diasConVenta ? vendido / diasConVenta : 0;
  const prevision = media * num(A.dias);
  const beneficio = prevision / (1 + iva) * m - fijos;
  const mermas = D.mermas.filter(x => mesDe(x.fecha) === mes).reduce((s,x) => s + num(x.cantidad) * num(x.coste), 0);
  const pctPersonal = prevision > 0 ? personal / (prevision / (1 + iva)) : NaN;
  return {fc, personal, fijos, m, equilibrio, vendido, diasConVenta, media, prevision, beneficio, mermas, pctPersonal, platosCalc:platos.length};
}

/* ===== Navegación ===== */
function irA(v){
  vistaActual = v;
  $$(".pestana").forEach(b => b.setAttribute("aria-selected", b.dataset.ir === v ? "true" : "false"));
  $$(".vista").forEach(s => s.hidden = s.dataset.vista !== v);
  (PINTAR[v] || (() => {}))();
}
const PINTAR = {};

/* ===== Inicio ===== */
const ICO = {"triangle-alert": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\"><path d=\"m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3\" /> <path d=\"M12 9v4\" /> <path d=\"M12 17h.01\" /></svg>", "circle-alert": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\"><circle cx=\"12\" cy=\"12\" r=\"10\" /> <line x1=\"12\" x2=\"12\" y1=\"8\" y2=\"12\" /> <line x1=\"12\" x2=\"12.01\" y1=\"16\" y2=\"16\" /></svg>", "circle-check": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\"><circle cx=\"12\" cy=\"12\" r=\"10\" /> <path d=\"m16 9-5.5 5.5L8 12\" /></svg>", "message-square-text": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\"><path d=\"M22 17a2 2 0 0 1-2 2H6.828a2 2 0 0 0-1.414.586l-2.202 2.202A.71.71 0 0 1 2 21.286V5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2z\" /> <path d=\"M7 11h10\" /> <path d=\"M7 15h6\" /> <path d=\"M7 7h8\" /></svg>"};
PINTAR.inicio = function(){
  const r = resumenMes(), A = D.ajustes;
  $("#titulo").textContent = A.negocio || "Tu restaurante";
  const nombreMes = new Date().toLocaleDateString("es-ES", {month:"long"});
  const h = $("#hero-inicio");
  let resp, barra = "";
  if (!r.vendido) {
    resp = `Aún no hay ventas apuntadas este mes. Para no perder dinero en ${nombreMes} necesitas vender unos <strong class="num">${isFinite(r.equilibrio) ? fEur0(r.equilibrio) : "—"}</strong> con IVA. <a href="#" data-ir-link="ventas">Apunta la venta de hoy</a>.`;
  } else {
    const falta = r.equilibrio - r.vendido, escala = Math.max(r.equilibrio * 1.12, r.vendido * 1.02);
    const ahora = falta > 0 ? `Todavía no. Llevas <strong class="num">${fEur0(r.vendido)}</strong> y te faltan <strong class="num">${fEur0(falta)}</strong> para cubrir los gastos del mes.`
      : `Sí: ya has cubierto los gastos del mes y llevas <strong class="num">${fEur0(-falta)}</strong> por encima.`;
    const prev = r.beneficio >= 0 ? ` A este ritmo acabarás ${nombreMes} ganando unos <strong class="num" style="color:var(--margen)">${fEur0(r.beneficio)}</strong> antes de impuestos.`
      : ` A este ritmo acabarás ${nombreMes} <strong style="color:var(--coste)">perdiendo unos <span class="num">${fEur0(-r.beneficio)}</span></strong>: necesitas vender unos <span class="num">${fEur0((r.equilibrio - r.prevision) / Math.max(num(A.dias) - r.diasConVenta, 1))}</span> más cada día que te queda.`;
    resp = ahora + prev;
    barra = `<div class="progreso" role="img" aria-label="Vendido ${fEur0(r.vendido)} de ${fEur0(r.equilibrio)} necesarios"><div class="hecho ${falta > 0 ? "corto" : ""}" style="width:${r.vendido / escala * 100}%"></div><div class="meta" style="left:calc(${r.equilibrio / escala * 100}% - 1px)"></div></div>
      <div class="progreso-pie num"><span>Vendido: ${fEur0(r.vendido)} en ${r.diasConVenta} ${r.diasConVenta === 1 ? "día" : "días"}</span><span>Para cubrir gastos: ${fEur0(r.equilibrio)}</span></div>`;
  }
  h.innerHTML = `<p class="preg-etq">${ICO["message-square-text"]}Tu pregunta</p><p class="preg-tit">¿Voy a cubrir gastos este mes?</p>
    <p class="preg-resp"><span style="font-weight:600">Respuesta del programa: </span>${resp}</p>${barra}`;
  const kpi = (etq, val, per, mal) => `<div class="kpi"><p class="kpi-etq">${etq}</p><p class="kpi-val num" ${mal ? 'style="color:var(--coste)"' : ""}>${val}</p><p class="kpi-per">${per}</p></div>`;
  $("#cifras-inicio").innerHTML =
    kpi("Vendido este mes", fEur0(r.vendido), `${r.diasConVenta} ${r.diasConVenta === 1 ? "día" : "días"} apuntados`) +
    kpi("Previsión de beneficio", r.vendido ? fEur0(r.beneficio) : "—", "Al acabar el mes", r.vendido && r.beneficio < 0) +
    kpi("Coste de ingredientes", r.platosCalc ? fPct(r.fc) : "—", `Objetivo: ${ec(num(A.objetivo))} %`, r.fc > num(A.objetivo)/100) +
    kpi("Tirado a la basura", fEur0(r.mermas), "Este mes");
  graficoVentas(r);
  // Avisos, como en tu programa a medida
  const av = [];
  D.platos.map(p => ({p, c:calcPlato(p)})).filter(x => x.c.est === "mal").sort((a,b) => b.c.pct - a.c.pct).slice(0,3)
    .forEach(({p,c}) => av.push(["alto", `${esc(p.nombre)} te deja poco`, `Los ingredientes son el ${fPct(c.pct)} del precio. Para tu objetivo, cóbralo a ${fEur(c.recomendado)}.`, "carta"]));
  if (r.vendido && r.beneficio < 0) av.unshift(["alto", "Este mes no llegas a cubrir gastos", `A este ritmo perderás unos ${fEur0(-r.beneficio)}.`, "ventas"]);
  D.empleados.forEach(e => { const d = horasSemana(e) - num(e.horas); if (d > .01) av.push(["medio", `${esc(e.nombre)}: ${fNum(d)} h más que su contrato`, "En el cuadrante de esta semana. Son horas extra que hay que pagar o compensar.", "equipo"]); });
  if (r.pctPersonal > num(A.objPersonal)/100) av.push(["medio", `El personal se lleva el ${fPct(r.pctPersonal)} de las ventas`, `Tu máximo es el ${ec(num(A.objPersonal))} %.`, "equipo"]);
  const mm = new Map(); D.mermas.filter(x => mesDe(x.fecha) === mesDe(hoy())).forEach(x => mm.set(x.producto, (mm.get(x.producto) || 0) + num(x.cantidad) * num(x.coste)));
  const top = [...mm.entries()].sort((a,b) => b[1]-a[1])[0];
  if (top && top[1] > 5) av.push(["medio", `Lo que más se tira: ${esc(top[0])}`, `${fEur(top[1])} este mes.`, "mermas"]);
  const est = {alto:["av-alto","triangle-alert","Importante"], medio:["av-medio","circle-alert","Atención"], ok:["av-ok","circle-check","Bien"]};
  if (!av.length) av.push(["ok", "Todo en orden", "Ningún plato, turno ni merma se sale de lo normal.", ""]);
  $("#avisos-n").textContent = av[0][0] === "ok" ? "" : `${av.length} pendientes`;
  $("#avisos").innerHTML = av.map(([n,t,d,v]) => `<li><span class="av-ico ${est[n][0]}">${ICO[est[n][1]]}<span class="sr-only">${est[n][2]}:</span></span>
    <div><p class="av-tit">${t}${v ? ` <a href="#" data-ir-link="${v}">Ver</a>` : ""}</p><p class="av-det">${d}</p></div></li>`).join("");
  // Platos que menos dejan
  const filas = D.platos.map(p => ({p, c:calcPlato(p)})).filter(x => x.c.est !== "vacio").sort((a,b) => b.c.pct - a.c.pct).slice(0, 5);
  const etq = {ok:["ok","Rentable"], justo:["medio","Revisar"], mal:["alto","Te deja poco"]};
  $("#peores-platos").innerHTML = filas.length ? `<div class="scroll"><table class="tabla-demo"><thead><tr><th>Plato</th><th class="dcha">Precio</th><th class="dcha">Ingredientes</th><th>Estado</th></tr></thead><tbody>
    ${filas.map(({p,c}) => `<tr><td>${esc(p.nombre)}</td><td class="dcha num">${fEur(c.precio)}</td><td class="dcha num">${fPct(c.pct)}</td><td><span class="estado e-${etq[c.est][0]}"><i></i>${etq[c.est][1]}</span></td></tr>`).join("")}</tbody></table></div>`
    : `<p class="vacio-msg">Añade platos con su precio en “Escandallo”.</p>`;
};

function graficoVentas(r){
  const hoyD = new Date(), y = hoyD.getFullYear(), m = hoyD.getMonth(), nd = new Date(y, m + 1, 0).getDate();
  const por = new Map(); D.ventas.filter(v => mesDe(v.fecha) === mesDe(hoy())).forEach(v => { const d = +v.fecha.slice(8,10); por.set(d, (por.get(d) || 0) + num(v.importe)); });
  const necesaria = num(D.ajustes.dias) > 0 ? r.equilibrio / num(D.ajustes.dias) : NaN;
  const max = Math.max(...por.values(), isFinite(necesaria) ? necesaria : 0, 1) * 1.1;
  const W = Math.max(340, Math.min(1000, $("#grafico-ventas").clientWidth || 900)), H = 180, L = 46, B = 22, Tp = 10, bw = (W - L - 6) / nd;
  const Y = v => Tp + (1 - v / max) * (H - Tp - B);
  let barras = "";
  for (let d = 1; d <= nd; d++) {
    const v = por.get(d) || 0, x = L + (d - 1) * bw;
    if (v) barras += `<rect x="${x + 1.5}" y="${Y(v)}" width="${Math.max(bw - 3, 1)}" height="${H - B - Y(v)}" rx="2" fill="${isFinite(necesaria) && v >= necesaria ? "var(--margen)" : "#D6CDBF"}"><title>${d}: ${fEur0(v)}</title></rect>`;
    if (d === 1 || d % 5 === 0) barras += `<text x="${x + bw/2}" y="${H - 6}" text-anchor="middle">${d}</text>`;
  }
  const lin = isFinite(necesaria) ? `<line x1="${L}" x2="${W - 4}" y1="${Y(necesaria)}" y2="${Y(necesaria)}" stroke="var(--tinta)" stroke-dasharray="5 4"/><text x="${W - 6}" y="${Y(necesaria) - 5}" text-anchor="end" style="fill:var(--tinta);font-weight:650">Lo que necesitas al día: ${fEur0(necesaria)}</text>` : "";
  $("#grafico-ventas").innerHTML = `<svg class="grafico-dias" viewBox="0 0 ${W} ${H}" role="img" aria-label="Ventas de cada día del mes">
    <text x="${L - 6}" y="${Y(max/1.1) + 4}" text-anchor="end">${fEur0(max/1.1)}</text><text x="${L - 6}" y="${H - B + 4}" text-anchor="end">0</text>
    <line x1="${L}" x2="${W - 4}" y1="${H - B}" y2="${H - B}" stroke="var(--linea)"/>${barras}${lin}</svg>
    <p class="nota" style="margin:4px 0 0">En verde, los días que llegaron a lo que necesitas; en gris, los que no.</p>`;
}

/* ===== Ventas ===== */
PINTAR.ventas = function(){
  if (!$("#v-fecha").value) $("#v-fecha").value = hoy();
  if (!$("#v-mes").value) $("#v-mes").value = mesDe(hoy());
  const mes = $("#v-mes").value, vs = D.ventas.filter(v => mesDe(v.fecha) === mes).sort((a,b) => b.fecha.localeCompare(a.fecha));
  const tot = vs.reduce((s,v) => s + num(v.importe), 0), cli = vs.reduce((s,v) => s + num(v.clientes), 0), dias = new Set(vs.map(v => v.fecha)).size;
  $("#cifras-ventas").innerHTML = `<div><span>Vendido en el mes</span><strong class="num">${fEur0(tot)}</strong></div><div><span>Días apuntados</span><strong class="num">${dias}</strong></div>
    <div><span>Media por día</span><strong class="num">${dias ? fEur0(tot/dias) : "—"}</strong></div><div><span>Gasto medio por cliente</span><strong class="num">${cli ? fEur(tot/cli) : "—"}</strong></div>`;
  $("#cuerpo-ventas").innerHTML = vs.map(v => `<tr><td class="num">${DIAS_SEM[(new Date(v.fecha + "T00:00:00").getDay() + 6) % 7]} ${fFecha(v.fecha)}</td><td class="dcha num" style="font-weight:650">${fEur(num(v.importe))}</td>
    <td class="dcha num">${num(v.clientes) || "—"}</td><td class="dcha num">${num(v.clientes) ? fEur(num(v.importe)/num(v.clientes)) : "—"}</td>
    <td><button class="quitar" type="button" data-quitar-venta="${v.id}" aria-label="Borrar venta">✕</button></td></tr>`).join("")
    || `<tr><td colspan="5" class="vacio-msg">Sin ventas apuntadas este mes.</td></tr>`;
};

/* ===== Carta ===== */
let platoActual = null;
function pintarListaPlatos(){
  $("#lista-platos").innerHTML = D.platos.map(p => { const c = calcPlato(p); return `<li><button class="item-plato" type="button" data-plato="${p.id}" aria-current="${p.id === platoActual}">
    <span class="punto ${c.est}" aria-hidden="true"></span><span class="nom">${esc(p.nombre) || "Plato sin nombre"}</span><span class="pct num">${c.coste > 0 && c.precio > 0 ? fPct(c.pct) : ""}</span></button></li>`; }).join("")
    || `<li style="padding:8px;color:var(--gris)">Aún no hay platos.</li>`;
}
PINTAR.carta = function(){
  if (!D.platos.find(p => p.id === platoActual)) platoActual = D.platos[0]?.id ?? null;
  pintarListaPlatos();
  const f = $("#ficha-plato"), p = D.platos.find(x => x.id === platoActual);
  if (!p) { f.innerHTML = `<p style="margin:0 0 12px;font-size:1.15rem;font-weight:650">Añade tu primer plato.</p><p class="nota">Antes, apunta tus ingredientes en “Ingredientes”.</p>`; return; }
  const ops = D.ingredientes.map(i => `<option value="${i.id}">${esc(i.nombre) || "Sin nombre"}</option>`).join("");
  f.innerHTML = `<div class="ficha-cab"><div><label for="p-nombre">Plato</label><input class="campo nombre" id="p-nombre" value="${esc(p.nombre)}"></div>
    <div><label for="p-precio">Precio en carta (con IVA)</label><input class="campo precio dcha num" id="p-precio" inputmode="decimal" value="${p.precio === "" ? "" : num(p.precio).toFixed(2).replace(".", ",")}"></div></div>
    <div class="reparto" id="reparto"></div>
    <div class="lineas"><h3>Qué lleva una ración</h3>
    ${D.ingredientes.length ? `<div class="scroll"><table class="tabla-lineas"><thead><tr><th>Ingrediente</th><th class="dcha">Cantidad</th><th></th><th class="dcha">Coste</th><th></th></tr></thead><tbody>
      ${p.lineas.map(l => { const i = ingPorId(l.ing); return `<tr data-linea="${l.id}"><td><select class="campo" data-l="ing">${ops.replace(`value="${l.ing}"`, `value="${l.ing}" selected`)}</select></td>
        <td class="dcha"><input class="campo cant dcha num" data-l="cantidad" inputmode="decimal" value="${ec(l.cantidad)}"></td><td class="ud">${i ? UNI[i.unidad].uso : ""}</td>
        <td class="dcha coste-linea num" data-coste></td><td><button class="quitar" type="button" data-quitar-linea="${l.id}" aria-label="Quitar">✕</button></td></tr>`; }).join("")}
      </tbody></table></div><button class="btn-linea" type="button" data-accion="nueva-linea">+ Añadir ingrediente al plato</button>` : `<p class="nota">Primero añade ingredientes.</p>`}</div>
    <div class="ficha-pie"><button class="btn-borrar" type="button" data-accion="borrar-plato">Borrar este plato</button></div>`;
  actualizarPlato();
};
function actualizarPlato(){
  const p = D.platos.find(x => x.id === platoActual); if (!p || !$("#reparto")) return;
  const c = calcPlato(p);
  $$("tr[data-linea]").forEach(tr => { const l = p.lineas.find(x => x.id === tr.dataset.linea); if (l) $("[data-coste]", tr).textContent = fEur(costeLinea(l)); });
  if (!(c.precio > 0)) { $("#reparto").innerHTML = `<p class="reparto-frase">Pon el precio para ver dónde va cada euro.</p>`; return pintarListaPlatos(); }
  const w = v => Math.max(v, 0) / c.precio * 100;
  const obj = ec(num(D.ajustes.objetivo));
  $("#reparto").innerHTML = `<p class="reparto-frase ${c.margen < 0 ? "perdida" : ""}">${c.margen < 0 ? `Con este precio pierdes <span class="q num">${fEur(-c.margen)}</span> por ración.` : `De cada <span class="num">${fEur(c.precio)}</span> que cobras, te quedan <span class="q num">${fEur(c.margen)}</span>.`}</p>
    <div class="barra"><div class="b-coste" style="flex-basis:${w(Math.min(c.coste, c.sinIva))}%"></div><div class="b-iva" style="flex-basis:${w(c.iva)}%"></div><div class="b-margen" style="flex-basis:${w(c.margen)}%"></div></div>
    <div class="leyenda num"><div class="l-coste"><span>Ingredientes</span><strong>${fEur(c.coste)}</strong></div><div class="l-iva"><span>IVA</span><strong>${fEur(c.iva)}</strong></div><div class="l-margen"><span>Te queda</span><strong>${fEur(c.margen)}</strong></div></div>
    ${c.est === "vacio" ? "" : `<div class="veredicto ${c.est}"><p>${c.est === "ok" ? `<strong>Bien.</strong> Ingredientes: ${fPct(c.pct)} (objetivo ${obj} %).` : `<strong>${c.est === "mal" ? "Te deja poco." : "Al límite."}</strong> Ingredientes: ${fPct(c.pct)} (objetivo ${obj} %). Para llegar, cobra <strong class="num">${fEur(c.recomendado)}</strong>.`}</p></div>`}`;
  pintarListaPlatos();
}

/* ===== Ingredientes ===== */
const usos = id => D.platos.filter(p => p.lineas.some(l => l.ing === id)).length;
PINTAR.ingredientes = function(){
  $("#cuerpo-ing").innerHTML = D.ingredientes.map(i => `<tr data-ing="${i.id}">
    <td><input class="campo w" data-i="nombre" value="${esc(i.nombre)}" aria-label="Ingrediente"></td>
    <td><select class="campo" data-i="unidad">${Object.entries(UNI).map(([k,v]) => `<option value="${k}" ${i.unidad === k ? "selected" : ""}>${v.txt}</option>`).join("")}</select></td>
    <td class="dcha"><input class="campo s dcha num" data-i="cantidad" inputmode="decimal" value="${ec(i.cantidad)}"></td>
    <td class="dcha"><input class="campo n dcha num" data-i="precio" inputmode="decimal" value="${i.precio === "" ? "" : num(i.precio).toFixed(2).replace(".", ",")}"></td>
    <td class="dcha"><input class="campo s dcha num" data-i="merma" inputmode="decimal" value="${ec(i.merma)}"></td>
    <td class="dcha num" data-real style="font-weight:650">${fEur(costeReal(i))}/${i.unidad}</td><td style="color:var(--gris);font-size:.86rem">${usos(i.id) || "—"}</td>
    <td><button class="quitar" type="button" data-quitar-ing="${i.id}" aria-label="Quitar">✕</button></td></tr>`).join("")
    || `<tr><td colspan="8" class="vacio-msg">Añade lo que compras a tus proveedores.</td></tr>`;
};

/* ===== Mermas ===== */
PINTAR.mermas = function(){
  if (!$("#m-fecha").value) $("#m-fecha").value = hoy();
  if (!$("#m-mes").value) $("#m-mes").value = mesDe(hoy());
  $("#m-productos").innerHTML = [...new Set(D.mermas.map(x => x.producto))].map(p => `<option value="${esc(p)}">`).join("");
  const mes = $("#m-mes").value, ls = D.mermas.filter(x => mesDe(x.fecha) === mes).sort((a,b) => b.fecha.localeCompare(a.fecha));
  const imp = x => num(x.cantidad) * num(x.coste);
  $("#cuerpo-mermas").innerHTML = ls.map(x => `<tr><td class="num">${fFecha(x.fecha)}</td><td>${esc(x.producto)} <small style="color:var(--gris)">${fNum(num(x.cantidad),2)} ${UD_MERMA[x.unidad]}</small></td><td>${esc(x.motivo)}</td><td class="dcha num" style="font-weight:650">${fEur(imp(x))}</td>
    <td><button class="quitar" type="button" data-quitar-merma="${x.id}" aria-label="Borrar">✕</button></td></tr>`).join("") || `<tr><td colspan="5" class="vacio-msg">Nada apuntado este mes.</td></tr>`;
  const mm = new Map(); ls.forEach(x => mm.set(x.motivo, (mm.get(x.motivo) || 0) + imp(x)));
  const pares = [...mm.entries()].sort((a,b) => b[1]-a[1]), max = Math.max(...pares.map(p => p[1]), .01);
  $("#mermas-motivo").innerHTML = pares.length ? pares.map(([n,v]) => `<div class="fila"><span class="nom">${esc(n)}</span><div class="pista"><div class="relleno" style="width:${v/max*100}%"></div></div><span class="val num">${fEur(v)}</span></div>`).join("") : `<p class="vacio-msg">Sin mermas este mes.</p>`;
};

/* ===== Equipo ===== */
PINTAR.equipo = function(){
  $("#cuerpo-emp").innerHTML = D.empleados.map(e => `<tr data-emp="${e.id}">
    <td><input class="campo w" data-e="nombre" value="${esc(e.nombre)}" aria-label="Nombre"></td><td><input class="campo w" data-e="puesto" value="${esc(e.puesto)}" aria-label="Puesto"></td>
    <td class="dcha"><input class="campo n dcha num" data-e="bruto" inputmode="decimal" value="${ec(e.bruto)}"></td>
    <td class="dcha"><select class="campo" data-e="pagas"><option ${num(e.pagas)==12?"selected":""}>12</option><option ${num(e.pagas)==14?"selected":""}>14</option></select></td>
    <td class="dcha"><input class="campo s dcha num" data-e="horas" inputmode="decimal" value="${ec(e.horas)}"></td>
    <td class="dcha num" data-c style="font-weight:650">${fEur0(costeEmp(e))}</td><td><button class="quitar" type="button" data-quitar-emp="${e.id}" aria-label="Quitar">✕</button></td></tr>`).join("")
    || `<tr><td colspan="7" class="vacio-msg">Añade a las personas de tu equipo.</td></tr>`;
  $("#total-emp").textContent = fEur0(D.empleados.reduce((s,e) => s + costeEmp(e), 0));
  $("#cuerpo-cuad").innerHTML = D.empleados.map(e => `<tr data-cuad="${e.id}"><td><strong>${esc(e.nombre) || "Sin nombre"}</strong></td>
    ${e.turnos.map((t,i) => `<td><input class="campo turno num" data-dia="${i}" value="${esc(t)}" aria-label="${esc(e.nombre)} ${DIAS_SEM[i]}"></td>`).join("")}
    <td class="dcha num" data-h style="font-weight:650">${fNum(horasSemana(e))}</td><td class="dcha num">${fNum(num(e.horas))}</td></tr>`).join("");
  $$("#cuerpo-cuad input.turno").forEach(i => i.classList.toggle("error", isNaN(horasTurno(i.value))));
};

/* ===== Gastos y ajustes ===== */
PINTAR.gastos = function(){
  $("#cuerpo-fijos").innerHTML = D.fijos.map(f => `<tr data-fijo="${f.id}"><td><input class="campo w" data-f="nombre" value="${esc(f.nombre)}" aria-label="Gasto"></td>
    <td class="dcha"><input class="campo n dcha num" data-f="importe" inputmode="decimal" value="${ec(f.importe)}" aria-label="Euros al mes"></td>
    <td><button class="quitar" type="button" data-quitar-fijo="${f.id}" aria-label="Quitar">✕</button></td></tr>`).join("");
  $("#total-fijos").textContent = fEur0(D.fijos.reduce((s,f) => s + num(f.importe), 0));
  $$("[data-a]").forEach(el => { if (document.activeElement !== el) el.value = el.dataset.a === "negocio" ? (D.ajustes.negocio || "") : ec(D.ajustes[el.dataset.a]); });
};

function rellenarSelects(){ $("#m-motivo").innerHTML = MOTIVOS.map(m => `<option>${m}</option>`).join(""); }

/* ===== Eventos ===== */
document.addEventListener("click", e => {
  const t = e.target.closest("button, a"); if (!t) return;
  if (t.matches(".pestana")) return irA(t.dataset.ir);
  if (t.dataset.irLink) { e.preventDefault(); return irA(t.dataset.irLink); }
  if (t.id === "descargar" || t.id === "descargar-fin") return descargarDatos();
  if (t.id === "ver-datos") return abrirPrograma();
  if (soloLectura || !D) return;
  if (t.id === "empezar") { if (!confirm("Se borrarán los datos de ejemplo para que empieces con los tuyos. ¿Seguimos?")) return; D = vacio(); guardar(); $("#aviso-ejemplo").classList.add("oculto"); return irA("gastos"); }
  if (t.dataset.plato) { platoActual = t.dataset.plato; return PINTAR.carta(); }
  if (t.id === "nuevo-plato") { const p = {id:uid(), nombre:"", precio:"", lineas: D.ingredientes[0] ? [{id:uid(), ing:D.ingredientes[0].id, cantidad:""}] : []}; D.platos.push(p); platoActual = p.id; guardar(); PINTAR.carta(); return $("#p-nombre")?.focus(); }
  const p = D.platos.find(x => x.id === platoActual);
  if (t.dataset.accion === "nueva-linea") { p.lineas.push({id:uid(), ing:D.ingredientes[0].id, cantidad:""}); guardar(); return PINTAR.carta(); }
  if (t.dataset.quitarLinea) { p.lineas = p.lineas.filter(l => l.id !== t.dataset.quitarLinea); guardar(); return PINTAR.carta(); }
  if (t.dataset.accion === "borrar-plato") { if (!confirm(`¿Borrar “${p.nombre || "este plato"}”?`)) return; D.platos = D.platos.filter(x => x.id !== p.id); platoActual = null; guardar(); return PINTAR.carta(); }
  if (t.id === "nuevo-ing") { D.ingredientes.push({id:uid(), nombre:"", unidad:"kg", cantidad:1, precio:"", merma:0}); guardar(); PINTAR.ingredientes(); return $$("#cuerpo-ing input[data-i=nombre]").pop()?.focus(); }
  if (t.dataset.quitarIng) { const u = usos(t.dataset.quitarIng); if (u) { $("#msg-ing").textContent = `Se usa en ${u} ${u === 1 ? "plato" : "platos"}: quítalo antes de ${u === 1 ? "ese plato" : "esos platos"}.`; return; } D.ingredientes = D.ingredientes.filter(i => i.id !== t.dataset.quitarIng); guardar(); return PINTAR.ingredientes(); }
  if (t.dataset.quitarVenta) { D.ventas = D.ventas.filter(v => v.id !== t.dataset.quitarVenta); guardar(); return PINTAR.ventas(); }
  if (t.dataset.quitarMerma) { D.mermas = D.mermas.filter(x => x.id !== t.dataset.quitarMerma); guardar(); return PINTAR.mermas(); }
  if (t.id === "nuevo-emp") { D.empleados.push({id:uid(), nombre:"", puesto:"", bruto:"", pagas:14, horas:40, turnos:["","","","","","",""]}); guardar(); PINTAR.equipo(); return $$("#cuerpo-emp input[data-e=nombre]").pop()?.focus(); }
  if (t.dataset.quitarEmp) { if (!confirm("¿Quitar a esta persona del equipo y del cuadrante?")) return; D.empleados = D.empleados.filter(x => x.id !== t.dataset.quitarEmp); guardar(); return PINTAR.equipo(); }
  if (t.id === "nuevo-fijo") { D.fijos.push({id:uid(), nombre:"", importe:""}); guardar(); PINTAR.gastos(); return $$("#cuerpo-fijos input[data-f=nombre]").pop()?.focus(); }
  if (t.dataset.quitarFijo) { D.fijos = D.fijos.filter(f => f.id !== t.dataset.quitarFijo); guardar(); return PINTAR.gastos(); }
});

document.addEventListener("input", e => {
  const el = e.target; if (soloLectura || !D) return;
  const p = D.platos.find(x => x.id === platoActual);
  if (el.id === "p-nombre") { p.nombre = el.value; guardar(); return pintarListaPlatos(); }
  if (el.id === "p-precio") { p.precio = vn(el.value); guardar(); return actualizarPlato(); }
  const tl = el.closest("tr[data-linea]");
  if (tl && el.dataset.l === "cantidad") { p.lineas.find(x => x.id === tl.dataset.linea).cantidad = vn(el.value); guardar(); return actualizarPlato(); }
  const ti = el.closest("tr[data-ing]");
  if (ti && el.dataset.i && el.tagName === "INPUT") { const i = ingPorId(ti.dataset.ing); i[el.dataset.i] = el.dataset.i === "nombre" ? el.value : vn(el.value); $("[data-real]", ti).textContent = `${fEur(costeReal(i))}/${i.unidad}`; return guardar(); }
  const te = el.closest("tr[data-emp]");
  if (te && el.dataset.e) { const x = D.empleados.find(y => y.id === te.dataset.emp); x[el.dataset.e] = ["nombre","puesto"].includes(el.dataset.e) ? el.value : vn(el.value); $("[data-c]", te).textContent = fEur0(costeEmp(x)); $("#total-emp").textContent = fEur0(D.empleados.reduce((s,y) => s + costeEmp(y), 0)); return guardar(); }
  const tc = el.closest("tr[data-cuad]");
  if (tc && el.dataset.dia) { const x = D.empleados.find(y => y.id === tc.dataset.cuad); x.turnos[+el.dataset.dia] = el.value; el.classList.toggle("error", isNaN(horasTurno(el.value))); $("[data-h]", tc).textContent = fNum(horasSemana(x)); return guardar(); }
  const tf = el.closest("tr[data-fijo]");
  if (tf && el.dataset.f) { const f = D.fijos.find(y => y.id === tf.dataset.fijo); f[el.dataset.f] = el.dataset.f === "nombre" ? el.value : vn(el.value); $("#total-fijos").textContent = fEur0(D.fijos.reduce((s,y) => s + num(y.importe), 0)); return guardar(); }
  if (el.dataset.a) { D.ajustes[el.dataset.a] = el.dataset.a === "negocio" ? el.value : vn(el.value); return guardar(); }
});

document.addEventListener("change", e => {
  const el = e.target;
  if (el.id === "v-mes") return PINTAR.ventas();
  if (el.id === "m-mes") return PINTAR.mermas();
  if (soloLectura || !D) return;
  const tl = el.closest("tr[data-linea]");
  if (tl && el.dataset.l === "ing") { D.platos.find(x => x.id === platoActual).lineas.find(x => x.id === tl.dataset.linea).ing = el.value; guardar(); return PINTAR.carta(); }
  const ti = el.closest("tr[data-ing]");
  if (ti && el.dataset.i === "unidad") { ingPorId(ti.dataset.ing).unidad = el.value; guardar(); return PINTAR.ingredientes(); }
  if (el.id === "m-producto") { const prev = [...D.mermas].reverse().find(x => x.producto.toLowerCase() === el.value.trim().toLowerCase()); if (prev) { $("#m-unidad").value = prev.unidad; $("#m-coste").value = ec(prev.coste); } }
});

$("#f-venta").addEventListener("submit", e => {
  e.preventDefault(); if (soloLectura) return;
  const fecha = $("#v-fecha").value || hoy(), imp = num($("#v-importe").value), cli = num($("#v-clientes").value);
  if (!(imp > 0)) { $("#v-msg").textContent = "Pon lo que has vendido."; return; }
  const ya = D.ventas.find(v => v.fecha === fecha);
  if (ya) { ya.importe = num(ya.importe) + imp; ya.clientes = num(ya.clientes) + cli; } else D.ventas.push({id:uid(), fecha, importe:imp, clientes:cli});
  guardar(); $("#v-importe").value = ""; $("#v-clientes").value = ""; $("#v-mes").value = mesDe(fecha); PINTAR.ventas();
  $("#v-msg").textContent = `Apuntado: ${fEur(imp)} el ${fFecha(fecha)}.`;
});
$("#f-merma").addEventListener("submit", e => {
  e.preventDefault(); if (soloLectura) return;
  const x = {id:uid(), fecha:$("#m-fecha").value || hoy(), producto:$("#m-producto").value.trim(), cantidad:num($("#m-cantidad").value), unidad:$("#m-unidad").value, coste:num($("#m-coste").value), motivo:$("#m-motivo").value};
  if (!x.producto || !(x.cantidad > 0)) { $("#m-msg").textContent = "Pon el producto y la cantidad."; return; }
  D.mermas.push(x); guardar(); ["#m-producto","#m-cantidad","#m-coste"].forEach(s => $(s).value = ""); PINTAR.mermas();
  $("#m-msg").textContent = `Apuntado: ${fEur(x.cantidad * x.coste)}.`;
});
$("#f-reenvio").addEventListener("submit", async e => {
  e.preventDefault();
  const email = $("#r-email").value.trim();
  $("#r-msg").textContent = "Enviando…";
  try {
    const r = await fetch(API + "/enlace", {method:"POST", headers:{"content-type":"application/json"}, body:JSON.stringify({email, sector:SECTOR})});
    $("#r-msg").textContent = r.status === 429 ? "Has pedido demasiados enlaces hoy. Inténtalo mañana." : r.ok ? "Si ese email tiene una prueba, te acabamos de enviar el enlace. Mira también en correo no deseado." : "No se ha podido enviar. Revisa el email.";
  } catch(err) { $("#r-msg").textContent = "Sin conexión. Inténtalo de nuevo."; }
});
let tR; window.addEventListener("resize", () => { clearTimeout(tR); tR = setTimeout(() => { if (vistaActual === "inicio" && D) PINTAR.inicio(); }, 200); });

arrancar();
"""


def construir(modo):
    dias = "7"
    return (HTML.replace("__CSS__", BASE_CSS + "\n" + EXTRA_CSS + "\n" + CSS)
                .replace("__JS__", JS).replace("__MODO__", modo).replace("__DIAS__", dias))


destino = RAIZ / "public" / "prueba" / "restauracion"
destino.mkdir(parents=True, exist_ok=True)
(destino / "index.html").write_text(construir("servidor"))
print("ok", destino / "index.html")
vp = RAIZ / "vista-previa"
vp.mkdir(exist_ok=True)
(vp / "prueba-restauracion.html").write_text(construir("local"))
print("ok", vp / "prueba-restauracion.html", "(vista previa, no se publica)")
