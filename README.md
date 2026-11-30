# Comunicadores Libres

Plataforma editorial independiente. Sitio público: https://libres.sbs/

## Secciones
- Agenda política
- Difusión empresarial e IA
- Cultura, cine y eventos
- Geopolítica desde LATAM
- La frase del día

La portada incorpora últimas publicaciones, reloj internacional (Argentina, Chile, México, Estados Unidos, China y Francia), cotizaciones de empresas tecnológicas/IA mediante TradingView y referencias USD/ARS mediante DolarApi.

## Panel editorial y datos

- El acceso editorial se encuentra en la ruta `#/admin` y utiliza Supabase Auth con email y contraseña.
- La interfaz habilita las acciones editoriales cuando la sesión contiene `user.app_metadata.role === 'editor'`. Esta comprobación del cliente no reemplaza la autorización del servidor: las escrituras deben seguir protegidas por políticas RLS en Supabase.
- Los artículos sincronizados se leen y guardan en Supabase. Las sesiones públicas consultan únicamente artículos publicados; el panel de una sesión editorial puede consultar también borradores.
- `localStorage` conserva contenidos locales aún no conciliados con el CMS y metadatos de sincronización; no es el sistema de autenticación ni la fuente de verdad de los artículos sincronizados.
- Las imágenes editoriales se cargan en el bucket `cl-article-images`. Antes de la carga se validan el formato declarado, la firma del archivo y el límite de tamaño definido por la aplicación. Después se comprueba la URL pública; si la verificación falla, el flujo intenta retirar únicamente el objeto recién cargado.

## Desarrollo

- React + TypeScript + Vite.
- Despliegue en GitHub Pages mediante GitHub Actions.
- Dominio administrado en Hostinger.

Las cotizaciones y algunos contenidos externos dependen de servicios de terceros y de su disponibilidad.
