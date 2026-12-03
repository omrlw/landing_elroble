# Sistema visual de El Roble

La landing del centro de día combina fotografías cotidianas, fondos cálidos y verde bosque. Los títulos usan Cormorant Garamond y los textos, controles y enlaces usan Google Sans Flex. Los valores compartidos de tipografía, espaciado, color y movimiento viven en [tokens.css](src/styles/tokens.css). [global.css](src/styles/global.css) carga los estilos comunes y cada sección define su composición.

## Superficies y fotografía

- [glass.css](src/styles/glass.css) aplica el tinte, borde y reflejo de los controles. `.liquid-glass--clear` da el acabado crema y `.liquid-glass--blur` añade desenfoque CSS en superficies que se superponen a fotos o texto. Las tarjetas de lectura usan `.liquid-glass--reading` sobre papel opaco. La navegación marca la sección actual en el enlace o el grupo correspondiente.
- [Cta.astro](src/components/Cta.astro) comparte las variantes de llamada a la acción. [ActionIcon.astro](src/components/ActionIcon.astro) y [Pictogram.astro](src/components/Pictogram.astro) renderizan los iconos en línea. Los enlaces y botones aportan sus nombres accesibles.
- La clase `.photo-cover` ocupa el marco con `object-fit: cover`. Los recortes, proporciones y posiciones se ajustan en cada sección. Las fotos usan `astro:assets` con variantes según el tamaño del marco. La foto inicial del hero se carga con prioridad alta. Hero, Enfoque y Recorrido sirven sus recortes móviles con `picture`.
- Las ilustraciones botánicas acompañan los títulos y las invitaciones. `.glass-frame` aplica un bisel de luz cálida al contorno de las fotografías. En Confianza un reflejo breve recorre el borde de la foto principal al cambiar de escena.
- La portada carga [hero-light.ts](src/scripts/hero-light.ts) después de decodificar la primera foto. WebGL dibuja los dos bordes y se activa en tramos breves al mostrar la portada, cambiar de foto o mover el puntero. Con movimiento reducido quedan los bordes fijos. En colores forzados se oculta el adorno.

## Interacciones

- [landing.ts](src/scripts/landing.ts) inicia y desmonta las interacciones. Confianza, Centro de día y la portada conservan sus radios nativos. [GalleryFallback.astro](src/components/GalleryFallback.astro) genera los selectores de respaldo a partir de la cantidad de escenas. Al cambiar de escena, la foto visible permanece hasta que se decodifica la imagen principal y el texto cambia al comenzar el fundido.
- Recorrido y Testimonios usan pistas horizontales con ajuste nativo. Los dos controladores comparten paginación y reproducción automática. El foco dentro de un carrusel y las reseñas abiertas suspenden el avance. La pausa en portada también detiene la animación de las credenciales y de la ramita de la promoción.
- La promoción se acopla a la cabecera móvil al avanzar y su cierre se recuerda durante la sesión. Las preguntas frecuentes se abren con `details`.
- En escritorio una cápsula de vidrio acompaña la sección activa. Su desplazamiento se anima con transformaciones y se ajusta al tamaño del enlace.
- Lenis se carga de forma diferida para suavizar el desplazamiento con rueda o trackpad cuando hay puntero fino y se permite el movimiento. Los gestos táctiles y las anclas conservan el comportamiento nativo.
- Cerca de Historia, GSAP y ScrollTrigger preparan la secuencia fija en pantallas horizontales de al menos 62 rem de ancho y 42 rem de alto, o en móviles verticales de menos de 40 rem de ancho y al menos 44 rem de alto. Con movimiento reducido, las escenas se leen en flujo normal, los cambios de foto son inmediatos y la reproducción automática se detiene.
