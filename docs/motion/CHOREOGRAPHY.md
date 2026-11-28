# Coreografía del recorrido

28 de noviembre de 2026 · Fase 4 · Dirección aprobada en el Checkpoint A

## Mapa de intensidad

La escala de 0 a 5 indica atención solicitada por el movimiento. La flecha indica que la escena se asienta. Las vistas 01–13 de la auditoría son los encuadres de partida. [Composición actual](../../src/pages/index.astro) · [Vistas del recorrido](linea-base.webp) · [Dirección y tokens](MOTION.md)

| Acto | Intensidad y recorrido | Pausa y continuidad |
| --- | --- | --- |
| I · Apertura y conexión | Hero **3 → 1**. La persona lee la promesa y reconoce el lugar en la foto. Cabecera **1** en scroll y **2** al abrir menú. | El CTA queda al alcance. La franja de credenciales lleva al primer panel bosque. |
| II · Descubrimiento y confianza | Confianza **2**. Historia pasa de manos **3** a jardín **4 → 1** y bingo **5 → 1**. | La profundidad se concentra al abrir los planos. El jardín y la invitación final tienen tramos propios de lectura. |
| III · Experiencia y exploración | Centro de día **2**. Enfoque **3 → 1**. Programa **2** y Recorrido **3 → 1**. | La selección nace del usuario. Retrato, tarjetas y espacio alternan escalas. El fondo continuo une Programa y Recorrido. |
| IV · Tranquilidad y conversión | Testimonios **1**, FAQ **1**, Comunidad **2** y Contacto **0**. | Las opiniones y respuestas se leen en composiciones estables. La actividad se extingue en Contacto y la agenda queda disponible. |

## Lectura del storyboard

`t` expresa ms desde la activación, `p` expresa el progreso de Historia entre 0 y 1. `g` es la ganancia ambiental relativa a la potencia del perfil actual. En flujo, los titulares y sus grupos se activan al cruzar 84% de la ventana. Astro entrega la composición final. Al saltar por ancla, tomar foco o alcanzar un titular por encima de la cabecera, se presenta el estado asentado. Las entradas en flujo se reproducen una vez y permanecen asentadas al regresar. En Historia el scroll retrocede por los mismos planos. En reducido, el relato queda en flujo, la luz se asienta y cada control mantiene su operación nativa. [Patrones](MOTION.md#patrones)

En los relevos de luz seleccionados se interpola entre 70% y 42% de la ventana conforme entra el borde de la sección. El relevo funciona en ambos sentidos y se calcula desde el progreso efectivo. Al competir dos composiciones en una misma ventana se completa la anterior y gana la que entra en lectura. Los cuadros de luz se suspenden al cubrirse o estabilizarse. La fase cambia sobre los perfiles existentes y el contenido conserva su lugar en el documento.

## Acto I · Apertura y conexión

### Cabecera · `Header.astro`, `[data-site-header]`

- **Intención y jerarquía.** Orientar con familiaridad. Intensidad 1 en scroll, 2 al accionar el menú. La cápsula indica la sección, el logotipo y la agenda quedan disponibles desde el primero de sus estados.
- **Entrada y orden.** Arranca expandida en `#inicio`. Entre 8 y 112 px se compacta. Al cambiar `aria-current`, la cápsula llega en 450 ms. «Nosotros» confirma la apertura con vidrio y chevrón en 280 ms. El drawer comienza al abrir el popover. El panel entra a `t=0` durante 800 ms, el contenido sigue con 55 ms de separación entre cuerpo y pie, y la X gira después de que empieza a entrar el panel.
- **Permanencia y salida.** La posición y el foco se asientan en el enlace correspondiente. Ensayar salida lateral en 420 ms desde la posición visual actual con retorno de foco del popover. Scroll inverso vuelve hacia el estado expandido. El sello se acopla al cruzar su origen el borde de la cabecera y se libera en el recorrido de vuelta. El fondo conserva el vidrio y recibe el color de la escena que está debajo.
- **Interacción y formatos.** Puntero, foco, Escape, pulsación rápida, toque exterior, clic en enlace e historial. Bajo 73 rem el drawer prioriza cierre y agenda; el sello entra en su alojamiento bajo 40 rem. En reducido los estados y el acople cambian de inmediato.
- **Coste.** Calcular geometría de la cápsula en el cambio de destino y la del sello en el acople. Agrupar las lecturas de altura de cabecera antes de escribir estado. Probar cambios de foco y clic durante salida. [Componente](../../src/sections/Header.astro) · [Controlador](../../src/scripts/header.ts)

### 01 · Hero · `Hero.astro`, `.opening-hero`

- **Intención y jerarquía.** Conexión y orientación. Intensidad 3 → 1. Promesa y foto del sendero protagonizan. CTA, tarjeta «desde 2009», sello y credenciales ocupan sus posiciones de lectura.
- **Entrada y orden.** Al cargar en inicio, la primera frase asciende y se abre en 760 ms. La cursiva sigue a +140 ms. La foto entra desde +210 ms con acercamiento de 1.085 a 1 y un fundido en 800 ms. El párrafo acompaña desde +280 ms. Los enlaces están activos desde el primer cuadro. [Portada](../../src/sections/Hero.astro)
- **Permanencia y relevo.** La foto queda quieta entre selecciones. Scroll saca el conjunto por flujo. Al acercarse Confianza, el haz de portada baja de `g=1` hacia reposo y el arco bosque toma el reflejo. El sello acompaña la cabecera. Al volver, el titular permanece disponible y la galería recupera su selección.
- **Interacción y formatos.** Fundidos de 640/800 ms con pausa, paginador, gesto y CTA. Teléfono conserva la secuencia de frases y foto con un ascenso menor. El control existente pausa fotos, luz, ramita y franja, con credenciales desplazables al pausar. En reducido la franja es manual, el sello se acopla de inmediato y el fondo es fijo.
- **Coste.** Preservar prioridad, dimensiones y variantes adaptables de la foto inicial. Leer puntero solo sobre el hero visible y con modo fino. Validar que el primer cuadro conserva contraste y foco. [Componente](../../src/sections/Hero.astro)

## Acto II · Descubrimiento y confianza

### 02 · Confianza · `Trust.astro`, `[data-trust]`

- **Intención y jerarquía.** Recibir a la familia con calma. Intensidad 2. El titular y la primera foto de la persona muestran el gesto de bienvenida. Las razones y la invitación quedan disponibles desde el inicio.
- **Entrada y orden.** Encabezado con revelado vertical en `t=0–760` y apoyo desde +210 ms. La foto principal abre su máscara lateral al entrar en la ventana. Si coincide con el titular, abre desde +140 ms. Una selección toma prioridad sobre esa entrada.
- **Permanencia y relevo.** Las razones permanecen quietas. La salida por scroll expone primero el papel crema y el detalle de manos en Historia. El arco de Confianza recoge el pulso del hero y baja de `g=.85` a `.55` al entregar al arco del retrato. Scroll inverso sostiene el texto y la razón seleccionada.
- **Interacción y formatos.** La fila selecciona la foto, confirma en el medallón y despliega el detalle con 420 ms. Móvil conserva una foto y el texto correspondiente, con cambio a mitad del fundido. Tablet agrupa título y mosaico en su orden vertical. Reducido cambia foto y razón de inmediato.
- **Coste.** Una composición de entrada por sección. El mosaico admite un solo propietario de `translate` y limita el solapamiento al fundido. [Componente](../../src/sections/Trust.astro) · [Galería](../../src/scripts/gallery.ts)

### 03–05 · Historia · `Story.astro`, `#historia`

Una pista sticky, activada cuando el reel alcanza el borde inferior reservado por la cabecera, termina cuando su fondo llega al borde inferior de la ventana. La longitud se expresa con `--story-travel`. La transición del plano usa `sine.inOut`, el texto se abre con `--ease-soft` y la escala queda dentro del encuadre. En flujo, los titulares se revelan con el patrón de sección y las fotos mantienen sus entradas ligadas al scroll. [Composición](../../src/sections/Story.astro) · [Timeline actual](../../src/motion/story.ts)

| Progreso | Cuadro del storyboard | Acción y lectura |
| --- | --- | --- |
| `.00–.12` | Retrato y detalle de manos | Texto entero, detalle y foto ya reconocibles. |
| `.12–.36` | De las manos al jardín | Detalle y retrato se acercan hasta `.30`. El texto saliente se retira entre `.16–.28`. El marco del jardín abre entre `.17–.36`. |
| `.30–.40` | Asentamiento del jardín | El título abre su máscara a partir de `.30` y la descripción entra en `.34`. |
| `.40–.58` | Jardín en lectura | Marco, texto y ambiente en reposo. Ancla `#historia-taller` en `.45`. |
| `.58–.79` | Del jardín al bingo | Texto del jardín cede de `.58` a `.65`. Bingo abre su máscara de `.60` a `.79`, centrada en la mesa y sujeta al radio del panel. |
| `.74–.90` | La mesa y la invitación | Título de `.74` a `.84`. Escala de la foto termina en `.89`. Invitación entra de `.84` a `.90` y queda operable al asentarse. |
| `.90–1` | La alegría de estar juntos | Panel y CTA en reposo. Destinos de compañía y visita en `.90` y `.94`. El flujo continúa a Centro de día. |

#### 03 · Manos · `.story__scene--hands`

- **Intención y encuadre.** Intimidad y autonomía. Intensidad 3. El inicio de Historia muestra texto, retrato y detalle. El detalle atrae primero cuando se alcanza la pista fija. Texto y foto ya están presentes en flujo.
- **Acción.** Pausa de `.00–.12`. Detalle viaja hasta 12 px en el marco amplio o 6 px en teléfono durante `.12–.30`. Retrato gana escala hasta el límite de Historia. Texto puede subir hasta 10 px mientras cede al jardín. Durante el solapamiento `.17–.28` se abre el jardín desde su borde y el plano saliente conserva su marco.
- **Salida, luz y vuelta.** Recibe el crema y el gesto manual de Confianza. Arco izquierda `g=.85` cede antes de quedar cubierto. El jardín recoge el reflejo al comenzar a abrirse. Al volver, el texto y el detalle recuperan sus posiciones. Las anclas quedan bajo la cabecera.
- **Formatos y coste.** Móvil alto en columna, con detalle dentro de la fotografía. Tablet y móvil bajo usan el retrato con asentamiento breve en flujo. Reducido queda el retrato completo y el título visible. Preparar el recorte cuando se acerque, liberar el dibujo del fondo cubierto y mantener el área de layout.

#### 04 · Jardín · `.story__scene--workshop`, `#historia-taller`

- **Intención y encuadre.** Dar aire y tiempo para ver una actividad compartida. Intensidad 4 → 1. Foto de la ronda como plano protagonista. Arranca detrás de su máscara y el título se asienta en el lado de lectura.
- **Acción.** Marco `.17–.36`, titular `.30–.40` y descripción `.34–.40`. Reposo completo `.40–.58`. Ese 18% equivale a unos 282 px de la pista amplia y 170 px de la móvil capturada. Máscara de bingo se abre desde `.60`. El texto del jardín cede antes de que el nuevo marco ocupe su zona.
- **Salida, luz y vuelta.** El arco inferior derecho recibe el reflejo de manos y se asienta a `g=.8` durante la pausa. Transfiere actividad a bingo únicamente mientras ambos planos sean visibles. El retroceso recupera la pausa del jardín. El fragmento dirige a un cuadro asentado y, si se acciona desde teclado, a su encabezado visible.
- **Formatos y coste.** En columna alta la máscara revela con espacio suficiente para el título superior. En flujo, foto y título siguen sus disparadores. En reducido se lee el conjunto completo. Preparar la imagen antes de la transición y limitar simultaneidad de máscaras y canvas.

#### 05 · Bingo y visita · `.story__scene--table`, `#historia-compania`, `#historia-visita`

- **Intención y encuadre.** Pertenencia y permiso para visitar. Intensidad 5 → 1. La imagen del juego se abre desde el recorte central. El título guía hacia el CTA existente al final del cuadro.
- **Acción.** Máscara `.60–.79`, foto interior vuelve a 1 en `.89`, título `.74–.84` y CTA `.84–.90`. El CTA adquiere foco y puntero cuando se presenta por completo. Queda estable hasta el fin de la pista y respeta el siguiente scroll. El gesto de presión es el del CTA compartido.
- **Salida, luz y vuelta.** Bosque y foto ceden al fondo crema de Centro de día, sin mover la invitación durante su pausa. En escritorio el degradado de la foto hace el relevo. El panel móvil conserva el arco bosque a `g=.55` mientras sea visible. Al retroceder por debajo de la pausa, mover el foco al contenedor visible si estaba dentro de la invitación que se cubre. El ancla se resuelve al plano disponible.
- **Formatos y coste.** Móvil alto mantiene panel, título, foto e invitación dentro del alto legible. Si la ventana o el contenido dejan espacio insuficiente, usar el modo en flujo. Reducido deja la invitación visible y navegable. Preparar la imagen con prioridad acorde a su cercanía y liberar los arcos de manos y jardín al quedar cubiertos.

## Acto III · Experiencia y exploración

### 06 · Centro de día · `Day.astro`, `#centro-de-dia`

- **Intención y jerarquía.** Recuperar un ritmo cotidiano tras Historia. Intensidad 2. Titular y actividad visible llevan a la selección. El panel y la foto comienzan con su primera actividad asentada.
- **Entrada y orden.** Encabezado en `0–760` con apoyo desde +210 ms. La foto principal abre su marco al entrar. Una selección gana a la entrada editorial. En carrusel, la foto se funde en 640/800 ms y el rótulo móvil entra a mitad del fundido durante 240 ms.
- **Permanencia y relevo.** El arco crema recoge la salida de Historia a `g=.8` y cede atención al marco del retrato de Enfoque. El conjunto sale con el documento. Al volver, conservar foto y actividad seleccionadas. Hover y foco acompañan la fila sin desplazar sus límites.
- **Formatos y coste.** Tablet usa su orden de texto y mosaico. Teléfono dispone foto y rótulo en columna, y un gesto horizontal explícito cambia la actividad. Reducido cambia ambos de inmediato. Mantener el alto del texto y las proporciones de fotos para que el gesto no mueva la página. [Componente](../../src/sections/Day.astro)

### 07 · Enfoque · `Approach.astro`, `#enfoque`

- **Intención y jerarquía.** Descanso y reconocimiento de la persona. Intensidad 3 → 1. Retrato dentro de su arco como protagonista. Encabezado y principios ya disponibles para lectura.
- **Entrada y orden.** El titular abre en `0–760`. El retrato le sigue desde +140 ms si comparte ventana y ya está decodificado, o abre al cruzar su propio umbral. La máscara del retrato dura 800 ms y conserva el radio. Los principios y las ilustraciones se mantienen en su posición.
- **Permanencia y relevo.** El bosque recoge la foto anterior con un reflejo tenue `g=.65`. Se fija al asentarse el retrato. Programa entra a través del fondo crema y del orden editorial tras la última línea de Enfoque. Al volver, retrato y texto aparecen completos. Foco y CTA se resuelven de inmediato.
- **Formatos y coste.** En tablet el retrato recoge la mirada antes de recorrer los principios. En teléfono abre un 25% de su marco y deja las tarjetas en flujo. Reducido conserva el encuadre íntegro. [Componente](../../src/sections/Approach.astro)

### 08 · Programa · `Program.astro`, `#programa`

- **Intención y jerarquía.** Pasar de un retrato al abanico de actividades. Intensidad 2. Titular, primera fotografía de actividad y tarjetas forman una composición editorial. Textos en su posición de lectura.
- **Entrada y orden.** Titular en `0–760` y apoyo desde +210 ms. Hasta dos fotos visibles pasan de 1.075 a 1 durante 800 ms con separación de 70 ms. Tarjetas de texto y arte mantienen su lugar. Foco o ancla presentan el conjunto completo.
- **Permanencia y relevo.** Desde Enfoque reaparece la luz en crema con `g=.7` junto a la composición. Programa y Recorrido comparten el fondo y el intervalo de `--space-section`. El arco de Programa cede fase en ese tramo, sin crear un corte de superficie. Salida y retroceso por flujo con tarjetas ya asentadas.
- **Formatos y coste.** En tablet el desfase corresponde a la composición visible. En teléfono se asienta la primera foto y el resto se lee en columna. Reducido muestra fotos y texto en reposo. Preparar solo imágenes visibles y evitar cambios de tamaño del marco. [Componente](../../src/sections/Program.astro) · [Espaciado compartido](../../DESIGN.md#espaciado)

### 09 · Recorrido · `Tour.astro`, `#recorrido`

- **Intención y jerarquía.** Hacer reconocible el lugar antes de visitarlo. Intensidad 3 → 1. El acceso lleva del sendero de la portada a la disposición actual de fotos. Los rótulos y la invitación enmarcan lo que se ve.
- **Entrada y orden.** Titular en `0–760` y apoyo desde +210 ms. Al entrar el primer marco amplio, la imagen abre lateralmente en 800 ms. La segunda foto sigue 70 ms después si comparte ventana. Vidrio y rótulo permanecen sobre la geometría final. Carril móvil listo para interacción en su primera foto.
- **Permanencia y relevo.** El arco de Recorrido recoge la fase crema de Programa a `g=.75`. La pausa en «Ven a recorrerlo» reduce su actividad y deja entrar el bosque de Testimonios. Fotos y CTA salen con el flujo y conservan su estado al volver. El CTA responde por presión y foco.
- **Formatos y coste.** Máscaras discretas en las fotos amplias de tablet. Teléfono prioriza desplazamiento horizontal nativo, paginación y pausa. Reducido mantiene selección sin desplazamiento suave. El vidrio prepara geometría de lente cuando se acerca la foto y conserva la caché. [Componente](../../src/sections/Tour.astro) · [Óptica](../../src/scripts/glass.ts)

## Acto IV · Tranquilidad y conversión

### 10 · Testimonios · `Testimonials.astro`, `#testimonios`

- **Intención y jerarquía.** Dar espacio a las voces de las familias. Intensidad 1. Título y reseña legible en su posición final al llegar. El papel claro sobre el bosque orienta el paso desde Recorrido.
- **Entrada y orden.** Revelado de título en 640 ms, con apoyo desde +210 ms. Carril disponible en su posición final. La lectura tiene autoavance de 12 s. «Leer reseña» abre el popover inmediatamente con ajuste local de opacidad y posición en 160 ms.
- **Permanencia y relevo.** Bosque `g=.5` detrás del encabezado, queda en reposo durante la lectura. El carril mantiene posición al regresar del FAQ. Salida por flujo cuando entra el encabezado claro siguiente. Escape y cierre restauran foco y el autoavance respeta lectura, navegación y pausa.
- **Formatos y coste.** Móvil conserva el borde de la próxima reseña y carril nativo. Tablet usa los grupos de paginación de su ancho. Reducido abre reseña y selecciona grupo de inmediato. Mantener el alto de la reseña más larga y el trabajo óptico acotado a controles. [Componente](../../src/sections/Testimonials.astro)

### 11 · Preguntas frecuentes · `Faq.astro`, `#preguntas`

- **Intención y jerarquía.** Resolver una decisión concreta. Intensidad 1. El titular abre en 640 ms. Preguntas y CTA se leen al llegar.
- **Entrada y orden.** La activación de un `summary` cambia el estado y el icono al inicio. El vidrio se asienta durante 420 ms. La respuesta alcanza su altura natural durante 320 ms donde el navegador admite interpolación. Las columnas mantienen un grupo cada una y el cierre devuelve el espacio con el encabezado ya asentado.
- **Permanencia y relevo.** Tras el bosque de Testimonios, el arco crema en `g=.45` termina su recorrido antes de la lectura sostenida. Las respuestas conservan estado al volver. La salida a Comunidad se hace por contraste del panel y su fondo. La invitación permanece operable en todo el tramo.
- **Formatos y coste.** Móvil prioriza la columna de preguntas y su espacio de toque. Reducido y respaldo de CSS presentan la altura final inmediatamente. El foco visible rodea la tarjeta. Limitar el cambio de layout a la columna y agrupar los recálculos de disparadores afectados. [Componente](../../src/sections/Faq.astro)

### 12 · Comunidad · `Community.astro`, `#comunidad`

- **Intención y jerarquía.** Cerrar el recorrido con una muestra humana del día a día. Intensidad 2. Título y primera vista previa conducen a sus enlaces. El panel claro recoge el último tramo del FAQ.
- **Entrada y orden.** Titular en `0–640` con apoyo desde +210 ms. Las vistas visibles asientan desde 14 px en móvil y 22 px en amplio, con hasta 140 ms de desfase en el grupo. Los iconos de reproducción llevan a los enlaces existentes.
- **Permanencia y relevo.** Luz interior en `g=.6` que se asienta al llegar las vistas. El fondo bosque exterior continúa a Contacto y desciende de `g=.5` a reposo. El grupo sale por flujo, queda asentado en retroceso y los estados de hover y foco responden en el vidrio local.
- **Formatos y coste.** Agrupar según el número de vistas visibles de tablet. Móvil presenta su vista principal y el enlace de TikTok con un asentamiento breve. Reducido deja el grupo fijo. Mover el marco solo mientras se asienta y actualizar el filtro óptico al cambiar geometría. [Componente](../../src/sections/Community.astro)

### 13 · Contacto · `Community.astro`, `#contacto`

- **Intención y jerarquía.** Convertir interés en una acción sencilla. Intensidad 0 en scroll. Datos de visita, teléfono, ubicación, correo y redes aparecen juntos en su posición final, con la marca como referencia.
- **Entrada y permanencia.** El footer queda legible cuando entra su borde o cuando se llega por ancla. La luz ya viene bajando desde Comunidad y queda fija. La respuesta se limita al icono, contorno o película de cada enlace al accionarlo.
- **Relevo y formatos.** Cierra sobre el mismo bosque. En retroceso devuelve a la última vista de Comunidad con su foco navegable. Tablet reordena sus columnas según CSS y móvil muestra los datos en vertical. Reducido conserva respuesta instantánea y foco. Los enlaces mantienen sus destinos nativos y el footer permite reposo del render. [Componente](../../src/sections/Community.astro)

## Alcance aprobado en el Checkpoint A

- Prototipar Hero → Confianza → Historia. Las tres escenas prueban el primer cuadro del hero, una galería con rótulo, una transición fija, el respaldo en flujo y el enlace hacia Centro de día.
- Dar a la pausa del jardín el tramo `.40–.58`, conservar el final de Historia para leer y agendar, y someter ambos intervalos a scroll lento, rápido e inverso.
- Dar a la pausa de Hero alcance sobre credenciales y luz. En el resto del recorrido, la actividad ambiental se asienta al acabar su gesto y se suspende en planos ocultos.
- Verificar en el prototipo los tres riesgos dominantes. La máscara debe mantener radio, encuadre y texto legible al invertir. El ticker compartido debe igualar o mejorar el comportamiento medido y respetar scroll nativo. Cajón móvil y anclas de Historia deben seguir entregando el foco a la acción visible. [Pruebas y rendimiento de referencia](AUDIT.md)

## Checkpoint B · Prototipo implementado

El prototipo abarca la apertura, Confianza y las tres escenas de Historia, con el paso de luz hacia Centro de día. Portada y Confianza usan revelados de texto a opacidad plena y el fundido de la foto protagonista. El menú conserva la acción nativa del popover y su salida usa 420 ms. La pausa de portada incluye fotos, luz, ramita y credenciales. Al pausarla, la franja admite gesto y teclado. [Comparación visual](prototipo.webp)

- **Lectura y continuidad.** Al 56% de la pista, el texto del jardín pasó de aproximadamente .35 de opacidad en el sitio publicado a 1 en el prototipo, en las dos ventanas comparadas. El cuadro mantuvo su posición entre 43% y 56% en las muestras y volvió al retroceder. En el cuadro final del móvil alto, el navegador dibujó solo el arco de bingo, frente a los tres de la línea base. [Comparación visual](prototipo.webp) · [Auditoría de origen](AUDIT.md)
- **Interrupciones.** Al activar movimiento reducido dentro de la pista, la primera versión del prototipo volvía al retrato. Se corrigió leyendo la posición de scroll antes de desmontar el formato fijo. En la recarga sin fragmento, el arranque delega la posición al navegador. Se verificaron regreso al jardín, anclas directas, foco en la invitación alcanzada por teclado y retorno de foco al cubrirla. También se verificó reabrir el menú durante su salida y cerrarlo con Escape. [Historia](../../src/motion/story.ts) · [Cabecera](../../src/scripts/header.ts)
- **Formatos y alternativas.** Chromium en 1440 × 1000, tablet táctil de 820 × 1180, móvil de 390 × 844 y móvil bajo de 375 × 667. El CTA del panel final cabe también en los umbrales de 320 × 704 y 992 × 672. WebKit de Playwright comprobó la llegada al jardín y el cambio a movimiento reducido en escritorio y móvil emulado. La portada usa máscara CSS al perder WebGL y recupera su bisel al restaurarlo. Los demás arcos tienen respaldo SVG. El menú y las credenciales funcionan con JavaScript desactivado. [Luz de fondo](../atmosfera.md)

Se reutilizó el recorrido controlado de 11.45 s con tres contextos nuevos por tamaño, Chromium headless y WebGL por software. Los datos de móvil son de emulación. La comparación mide el coste en el mismo entorno. [Método de referencia](AUDIT.md#rendimiento-de-referencia)

| Mediana o rango | Escritorio base → prototipo | Móvil alto base → prototipo |
| --- | ---: | ---: |
| p95 del intervalo entre cuadros | 33.4 → 33.3 ms | 16.8 → 16.8 ms |
| p95 en retroceso de Historia | 50 → 33.4 ms | 16.8 → 16.8 ms |
| Tiempo de tareas del hilo principal | 179.9 → 166.2 ms/s | 141.8 → 130.9 ms/s |
| Llamadas WebGL/s en Hero en reposo | 120.9 → 57.4 | 120.8 → 55.5 |
| Llamadas WebGL/s en avance por Historia | 49.4 → 25.8 | 58.4 → 31.8 |
| LCP local mediano | 208 → 208 ms | 152 → 168 ms |
| CLS del recorrido | .0041–.0092 → .0041–.0090 | 0 → 0 |

Ambas versiones registraron cero tareas de al menos 50 ms durante el recorrido. En el arranque de escritorio se observó una tarea de 92 ms en la base y cero en la última compilación. En móvil emulado hubo dos por versión, de 52 y 57 ms en la base y de 56 y 71 ms en el prototipo. El LCP de móvil emulado osciló entre 140 y 188 ms en la última compilación. Quedan para la validación posterior la traza de arranque, la GPU y la respuesta táctil en dispositivos físicos.

Los patrones del prototipo se aplicaron al resto del recorrido tras la indicación de completar el proyecto. [Patrones del sistema](MOTION.md#patrones)

## Estado al cerrar Fase 7

- **Centro de día, Enfoque y Programa.** Centro de día usa el relevo foto–rótulo de las galerías de apertura y mantiene su panel listo para seleccionar. El retrato toma la máscara de Enfoque cuando está disponible. Programa asienta solo las fotos del grupo visible. El contenido de tarjetas está desde el primer cuadro.
- **Recorrido, Testimonios y FAQ.** Recorrido abre las dos fotos de acceso cuando su composición amplia entra en pantalla. En móvil y en Testimonios permanecen los carriles con scroll snap nativo. La reseña abre con 4 px de recorrido y 160 ms. La respuesta de FAQ conserva su altura natural y la curva de desaceleración compartida.
- **Comunidad y Contacto.** Las vistas de Comunidad forman un solo grupo con hasta 135 ms de desfase. Contacto se presenta en reposo y el estado de interacción se concentra en sus iconos. Los arcos usan relevos acotados y descansan sobre la última composición. [Recorrido completo](recorrido-final.webp) · [Validación](QA.md)
