# Editorial IA

Estado: en desarrollo. No publicar ni fusionar a `main` sin aprobación expresa.

## Propósito

Sección editorial dedicada al análisis de la inteligencia artificial desde la filosofía, la comunicación, la política, la educación y el desarrollo tecnológico.

## Ejes

- Filosofía de la IA: humanidad, conciencia, antropocentrismo y autonomía de los sistemas.
- Ciudadanía digital: deepfakes, violencia sexual digital, privacidad y prevención.
- Democracia y comunicación política: desinformación, ética electoral y responsabilidad de plataformas.
- Soberanía tecnológica: investigación, infraestructura, formación y política de Estado.
- Alfabetización y formación: escuelas, universidades, empresas y comunidades.

## Contenidos incorporados en Supabase

Los cinco registros completos están guardados en `public.articles`, con categoría `Editorial IA` y `published = false`.

| ID | Publicación / material | Crédito |
|---|---|---|
| `editorial-ia-bigbang-entrevista-transcripcion-2026-12-09` | Entrevista sobre la campaña «Antes de compartir, pensá» (transcripción) | Samantha Plaza Monroy / Big Bang News; entrevista especial para Escobar a Diario |
| `editorial-ia-perfil-cordoba-autonomia-sistemas-inteligentes-2026` | «Expertos advierten sobre el avance de los sistemas inteligentes: El problema no es la IA, sino cómo usarla» | Redacción Perfil Córdoba; entrevista en Punto a Punto Radio |
| `editorial-ia-realpolitik-deepfakes-campanas-electorales` | «Deepfakes: En dos minutos podés arruinar la imagen de un candidato antes de votar» | Facundo Quiroga / REALPOLITIK |
| `editorial-ia-la-postal-mar-del-plata-politica-estado-2026` | «¿Y la inteligencia artificial? Renuncia el subsecretario de Ciencia y Tecnología» | Leandro Cuellar / La Postal de Mar del Plata |
| `editorial-ia-bigbang-san-juan-violencia-sexual-digital-2026-12-09` | «Violencia sexual digital con IA y la desidia de Bullrich: No solo no hay voluntad política, hay rechazo político» | Samantha Plaza Monroy / Big Bang News |

## Criterios de conservación

- Se conservan títulos, autorías, créditos, declaraciones y contenido sustantivo aportado.
- Se excluyen menús, cotizaciones, publicidad, recomendaciones ajenas, botones sociales y pies de página de los portales.
- Los dos materiales de Big Bang News se mantienen como registros diferenciados: transcripción de entrevista y artículo periodístico.
- Las fechas no indicadas en el material original se registran como fecha de incorporación al CMS; deben confirmarse antes de publicar.
- No se presentan como verificados por esta implementación los hechos, cifras ni interpretaciones periodísticas citados por las publicaciones.

## Implementación

- Ruta prevista: `/editorial-ia`.
- Categoría CMS: `Editorial IA`.
- La navegación está implementada únicamente en la rama `draft/editorial-ia`.
- Los artículos permanecen como borradores. La política RLS del CMS permite al público leer únicamente artículos publicados.
- No se ha fusionado la rama ni desplegado el sitio.
