# QA de movimiento

28 de noviembre de 2026 · Fases 7 y 8

Las pruebas se hicieron sobre la compilación estática servida con `npm run preview`. La revisión cubrió 13 encuadres en escritorio de 1440 × 1000, tablet de 820 × 1180 y dos móviles de 390 × 844 y 375 × 667. Se grabaron los recorridos de escritorio y móvil alto en WebM, de 31.1 y 30.4 segundos, y se inspeccionaron los estados intermedios y el retroceso de Historia. [Recorrido visual](recorrido-final.webp) · [Línea base](linea-base.webp) · [Prototipo](prototipo.webp)

## Revisión creativa

- Portada y Confianza asientan el titular a opacidad plena y dejan el protagonismo a la foto. Hero, Confianza y Centro de día comparten el fundido de 640 ms en selección y 800 ms en autoavance. Solo la foto principal escala y el rótulo cambia a mitad del fundido.
- Las manos, el jardín y la mesa conservan su profundidad dentro de los marcos. El jardín queda en reposo del 40 al 58% de la pista y se recupera al retroceder. La invitación se asienta al 90% y queda dentro de la ventana en ambos formatos fijos.
- Enfoque, Programa y Recorrido agrupan las entradas de sus fotos. Los carriles táctiles y las reseñas empiezan asentados. La Comunidad escalona sus vistas hasta 135 ms y Contacto queda en reposo. Los encuadres mantuvieron la altura total de la línea base, los mismos encabezados y el mismo destino canónico. [Coreografía por sección](CHOREOGRAPHY.md)
- Los relevos de luz siguen el progreso de la escena, también en reversa. El máximo observado fue de dos arcos WebGL activos y tres canvas en el documento contando el de Hero. Al final de Contacto, tras asentarse el brillo, se observaron cero llamadas WebGL en 900 ms. [Sistema de luz](../atmosfera.md)

## Navegación y accesibilidad

| Prueba | Resultado |
| --- | --- |
| Scroll lento, rápido e inverso | Rueda y Lenis en escritorio, desplazamiento nativo en táctil. El salto a Recorrido mostró la foto completa y sin máscara residual. Los cuatro tamaños terminaron sin desbordamiento horizontal, imágenes visibles rotas ni errores de carga o de página. |
| Enlaces, recargas y cambio de ventana | El historial volvió al fragmento anterior. Los enlaces al jardín y a la visita llegaron al cuadro correcto y resistieron la recarga. Programa restauró su posición sin fragmento. Se comprobó el paso entre pista fija y flujo al rotar y al cambiar la preferencia, y la invitación en los límites de 320 × 704 y 992 × 672. |
| Puntero, tacto y teclado | El menú abrió y cerró con retorno de foco. El enlace de salto presentó foco visible. Cambios rápidos de galería conservaron la última selección, el gesto de Centro de día actualizó imagen y rótulo, y el paginador de Recorrido cambió de foto. La reseña devolvió el foco al cerrar. Las dos columnas del FAQ se operaron de forma independiente con Enter. |
| Pausa y movimiento reducido | Pausar Hero detuvo fotos, luz, ramita y franja de credenciales. La franja quedó navegable manualmente. Con movimiento reducido, Historia quedó en flujo, los controles siguieron operables y el autoavance se detuvo. Cambiar la preferencia durante Historia conservó la escena de lectura. |
| Alternativas visuales | Con JavaScript desactivado se leyeron el título y los tres cuadros en flujo y se usó el FAQ nativo. Sin WebGL se comprobaron los respaldos CSS de portada y SVG de Centro de día. Al activar y revertir transparencia reducida, la muestra óptica de Comunidad se retiró y volvió. |
| Carga móvil limitada | Con CPU emulada a 4×, 120 ms de latencia y 200 kB/s de descarga, el título se mostró a opacidad plena. El CTA, el menú y los datos de contacto estuvieron disponibles en la prueba. |

Las pruebas extensas se ejecutaron en Chromium. En WebKit automatizado también se verificaron el acceso directo a Historia y el modo de movimiento reducido.

## Rendimiento

Mismo método que en la auditoría inicial. Tres contextos nuevos por tamaño, Chromium 159 headless con SwiftShader en el mismo equipo, red local sin limitación y 11.45 s entre reposo, avance, regreso en Historia y llegada a Contacto. Las cifras centrales son medianas. Las columnas móviles usan ventana, DPR y entrada táctil emulados. [Medición de referencia y método](AUDIT.md#rendimiento-de-referencia)

| Medición | Escritorio · referencia → final | Móvil alto · referencia → final |
| --- | ---: | ---: |
| LCP mediano con rango | 208 → 208 ms (192–252 → 200–216) | 152 → 160 ms (128–152 → 128–208) |
| CLS por corrida | .0041–.0092 → .0041–.0088 | 0 → 0 |
| Transferencia hasta la primera muestra | 1,897 → 1,898 KiB | 2,525 → 2,525 KiB |
| Intervalo mediano y p95 de `requestAnimationFrame` | 16.7 / 33.4 → 16.7 / 33.3 ms | 16.7 / 16.8 → 16.7 / 16.7 ms |
| Intervalos de más de 25 ms | 77 de 592 → 50 de 627 | 2 de 685 → 1 de 686 |
| p95 en el retroceso de Historia | 50 → 33.4 ms | 16.8 → 16.8 ms |
| Tareas largas durante el recorrido | 0 → 0 en las tres corridas | 0 → 0 en las tres corridas |
| Tareas de 50 ms o más antes del recorrido, total | 1 (92 ms) → 3 (50–58 ms) | 2 (52–57 ms) → 3 (53–60 ms) |
| Tiempo de tareas del hilo principal | 179.9 → 153.3 ms/s | 141.8 → 120.3 ms/s |
| Tiempo de layout por recorrido | 60.6 → 53.6 ms | 46.9 → 36.1 ms |
| Tiempo de recálculo de estilos por recorrido | 298 → 245.7 ms | 342.2 → 280.1 ms |
| Heap JS de inicio a fin | 2.5–4.1 → 2.8–3.6 MiB | 2.4–2.7 → 2.5–2.9 MiB |
| Llamadas WebGL/s en Hero y en Historia | 120.9 / 49.4 → 56.1 / 25.0 | 120.8 / 58.4 → 39.8 / 23.1 |
| Event Timing al abrir el FAQ con Enter | 24–32 → 32–56 ms | 24–40 → 16–32 ms |

El LCP móvil subió 8 ms de mediana en las tres corridas y varió entre 128 y 208 ms. Se registraron más tareas largas antes del recorrido en ambas ventanas. Para contrastar el tramo de respuesta del FAQ en escritorio se alternaron referencia y final en Chrome con GPU. En ocho pulsaciones de Enter por build, ambas medianas fueron de 24 ms. En ocho clics por build, ambos máximos fueron 32 ms. Event Timing mide las interacciones ensayadas. El INP de campo requiere datos de uso real. [Event Timing](https://www.w3.org/TR/event-timing/)

En una traza de 11.4 s por versión con Chrome 158 e Intel Arc B580, el tiempo acumulado de eventos `GPUTask` pasó de 5,052.6 a 4,149.8 ms, la rasterización de 284.0 a 198.2 ms y la pintura de 717.4 a 725.5 ms, con 2,410 → 1,826 eventos de pintura. Son sumas con posibles solapamientos entre hilos. El compositor registró 376 → 446 cuadros perdidos y 93 → 114 cuadros con actualización parcial.

En tres pares alternados con una traza limitada a cuadros, la mediana de cuadros perdidos fue 27.8% → 32.7% de los iniciados, con rangos de 27.3–67.0% y 3.9–67.2%. El p95 de rAF en la entrada a Historia pasó de 50.6 a 72.5 ms y en la llegada a Contacto de 20.4 a 13.4 ms. Las corridas con GPU headless mostraron alta variación. [Lectura de cuadros en Chrome DevTools](https://developer.chrome.com/docs/devtools/performance/reference/#analyze-frames-per-second)

Los intervalos de rAF sirven para comparar fluidez en la misma máquina. Las llamadas a WebGL expresan frecuencia de dibujo. El heap cubre la memoria JS observada. El rendimiento con hardware, batería y condiciones térmicas de un teléfono físico queda por comprobar.

## Verificación de entrega

`npm run check` terminó con 0 errores, advertencias y sugerencias. `npm run build` generó una página estática. La revisión usó Playwright Core y Chrome DevTools Protocol locales. Las skills `review-animations` y `remove-animations` y los MCP de Playwright y Chrome DevTools estaban ausentes del catálogo activo. [Auditoría inicial](AUDIT.md) · [Dirección](MOTION.md)

## Ajuste de entradas tipográficas

La entrada anterior podía pasar desapercibida por su recorrido corto y su margen de disparo. La portada empieza con CSS al cargar. Se comprobaron por cuadro el desfase entre las frases, el acercamiento de la foto y la aparición del párrafo. Confianza, Centro de día, Enfoque, Programa, Recorrido, Testimonios, FAQ y Comunidad pasaron del estado inicial al asentado durante el scroll. Confianza ya estaba en la primera ventana de tablet y se mantuvo visible al cargar en ese tamaño. [Tiempos y patrones](MOTION.md#tokens-de-movimiento)

Se comprobó la compilación en Chromium a 1440 × 1000, 820 × 1180, 390 × 844 y 320 × 704 y en WebKit en escritorio y móvil emulados. Los tamaños y posiciones finales de los titulares visibles coincidieron con la versión previa. Se verificaron las anclas de Historia, el retorno de foco, las galerías, el cambio a movimiento reducido durante una entrada y la lectura con JavaScript desactivado. Las cifras de rendimiento de arriba corresponden a la versión anterior a este ajuste.

## Revisión general de movimiento

Los recorridos de escritorio y móvil registraron entradas desde Cabecera hasta Contacto. Se probaron los rótulos, credenciales, promoción, tarjetas de actividades, retrato, cuadros del Recorrido, reseñas, acordeones, llamadas a la acción y datos de visita. El jardín y el bingo pasan de una escena completa a otra por opacidad, elevación y escala. El detalle de la foto y el CTA quedan legibles en sus pausas. [Coreografía vigente](CHOREOGRAPHY.md)

El reflejo de entrada se pinta en una capa temporal y se mueve con transformación y opacidad. En Chrome se verificaron el desplazamiento de la luz en el control al pasar el puntero, el cambio de estado del FAQ por teclado y el retorno de Historia en scroll inverso. WebKit reprodujo las entradas de portada y Centro de día en ambos tamaños. Se mantuvieron la altura de la página, las anclas directas, el movimiento reducido y la lectura estable con JavaScript desactivado.

Una corrida local por perfil con SwiftShader registró un p95 de intervalos de cuadro de 50 ms en escritorio y 16.8 ms en móvil. La optimización de la capa de reflejo redujo el recálculo de estilos de 2,825 a 828 ms en escritorio y de 3,028 a 1,071 ms en móvil entre las dos corridas del ajuste. El escritorio por software siguió más lento que la versión anterior con entradas más acotadas. Las mediciones corresponden al laboratorio y los teléfonos se emularon.

