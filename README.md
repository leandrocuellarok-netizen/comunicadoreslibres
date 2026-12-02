# Comunicadores Libres

Plataforma editorial independiente. Sitio público: https://libres.sbs/

## Secciones públicas

- Agenda política
- Turismo, estilo de vida y gastronomía
- Ciencia, tecnología e IA
- Empresas y negocios
- Economía y finanzas
- Libertad de expresión

## Panel editorial y datos

- El acceso editorial está disponible en la ruta `#/admin` y utiliza Supabase Auth con correo electrónico y contraseña.
- La interfaz habilita las acciones editoriales cuando la sesión contiene `user.app_metadata.role === 'editor'`. Esta comprobación del cliente solo controla la interfaz; las escrituras y lecturas protegidas también dependen de las políticas RLS de Supabase.
- Las sesiones públicas consultan únicamente artículos publicados. Una sesión editorial puede consultar también borradores.
- `localStorage` conserva contenidos locales todavía no conciliados con el CMS y metadatos de sincronización. No es el sistema de autenticación ni la fuente de verdad de los artículos sincronizados con Supabase.
- Los artículos se guardan en `public.articles`. El panel separa los contenidos locales pendientes de conciliación para evitar que se editen o eliminen accidentalmente como si fueran registros del CMS.

## Imágenes editoriales

- Las imágenes se guardan en el bucket público `cl-article-images`; por eso, cualquier imagen cargada allí puede ser consultada públicamente.
- La aplicación admite JPG, PNG, WebP y AVIF de hasta 8 MiB. Antes de subir, comprueba la firma del archivo y genera una ruta de objeto única.
- Después de la carga verifica el acceso público mediante una solicitud HTTPS acotada de un byte (`Range: bytes=0-0`). Si la verificación falla, intenta eliminar exclusivamente el objeto recién cargado; si la limpieza no se confirma, informa al editor para que pueda revisarlo.
- Las políticas de Storage restringen las operaciones de escritura a sesiones autenticadas cuyo `app_metadata.role` es `editor`. La lectura pública del bucket es intencional.

## Desarrollo y despliegue

La aplicación utiliza React, TypeScript y Vite. GitHub Actions ejecuta lint, auditoría de dependencias, TypeScript, pruebas automatizadas, actualización del radar RSS, build, prerenderizado y pruebas de rutas. El despliegue de producción está restringido a la rama `main`; las pull requests ejecutan validaciones sin publicar.

Comandos habituales:

- `npm ci`: instala las dependencias fijadas en el lockfile.
- `npm run dev`: inicia el servidor local de desarrollo.
- `npm run lint`: ejecuta ESLint.
- `npm run typecheck`: comprueba los tipos TypeScript.
- `npm test`: ejecuta las pruebas automatizadas.
- `npm run build`: genera el sitio, prerenderiza artículos y ejecuta las pruebas del build.

Las cotizaciones y algunos contenidos externos dependen de servicios de terceros y de su disponibilidad.
