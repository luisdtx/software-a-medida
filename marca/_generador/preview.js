const fs=require('fs');
const dir='/home/user/software-a-medida/marca/propuestas';
const svg=(n,style='')=>fs.readFileSync(`${dir}/${n}.svg`,'utf8').replace('<svg',`<svg style="${style}"`);
const font=(f)=>fs.readFileSync('../fonts/'+f).toString('base64');
const V={
 A:{nombre:'A · Tipográfica',idea:'Los corchetes son los de la propia letra. Se lee de un vistazo y es el más sobrio: el nombre completo va en una sola línea.',pros:['Máxima legibilidad en cualquier tamaño.','Cabe en una línea en la cabecera del móvil.'],contras:['Es el más «esperable»: la diferencia la ponen el color y el tono.'],alto:'56px'},
 B:{nombre:'B · Marco',idea:'Corchetes dibujados a propósito, más gruesos y con brazos largos, que abrazan el nombre en un bloque de dos líneas. Literalmente «encerramos» lo que necesitas.',pros:['Bloque compacto y muy reconocible en formato cuadrado: Instagram, firma de email, tarjetas.','Corchetes propios: no es una fuente que pueda usar cualquiera.'],contras:['En la cabecera del móvil se usa la versión corta.'],alto:'96px'},
 C:{nombre:'C · Regla',idea:'Corchetes con marcas de medida, como la regla de un sastre: «a medida» dicho con el dibujo.',pros:['El más original, con historia propia.'],contras:['Las marcas se pierden en tamaños muy pequeños: el favicon iría sin ellas.','Más ilustrativo y menos sobrio.'],alto:'56px'},
};
const card=(k)=>{const v=V[k];return `
<article class="card">
 <header><h3>${v.nombre}</h3>${k==='B'?'<span class="rec">Mi recomendación</span>':''}</header>
 <p class="idea">${v.idea}</p>
 <div class="row">
  <figure class="tile light big">${svg(k+'-completo-claro',`height:${v.alto};max-width:100%`)}<figcaption>Completa · clara</figcaption></figure>
  <figure class="tile dark big">${svg(k+'-completo-oscuro',`height:${v.alto};max-width:100%`)}<figcaption>Completa · oscura</figcaption></figure>
 </div>
 <div class="row">
  <figure class="tile light">${svg(k+'-corto-claro','height:40px;max-width:100%')}<figcaption>Corta · clara</figcaption></figure>
  <figure class="tile dark">${svg(k+'-corto-oscuro','height:40px;max-width:100%')}<figcaption>Corta · oscura</figcaption></figure>
 </div>
 <div class="icons">
  <figure>${svg(k+'-icono','width:112px;height:112px;display:block')}<figcaption>Icono / app</figcaption></figure>
  <figure><div class="circle">${svg(k+'-icono','width:112px;height:112px;display:block')}</div><figcaption>Perfil de Instagram</figcaption></figure>
  <figure><div class="tab">${svg(k+'-icono','width:16px;height:16px;display:block')}<span>Software a Medida</span></div><figcaption>Favicon (16 px) en la pestaña</figcaption></figure>
 </div>
 <div class="pc"><div><b>A favor</b><ul>${v.pros.map(p=>`<li>${p}</li>`).join('')}</ul></div><div><b>En contra</b><ul>${v.contras.map(p=>`<li>${p}</li>`).join('')}</ul></div></div>
</article>`};
const sw=[
 ['#FAF7F2','Crema','Fondo general','tinta 17,2 : 1'],
 ['#FFFFFF','Blanco','Tarjetas y pantallas de ejemplo',''],
 ['#F2EDE5','Arena','Fondo de secciones alternas',''],
 ['#E5DDD1','Línea','Bordes y separadores',''],
 ['#17140F','Tinta','Texto, titulares, secciones oscuras e icono','sobre crema 17,2 : 1'],
 ['#5F574C','Gris cálido','Texto secundario','sobre crema 6,7 : 1'],
 ['#F2540D','Naranja corchete','Corchetes, botones, gráficas','botón con texto tinta 5,3 : 1'],
 ['#B93A06','Naranja tinta','Enlaces y texto naranja pequeño','sobre crema 5,4 : 1'],
];
const html=`<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Propuesta de marca · Software a Medida</title>
<style>
@font-face{font-family:'InterD';font-weight:800;src:url(data:font/woff2;base64,${font('InterDisplay-ExtraBold.woff2')}) format('woff2')}
@font-face{font-family:'Inter';font-weight:400;src:url(data:font/woff2;base64,${font('Inter-Regular.woff2')}) format('woff2')}
@font-face{font-family:'Inter';font-weight:600;src:url(data:font/woff2;base64,${font('Inter-SemiBold.woff2')}) format('woff2')}
:root{--bg:#FAF7F2;--ink:#17140F;--ink2:#5F574C;--acc:#F2540D;--acci:#B93A06;--line:#E5DDD1;--sand:#F2EDE5;--night:#17140F}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--ink);font:400 16px/1.55 Inter,system-ui,sans-serif}
.wrap{max-width:1080px;margin:0 auto;padding:40px 20px 80px}
h1,h2,h3{font-family:InterD,Inter,sans-serif;font-weight:800;letter-spacing:-.02em;line-height:1.08;margin:0}
h1{font-size:clamp(34px,6vw,60px)}h2{font-size:clamp(26px,4vw,38px);margin:72px 0 8px}h3{font-size:22px}
.k{color:var(--acc)}.lead{color:var(--ink2);font-size:18px;max-width:62ch}
.eyebrow{font:600 13px/1 Inter;letter-spacing:.08em;text-transform:uppercase;color:var(--acci);margin-bottom:14px}
.card{background:#fff;border:1px solid var(--line);border-radius:20px;padding:28px;margin-top:28px}
.card header{display:flex;align-items:center;gap:12px;flex-wrap:wrap}
.rec{background:var(--acc);color:var(--ink);font:600 13px/1 Inter;padding:7px 10px;border-radius:999px}
.idea{color:var(--ink2);margin:8px 0 20px;max-width:70ch}
.row{display:grid;grid-template-columns:1fr 1fr;gap:14px;margin-bottom:14px}
@media(max-width:700px){.row{grid-template-columns:1fr}}
.tile{margin:0;border-radius:14px;padding:28px 20px 12px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:16px;min-height:120px}
.tile.big{min-height:170px}.light{background:var(--bg);border:1px solid var(--line)}.dark{background:var(--night)}
figcaption{font-size:12.5px;color:var(--ink2)}.dark figcaption{color:#B5AC9F}
.icons{display:flex;gap:28px;flex-wrap:wrap;align-items:flex-end;margin:20px 0}
.icons figure{margin:0;display:flex;flex-direction:column;gap:8px;align-items:flex-start}
.circle{width:112px;height:112px;border-radius:50%;overflow:hidden}
.tab{display:flex;align-items:center;gap:8px;background:#ECE7DF;border-radius:10px 10px 0 0;padding:10px 14px;font-size:13px;min-width:200px;border:1px solid var(--line);border-bottom:none}
.pc{display:grid;grid-template-columns:1fr 1fr;gap:20px;border-top:1px solid var(--line);padding-top:16px;font-size:15px}
.pc ul{margin:6px 0 0;padding-left:18px;color:var(--ink2)}@media(max-width:700px){.pc{grid-template-columns:1fr}}
.swatches{display:grid;grid-template-columns:repeat(auto-fill,minmax(180px,1fr));gap:14px;margin-top:24px}
.sw{border:1px solid var(--line);border-radius:14px;overflow:hidden;background:#fff}.sw .c{height:84px}.sw div.t{padding:12px 14px;font-size:13.5px}
.sw b{display:block;font-size:15px}.sw code{font:600 13px ui-monospace,monospace}.sw small{color:var(--ink2);display:block}
.type{background:#fff;border:1px solid var(--line);border-radius:20px;padding:36px;margin-top:24px}
.type .h{font-family:InterD;font-weight:800;font-size:clamp(32px,5.4vw,56px);letter-spacing:-.03em;line-height:1.02;max-width:16ch}
.br{color:var(--acc)}
.btns{display:flex;gap:12px;flex-wrap:wrap;margin-top:24px}
.btn{font:600 16px/1 Inter;padding:15px 20px;border-radius:12px;border:2px solid var(--ink);color:var(--ink);background:transparent}
.btn.p{background:var(--acc);border-color:var(--acc)}
.lemas{display:grid;gap:14px;margin-top:24px}
.lema{background:#fff;border:1px solid var(--line);border-radius:16px;padding:20px 22px;display:grid;grid-template-columns:120px 1fr;gap:16px;align-items:baseline}
.lema .q{font-family:InterD;font-weight:800;font-size:22px;letter-spacing:-.015em;line-height:1.2}
.lema small{color:var(--ink2);font-size:13px;display:block;margin-top:4px;font-family:Inter;font-weight:400;letter-spacing:0}
.tag{font:600 12px/1.3 Inter;color:var(--acci);text-transform:uppercase;letter-spacing:.06em}
@media(max-width:700px){.lema{grid-template-columns:1fr}}
.nav{display:flex;align-items:center;justify-content:space-between;background:var(--bg);border:1px solid var(--line);border-radius:16px;padding:14px 18px;margin-top:24px;gap:16px}
.nav nav{display:flex;gap:22px;font-size:15px;font-weight:600}@media(max-width:800px){.nav nav{display:none}}
.note{font-size:14px;color:var(--ink2);margin-top:12px}
</style></head><body><div class="wrap">
<p class="eyebrow">Propuesta de marca · versión 1</p>
<h1>Software <span class="k">[</span>a medida<span class="k">]</span></h1>
<p class="lead">Tres caminos para el logo, la paleta de color, la tipografía y el lema. Todo el texto de los logos está convertido a trazos: se ve igual en cualquier ordenador, aunque no tenga la fuente instalada.</p>

<h2>El logo: tres caminos</h2>
<p class="lead">Los tres usan la misma letra (Inter Display ExtraBold) y el mismo naranja. Cambia la forma de los corchetes y cómo se colocan.</p>
${card('A')}${card('B')}${card('C')}
<p class="note"><b>Por qué recomiendo B:</b> es el más reconocible sin perder seriedad, y el bloque cuadrado funciona muy bien en Instagram, que es donde vas a captar. De C me quedaría con las marcas de regla, pero como recurso gráfico secundario (separadores, ejes de las gráficas) y no dentro del logo.</p>
<div class="nav">${svg('B-completo-claro','height:44px')}<nav><span>Empresas</span><span>Trabajadores</span><span>Ejemplos</span><span>Precios</span></nav><span class="btn p" style="padding:12px 16px">Cuéntame tu idea</span></div>
<p class="note">Así quedaría la variante B en la cabecera de la web (en el móvil se usa la versión corta).</p>

<h2>Paleta de color</h2>
<p class="lead">Fondo crema cálido, texto casi negro y un único acento: el naranja de los corchetes. He comprobado los contrastes para que se lea bien y cumpla las normas de accesibilidad (WCAG AA).</p>
<div class="swatches">${sw.map(([c,n,u,x])=>`<div class="sw"><div class="c" style="background:${c};${c==='#FFFFFF'||c==='#FAF7F2'?'border-bottom:1px solid #E5DDD1':''}"></div><div class="t"><b>${n}</b><code>${c}</code><small>${u}</small>${x?`<small>${x}</small>`:''}</div></div>`).join('')}</div>
<p class="note">Detalle práctico: los botones naranjas llevan el texto en tinta (casi negro), no en blanco. El blanco sobre este naranja no se lee lo bastante bien en letra pequeña; en tinta sí, y además queda más contundente.</p>

<h2>Tipografía y uso de los corchetes</h2>
<div class="type">
 <div class="h">Si lo tienes en la cabeza, lo convertimos en tu <span class="br">[</span>programa<span class="br">]</span>.</div>
 <p class="lead" style="margin-top:18px">Titulares en Inter Display ExtraBold, muy apretada. Textos en Inter normal, cómoda de leer en el móvil. Los corchetes naranjas resaltan una sola palabra clave por titular: nunca más de una, para que no pierdan fuerza.</p>
 <div class="btns"><span class="btn p">Cuéntame tu idea</span><span class="btn">Escríbeme por WhatsApp</span></div>
</div>

<h2>El lema</h2>
<div class="lemas">
 <div class="lema"><span class="tag">Titular principal</span><div class="q">Si lo tienes en la cabeza, lo convertimos en tu programa.<small>El tuyo. Lo mantendría tal cual como gran titular de la portada: es cercano y se entiende sin saber nada de informática.</small></div></div>
 <div class="lema"><span class="tag">Lema corto · recomendado</span><div class="q">Tu negocio pregunta. Tu programa responde.<small>Para debajo del logo, la biografía de Instagram, la firma del email y las imágenes al compartir. Enlaza con la forma de presentar los ejemplos: preguntas que el programa responde.</small></div></div>
 <div class="lema"><span class="tag">Alternativa</span><div class="q">Tu forma de trabajar, convertida en programa.<small>Más pensada para trabajadores por cuenta ajena.</small></div></div>
 <div class="lema"><span class="tag">Alternativa</span><div class="q">Lo que necesitas. Ni una pantalla de más.<small>Pone el foco en lo «a medida» frente al programa estándar lleno de opciones que no usas.</small></div></div>
</div>
</div></body></html>`;
fs.writeFileSync('/home/user/software-a-medida/marca/propuesta-de-marca.html',html);
console.log('ok', (html.length/1024).toFixed(0)+' KB');
