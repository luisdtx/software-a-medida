"""Aplica la paleta y la letra de la marca Software a Medida al CSS del diseño Cocina."""
import re, sys

ROOT_NUEVO = """:root{
  /* Paleta de la marca Software a Medida (igual que la web) */
  --loza:#FAF7F2;
  --papel:#FFFFFF;
  --tinta:#17140F;
  --gris:#5F574C;
  --linea:#E5DDD1;
  --coste:#B3261E;
  --coste-suave:#FBEAE8;
  --iva:#D6CDBF;
  --margen:#1D6B3A;
  --margen-suave:#E6F2EA;
  --ambar:#C98A00;
  --ambar-suave:#FDF2DC;
  --naranja:#F2540D;
  --naranja-claro:#FF6A2B;
  --accion:#17140F;
  --accion-hover:#000000;
  --radio:10px;
  --fuente:"Inter","Inter Respaldo",ui-sans-serif,system-ui,-apple-system,"Segoe UI",sans-serif;
  --fuente-titulo:var(--fuente);
  --fuente-num:inherit;
  --accion-texto:#fff;
  --campo:#fff;
  --sel:#F2EDE5;
  --linea-suave:#EFE9E0;
  --aviso-borde:#EBD9AE;
  --cab-fondo:#17140F;
  --cab-texto:#FAF7F2;
  --cab-suave:#B8AEA1;
  --cab-borde:#4A443B;
  --cab-hover:#2A251E;
  --cab-venta:#FF6A2B;
  --oscuro:#17140F;
  --oscuro-texto:#FAF7F2;
  --prueba:#F2EDE5;
  --prueba-texto:#17140F;
}
/* Letra de la marca, alojada en la propia web (sin servicios externos) */
@font-face{font-family:"Inter";font-style:normal;font-weight:100 900;font-display:swap;src:url("/fonts/inter-latin-opsz.woff2") format("woff2-variations")}
@font-face{font-family:"Inter Respaldo";src:local("Arial");size-adjust:107%;ascent-override:90%;descent-override:22%;line-gap-override:0%}
body{font-optical-sizing:auto;-webkit-font-smoothing:antialiased}
.titulo,.reparto-frase,.frase,.venta-cab h2,.bloque > h2{letter-spacing:-.03em;font-stretch:100%}
.titulo{font-weight:800}
/* Botones como los de la web: naranja con texto oscuro */
.btn{background:var(--naranja);color:var(--tinta);border-radius:12px;box-shadow:inset 0 -2px 0 rgb(0 0 0 / .12)}
.btn:hover{background:var(--naranja-claro)}
.prueba a,.limite a{color:var(--tinta);text-decoration-color:var(--naranja);text-decoration-thickness:2px;text-underline-offset:3px}
.limite{border-left-color:var(--naranja)}
.comparar > div + div li::marker{color:var(--naranja-claro)}
.b-local{background:#E0A100}
.b-sueldos{background:#2D6FB0}
"""

def aplicar(css):
    css = re.sub(r":root\{.*?\n\}", ROOT_NUEVO.strip(), css, count=1, flags=re.S)
    return css

if __name__ == "__main__":
    for p in sys.argv[1:]:
        s = open(p).read()
        open(p, "w").write(aplicar(s))
        print("marca aplicada:", p)
