"""Estilos que comparten las plantillas de talleres y transporte (y las que vengan)."""

CSS = """
.bloque h2{font-size:1.3rem;margin:0 0 4px}
.dos-col > .bloque + .bloque{margin-top:0}
.dos-col + .bloque,.bloque + .dos-col{margin-top:20px}
.alta-pie{display:flex;flex-wrap:wrap;gap:10px 18px;align-items:center;justify-content:flex-end;margin-top:14px}
.alta-pie p{margin:0;color:var(--gris);font-weight:600}
.alta .grid-campos{grid-template-columns:repeat(auto-fit,minmax(140px,1fr))}
.cab-tabla{display:flex;flex-wrap:wrap;gap:10px 20px;align-items:center;justify-content:space-between;margin-bottom:12px}
.cab-tabla h2{margin:0}
.periodo{display:flex;align-items:center;gap:8px;color:var(--gris);font-size:.92rem}
.kpis{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:12px;margin:0 0 20px}
.kpi{border:1px solid var(--linea);border-radius:var(--radio);padding:14px 16px;background:var(--papel)}
.kpi span{display:block;color:var(--gris);font-size:.86rem}
.kpi strong{display:block;font-size:1.55rem;line-height:1.15;margin-top:4px;font-variant-numeric:tabular-nums}
.kpi small{display:block;color:var(--gris);font-size:.82rem;margin-top:4px}
.kpi.mal strong{color:var(--coste)}
.kpi.ok strong{color:var(--margen)}
.tarjetas{display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:14px}
.tarjeta{border:1px solid var(--linea);border-radius:var(--radio);padding:16px;background:var(--papel)}
.tarjeta h3{margin:0 0 12px;font-size:1.05rem}
.tarjeta-pie{margin:4px 0 0;font-size:.88rem;color:var(--gris)}
.prog{margin-bottom:12px}
.prog-cab{display:flex;justify-content:space-between;gap:8px;font-size:.92rem;margin-bottom:5px;color:var(--gris)}
.prog-cab strong{color:var(--tinta)}
.prog .pista{height:12px;background:var(--loza);border-radius:3px;overflow:hidden;display:flex}
.prog .relleno{height:100%;background:var(--margen)}
.prog .relleno.justo{background:var(--ambar)}
.prog .relleno.mal{background:var(--coste)}
.desglose{width:100%;border-collapse:collapse}
.desglose td{padding:7px 0;border-top:1px solid var(--linea-suave)}
.desglose td:last-child{text-align:right;font-weight:650;font-variant-numeric:tabular-nums}
.desglose tr.total td{border-top:2px solid var(--tinta);font-weight:750}
.desglose .sub-d{color:var(--gris);font-size:.86rem;font-weight:400}
.btn-mini{border:1px solid var(--linea);background:var(--papel);border-radius:8px;padding:5px 10px;font:inherit;font-size:.86rem;font-weight:600;cursor:pointer;white-space:nowrap;color:var(--tinta);text-decoration:none;display:inline-block}
.btn-mini:hover{border-color:var(--tinta)}
.btn-mini.hecho{background:var(--margen-suave);border-color:transparent;color:#1D6B3A}
.fila-acciones{display:flex;flex-wrap:wrap;gap:6px;justify-content:flex-end}
.selector{display:flex;flex-wrap:wrap;gap:8px;margin:0 0 18px}
.selector button{border:1px solid var(--linea);background:var(--papel);border-radius:99px;padding:7px 14px;font:inherit;font-weight:600;cursor:pointer;color:var(--tinta)}
.selector button[aria-pressed=true]{background:var(--tinta);color:var(--papel);border-color:var(--tinta)}
.campo-unidad{display:flex;align-items:center;gap:6px}
.campo-unidad .campo{flex:1;min-width:0}
.campo-unidad span{color:var(--gris);font-size:.86rem;white-space:nowrap}
@media print{.selector,.fila-acciones,.alta{display:none !important}}
"""
