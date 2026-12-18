/* ===== Arranque ===== */
$("#f-reenvio").addEventListener("submit", async e => {
  e.preventDefault();
  const email = $("#r-email").value.trim(); $("#r-msg").textContent = "Enviando…";
  try {
    const r = await fetch(API + "/enlace", {method:"POST", headers:{"content-type":"application/json"}, body:JSON.stringify({email, sector:SECTOR})});
    $("#r-msg").textContent = r.status === 429 ? "Has pedido demasiados enlaces hoy. Inténtalo mañana." : r.ok ? "Si ese email tiene una prueba, te acabamos de enviar el enlace. Mira también en correo no deseado." : "No se ha podido enviar. Revisa el email.";
  } catch(err) { $("#r-msg").textContent = "Sin conexión. Inténtalo de nuevo."; }
});
window.addEventListener("hashchange", () => { const h = location.hash.slice(1); if (D && MOD[h] && h !== actual) ir(h); });
arrancar();
