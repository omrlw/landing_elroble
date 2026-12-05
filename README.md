# El Roble

Landing del centro de día para adultos mayores en Arequipa. El proyecto genera un sitio estático con Astro.

## Desarrollo

Requiere Node.js 22.12 o posterior.

```sh
npm ci
npm run dev
```

## Producción

La compilación usa `https://elroblecentrogeriatrico.com/` para la URL canónica, los metadatos sociales y el sitemap. `SITE_URL` permite cambiar el origen si el dominio del sitio cambia.

```sh
npm run check
npm run build
npm run preview
```

Publica el contenido de `dist/` en el alojamiento estático.

Los datos de contacto y los enlaces se editan en `src/config/business.ts`. El sistema visual se documenta en [DESIGN.md](DESIGN.md).

## Gestión de imágenes (Pages CMS)

Las fotografías editoriales y la imagen social (`og:image`) se administran desde [Pages CMS](https://app.pagescms.org) usando [.pages.yml](.pages.yml), sin base de datos ni servidor adicional.

- **Alcance exclusivo de imágenes:** el panel solo expone los 9 archivos de `src/content/media/` (SEO social, Portada, Confianza, Historia, Centro de día, Enfoque, Programa, Recorrido y Comunidad). Textos, logo, íconos e ilustraciones botánicas quedan fuera del CMS.
- **Metadatos SEO y encuadre:** cada fotografía incluye texto alternativo (`alt`) obligatorio, selector de punto focal (`focalPoint`) y foto alternativa opcional para móvil en las secciones con recorte vertical.
- **Optimización automática:** las imágenes se guardan en `src/assets/` con nombres URL-safe (`rename: safe`). En cada compilación, [content.config.ts](src/content.config.ts) valida rutas y campos SEO con Zod y `astro:assets` genera las variantes adaptables en WebP y la portada social `1200×630` JPG.

### Conectar el repositorio

1. Sube los cambios a GitHub (`omrlw/landing_elroble`).
2. Entra a [app.pagescms.org](https://app.pagescms.org) con GitHub y autoriza el repositorio.
3. *(Opcional)* Invita editores desde **Collaborators** solo con su correo electrónico (no necesitan cuenta de GitHub).

## Organización

- [index.astro](src/pages/index.astro) ensambla las secciones. Los componentes y tokens compartidos viven en `src/components` y `src/styles`.
- [content.config.ts](src/content.config.ts), `src/content/media/` y [media.ts](src/config/media.ts) definen y validan las fotografías editables del sitio; [photography.ts](src/config/photography.ts) centraliza los recortes verticales y el punto focal.
- [landing.ts](src/scripts/landing.ts) inicia y libera las interacciones. Los carruseles comparten paginación y reproducción automática. Las variantes de fotos y de desplazamiento horizontal tienen su propio controlador.
- [motion](src/motion) contiene las entradas y la secuencia de Historia. La interfaz estática conserva la navegación y los controles nativos.
