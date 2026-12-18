/* ===== Utilidades ===== */
const $ = (s, c = document) => c.querySelector(s);
const $$ = (s, c = document) => [...c.querySelectorAll(s)];
const uid = () => Math.random().toString(36).slice(2, 10);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
function num(v){
  if (typeof v === "number") return isFinite(v) ? v : 0;
  let s = String(v ?? "").replace(/[€%\s]/g, "");
  if (s.includes(",")) s = s.replace(/\./g, "").replace(",", ".");
  else if (/^-?\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, "");
  const n = parseFloat(s); return isFinite(n) ? n : 0;
}
const vn = v => String(v ?? "").trim() === "" ? "" : num(v);
const sum = (arr, f = x => x) => arr.reduce((s, x) => s + (f(x) || 0), 0);
const fEur = (n, d = 2) => (isFinite(n) && Math.abs(n) >= .5 / 10 ** d ? n : 0).toLocaleString("es-ES", {style:"currency", currency:"EUR", minimumFractionDigits:d, maximumFractionDigits:d});
const fEur0 = n => fEur(n, 0);
const fPct = (n, d = 1) => isFinite(n) ? (n*100).toLocaleString("es-ES", {maximumFractionDigits:d}) + " %" : "—";
const fNum = (n, d = 1) => (isFinite(n) ? n : 0).toLocaleString("es-ES", {maximumFractionDigits:d});
const ec = n => (n === 0 || n) ? String(n).replace(".", ",") : "";
const ec2 = n => (n === "" || n == null) ? "" : num(n).toFixed(2).replace(".", ",");
/* Fechas (siempre en hora local) */
const iso = f => `${f.getFullYear()}-${String(f.getMonth()+1).padStart(2,"0")}-${String(f.getDate()).padStart(2,"0")}`;
const deIso = s => { const [a,m,d] = s.split("-").map(Number); return new Date(a, m-1, d || 1); };
const hoy = () => iso(new Date());
const sumaDias = (s, n) => { const f = deIso(s); f.setDate(f.getDate() + n); return iso(f); };
const mesDe = s => s.slice(0, 7);
const mesActual = () => mesDe(hoy());
const mesMas = (m, n) => { const [a,mm] = m.split("-").map(Number); const f = new Date(a, mm - 1 + n, 1); return iso(f).slice(0,7); };
const diasDelMes = m => { const [a,mm] = m.split("-").map(Number); return new Date(a, mm, 0).getDate(); };
const diaSem = s => (deIso(s).getDay() + 6) % 7;          // 0 = lunes
const DIAS = ["Lunes","Martes","Miércoles","Jueves","Viernes","Sábado","Domingo"];
const DIAS_C = ["Lun","Mar","Mié","Jue","Vie","Sáb","Dom"];
const nombreMes = (m, corto = false) => { const s = deIso(m + "-01").toLocaleDateString("es-ES", {month: corto ? "short" : "long"}).replace(".", ""); return s.charAt(0).toUpperCase() + s.slice(1); };
const mesAnio = m => `${nombreMes(m)} ${m.slice(0,4)}`;
const fFecha = s => { const [a,m,d] = s.split("-"); return `${d}/${m}/${a.slice(2)}`; };
const fFechaLarga = s => deIso(s).toLocaleDateString("es-ES", {day:"numeric", month:"long"});
const entre = (s, a, b) => s >= a && s <= b;
function descargar(texto, nombre, tipo){
  const b = new Blob([texto], {type:tipo}), a = document.createElement("a");
  a.href = URL.createObjectURL(b); a.download = nombre; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
function csv(filas, nombre){
  const q = v => typeof v === "number" ? (isFinite(v) ? v : 0).toFixed(2).replace(".", ",") : `"${String(v ?? "").replace(/"/g,'""')}"`;
  descargar("﻿" + filas.map(f => f.map(q).join(";")).join("\r\n"), `${nombre}-${hoy()}.csv`, "text/csv;charset=utf-8");
}
/* Generador pseudoaleatorio con semilla (datos de ejemplo repetibles) */
function azarCon(semilla){ let s = semilla; return () => (s = (s * 9301 + 49297) % 233280) / 233280; }

const pl = (n, s, p = s + "s") => `${typeof n === "number" ? n.toLocaleString("es-ES") : n} ${n === 1 ? s : p}`;
