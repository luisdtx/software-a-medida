// Colecciones de datos de la web. Cada sector es un archivo en src/config/sectores/.
// Aquí solo se comprueba que los archivos tienen lo necesario; no hace falta tocarlo.
import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const plantilla = z.object({
  id: z.string().optional(),
  nombre: z.string(),
  resumen: z.string().optional(),
  para_que: z.string().optional(),
  icono: z.string().optional(),
  enlace: z.string().optional(),
});

const sectores = defineCollection({
  loader: glob({ pattern: '*.yaml', base: './src/config/sectores' }),
  schema: z
    .object({
      orden: z.number(),
      estado: z.enum(['publicado', 'proximamente']),
      nombre: z.string(),
      para_quien: z.string(),
      icono: z.string(),
      seo: z.object({ titulo: z.string(), descripcion: z.string() }).optional(),
      titular: z.string().optional(),
      entradilla: z.string().optional(),
      plantillas: z.array(plantilla).length(4),
      automatica: z
        .object({
          titular: z.string(),
          entradilla: z.string(),
          puntos: z.array(z.string()),
          video: z.string(),
          prueba: z.string(),
        })
        .optional(),
      faq: z.array(z.object({ pregunta: z.string(), respuesta: z.string() })).optional(),
      // Lo que costaría lo mismo con programas por separado (opcional)
      comparativa: z
        .object({
          titular: z.string(),
          filas: z.array(z.object({ que: z.string(), precio: z.string() })),
          total: z.string(),
          nota: z.string(),
        })
        .optional(),
    })
    .superRefine((s, ctx) => {
      // Un sector publicado necesita todos sus textos
      if (s.estado !== 'publicado') return;
      for (const campo of ['seo', 'titular', 'entradilla', 'automatica', 'faq'] as const) {
        if (!s[campo]) ctx.addIssue({ code: 'custom', message: `Falta "${campo}" para publicar el sector ${s.nombre}` });
      }
      s.plantillas.forEach((p, i) => {
        if (!p.id || !p.resumen || !p.para_que || !p.enlace)
          ctx.addIssue({ code: 'custom', message: `A la plantilla ${i + 1} de ${s.nombre} le faltan datos (id, resumen, para_que o enlace)` });
      });
    }),
});

export const collections = { sectores };
