**Español** · [English](README.en.md)

# SunRing Design · 0.21.0

Arrastra para girar, usa Ctrl + ruleta (⌘ + ruleta en Mac) para ampliar y el botón central o la mano para desplazar. La ruleta sola desplaza la página. En pantallas táctiles, desliza en vertical para recorrer la página, empieza en horizontal o mantén pulsado para girar, y usa dos dedos para desplazar y ampliar. El doble toque recupera la vista inicial.

La distribución estática incluye una copia de camera.js de SunEngine 0.6.0 (94fa99e). Al actualizar el controlador, sincroniza dist/camera.js y revisa ambos renderizadores. El control frontal y el giro de las articulaciones siguen siendo propios del anillo.

Taller paramétrico de relojes solares anulares. Abre `dist/index.html` y selecciona mes y día de un año común. En el móvil, el collar gira hasta la fecha del calendario exterior. En el fijo, una guía naranja señala la lectura en la pared interior. El patrón 2D también muestra la selección. Los SVG para láser contienen únicamente el grabado permanente.

## Modelos y montaje

| Preajuste | Exterior × interior × ancho | Montaje |
| --- | --- | --- |
| Fijo | 23 × 20 × 14 mm | Cuerpo de una pieza con dos muescas de suspensión, abertura avellanada y sol grabado |
| Móvil simple | 24 × 20 × 14 mm | Cuerpo con labio integral, collar giratorio y retenedor |
| Móvil doble | 24 × 20 × 14 mm | Dos collares independientes, un aro desmontable en cada extremo y, desde unos 17,3 mm de ancho, un aro central |

Las dimensiones del fijo y del móvil simple proceden de las fichas [Helios II](https://www.helios-sonnenuhren.de/en/helios-solar-ring-ii) y [Helios I](https://www.helios-sonnenuhren.de/en/helios-solar-ring-i?sku=BR006). El doble es una variante propia. Las cotas excluyen el enganche.

Hay cinco opciones de colgante: muescas en U para una cadena, asa de quita y pon que se engancha en ellas, pomo giratorio, frontón calado con argolla y sin colgante, solo con dos marcas en lo más alto. El punto de cuelgue se aparta del centro para quedar sobre el centro de gravedad. El móvil simple reserva el 32 % de la anchura para la pista. Los meses de enero a junio y de julio a diciembre se graban en hombros opuestos. En el interior se leen las curvas AM/PM. AM y PM no pasan del ancho de una hora de dos cifras. La localidad y la latitud se graban en grados y minutos. El fijo conserva la escala anual por meses.

La boca del avellanado es redonda sobre la superficie curva. Una broca cónica la dejaría ovalada, así que pide fresado CNC o impresión. En paredes muy gruesas pasa poco a poco al cono recto.

### Pedestal

Anillo grande sobre un soporte, de 80 mm a 1 m de diámetro y 300 mm de partida. El ancho es siempre 0,95 diámetros, porque con menos se pierden horas en los solsticios.

- **Base fija**, la de partida: el eje del anillo es paralelo al de la Tierra. Hay que nivelar y orientar la base.
- **Base giratoria:** el anillo va horizontal. Se gira hasta que la luz cae en la línea de la fecha y se lee la hora, en una escala para AM y otra para PM. Solo hay que nivelar. Cerca del mediodía solar es mucho menos precisa que la fija. El grabado no es el mismo: elige la base antes de fabricar.
- **Pedestal:** Armilar, Lámina, Piedra, Trípode u Horquilla. Con la base fija, Piedra llega a 55° de latitud y Lámina a 66°. El trípode es para anillos de hasta unos 400 mm.
- **Lectura con base fija:** con «Aro» se pone la fecha y se lee la hora oficial de invierno. Con «Punto» no se ajusta nada y se lee la hora solar. La giratoria no lleva aro: la hora oficial o la solar va ya en las curvas.
- **Ciudades:** hasta seis más, en «Lugar de uso». Cada una lleva su fila de cifras. Con ciudades la hora es siempre la oficial.
- **Hora oficial:** sale del atlas y se puede cambiar a mano. `tools/zonas.py` genera `dist/zonas.js` a partir de la base de IANA; necesita `pip install timezonefinder`.
- **Piezas:** cuerpo, dos medios aros, dos boquillas y las del soporte elegido. Cada una sale en OpenSCAD, en su sitio del montaje.
- **Láser:** interior, exterior, aro y rosa de la base.
- **Sin probar** con piezas reales. La resistencia del soporte y su sujeción al suelo no están calculadas.

El código está en `dist/pedestal*.js` y `dist/soportes.js`. Cada soporte se describe una vez y de ahí salen el dibujo 3D, OpenSCAD y la comprobación de sombras y choques.

### Ángulo base

«Automático» calcula la altura del orificio para la latitud del lugar: la mitad de la mayor altura del Sol en el fijo y un 21 % en los móviles. A menos de 14° del ecuador, los móviles usan 45°, porque el Sol pasa casi por el cenit. En el doble usa la ciudad A. Escribir un ángulo a mano lo desmarca. Los diseños anteriores conservan el suyo.

### Escala interior

- **Orden de los meses:** «De enero a diciembre» da una fila a cada día. «Ida y vuelta» va de un solsticio al otro y vuelve, con dos fechas por fila. «Automático» usa la primera cuando caben los doce nombres, desde unos 17 mm de ancho en el fijo y el móvil simple.
- **Líneas de meses:** marcan el día 15. Pueden llevar todos los nombres que quepan, solo algunos o ninguno, y también se pueden quitar.
- **Ancho:** la gráfica ocupa todo el que dejan las cifras de las horas, sin perder lecturas ni entrar en las muescas.
- **Piezas ya hechas:** desde la 0.21.0 la escala cambia de sitio. Conserva los archivos con los que se fabricó cada anillo.

El calendario exterior va siempre de ida y vuelta, porque el collar gira hasta junio y vuelve hasta diciembre.

### Móvil doble

- **Collares:** desde unos 17,3 mm de ancho, cada collar mide lo que pide el avellanado de su agujero, 2,76 mm con la abertura de 0,4 mm. Una abertura mayor los ensancha.
- **Dos posiciones:** en «Simulación solar» se elige el calendario A o B, cada uno con su ciudad. La cámara, el rayo y la lectura pasan a ser los de ese collar.
- **Aros de acero:** el resto del ancho se reparte en tres aros iguales, de 3,8 mm como mínimo. Tienen también el mismo grosor y los tres se desmontan.
- **Aro central a medida:** en «Medidas y acabado», «Grosor del aro central» fija su ancho, desde 2 mm. Los dos aros extremos se reparten el resto y conservan al menos 3 mm. Así cabe desde unos 13,6 mm de ancho. Con meses a los dos lados del collar, la letra mide lo mismo en ambos y la fija el aro más estrecho: con 2 mm queda en unos 0,5 mm de alto.
- **Calendario:** la opción «Meses» los pone a los dos lados de cada collar o a uno solo. A los dos lados, julio a diciembre queda en uno y enero a junio en el otro, con una muesca de índice en cada borde. A un lado, los doce van en el aro del extremo. «En los extremos» lleva los meses a los dos aros de fuera, con letra de hasta 1,2 mm, y graba en el aro central una línea por mes que lo cruza de lado a lado. Las líneas de A y B van seguidas si no se cruzan; si se cruzan, las de B van a trazos.
- **Ciudad por fuera:** cada aro extremo lleva el nombre de su ciudad y, si caben con letra de 0,55 mm o más, las coordenadas. Los dos lados comparten letra y posición. «Ciudad por fuera», en «Medidas y acabado», las pone arriba, junto al colgante, o abajo, o las quita. «Automático» prefiere abajo, donde hay más sitio. El fijo tiene la misma opción y graba la ciudad en horizontal, encima o debajo del Sol.
- **Collares juntos:** la opción «Collares» quita el aro central. Con los meses a los dos lados, el segundo medio año va en el aro opuesto y se lee por encima del otro collar.
- **Chaveta:** una sola, de una cara circular a la otra, abajo y frente al colgante. Encaja en el cuerpo y en los tres aros de acero, y no se ve por fuera salvo en las dos caras. Bajo los collares va rebajada para que giren.
- **Montaje:** desliza por +Z el aro central, el collar A y su retenedor. Por −Z entran el collar B y el suyo. Pon abajo la ranura interior de los collares, mete la chaveta por una cara y gira los collares a su fecha.
- **Desmontaje:** con los collares en su fecha, la chaveta no puede salir. Los dos retenedores se fijan con apriete o con un adhesivo reversible.
- **Anillos estrechos:** si el avellanado no cabe en el collar, se achata a lo ancho y deja 0,12 mm de borde. A lo largo conserva los 60°.

El ancho mínimo es 10 mm y la pared radial **total** mínima es 1 mm, incluido el collar. En el móvil simple, introducir el collar desde el extremo abierto. Alinear las muescas y fijar el retenedor sobre su asiento. El diseño propone 0,10 mm de juego radial por lado y 0,06 mm radial en el asiento para adhesivo. A 10 mm de ancho, el juego axial nominal en cada extremo del collar es 0,06 mm. Comprobar tolerancias, recubrimiento, ajuste y resistencia en una muestra del material elegido.

La rosa de los vientos de la esquina del visor enseña hacia dónde mira el anillo cuando da la hora. El punto dorado es el Sol y la muesca, el orificio. La cuña dorada y «Giro» indican cuánto se aparta el orificio del Sol para que el rayo caiga en su fecha. De noche el Sol queda hueco. Gira con la cámara, la fecha y la hora, y en el doble usa la ciudad de la cara elegida.

La fecha se elige en «Simulación solar» con Mes, Día o el deslizador «Fecha». El anillo y los collares se colocan solos en esa fecha. Activar «Despiece» para identificar los componentes. En OpenSCAD seleccionar `pieza`, renderizar con F6 y exportar cada sólido individualmente.

En el patrón el eje X mide el arco desde +Y, horario en el interior y antihorario en el exterior visto desde +Z. El eje Y mide desde el borde +Z. El plano de referencia incorpora reglas fuera del área útil.

El botón **Perspectiva**, a la derecha del visor, alterna entre la perspectiva y la vista en paralelo, donde las medidas no se deforman. La elección se recuerda y vale para los cinco talleres.

## Tamaños

| Medida | Mínimo | Máximo |
| --- | --- | --- |
| Diámetro exterior | 20 mm | 1000 mm |
| Ancho | 10 mm | 2000 mm, y no más de dos diámetros |
| Pared total | 1 mm | 300 mm, y no más del 35 % del diámetro |

- **Escala.** Hasta 120 × 40 × 5 mm nada cambia. Por encima, el anillo se calcula reducido y se amplía al exportar. Letras, trazos, muescas, chaveta y holguras crecen a la vez.
- **Abertura, espesor óptico y juego radial.** Siguen a la escala. Después se pueden ajustar a mano.
- **Archivos.** Los SVG y DXF salen a tamaño real. En OpenSCAD, `escala` multiplica todas las cotas del archivo.
- **Avisos.** El taller avisa si la pared o el ancho tapan demasiadas horas de sol, o si la mancha del Sol queda grande para el ancho elegido.
- **Sin probar** con piezas reales. En un anillo de 1 m, comprueba el peso, la suspensión y las tolerancias con quien lo fabrique.

## Grabado editable

En **Grabado** descarga cada superficie por separado. Conserva el tamaño de página en milímetros y el viewBox. Vuelve a importar un SVG simple de hasta 1,5 MB en la misma superficie. Se admiten grupos, texto y geometría vectorial básica con estilo en cada elemento. Convierte las fuentes a trazados para el láser. El punto solar y las ayudas de lectura quedan fuera del archivo. Cada edición se conserva localmente por modelo y superficie y se suspende si cambia la configuración geométrica o geográfica. Revisa manualmente los dibujos externos y guarda una copia antes de recuperar el original.

**Idioma del grabado**, en «Medidas y acabado», decide en qué idioma se graban los meses y las letras de los puntos cardinales. Empieza en el de la página y se guarda con el proyecto.

## Archivos para láser

**Exportar**, y después **Todo para láser · ZIP**, descarga el interior, el exterior y los collares en SVG y en DXF. Los archivos van en milímetros, por capas y con las letras como contornos.

- **Capas.** `grabado` (negro) son líneas y `cifras` (verde) se rellena. `referencia` (azul) marca los bordes, los agujeros y las ventanas, y no se graba.
- **Exterior y collares.** Sirven con eje rotatorio. `leeme.txt` da el diámetro de cada uno.
- **Interior.** Está visto desde dentro y necesita un láser que alcance esa cara.
- **Sin probar** en un láser real. Prueba antes la potencia en un recorte.

`dist/laser.js` es el convertidor de SunEngine ya empaquetado. Si cambia, genéralo otra vez con Node 22 o posterior:

```bash
sh tools/laser.sh ../sunengine
```

## Textos en dos idiomas

Los textos de la página están en `dist/i18n/es` y `dist/i18n/en`, un archivo por zona. `python3 tests/idiomas.py` falla si falta alguno en uno de los dos idiomas.

## Registro de mecanizados

En **Grabado**, selecciona el collar o el exterior del fijo para editar el motivo solar. El registro de cada superficie se mide desde el enganche, de 0° a 360°. El giro se aplica solo al dibujo. «SVG por capas» conserva el ángulo de montaje, las seis capas de Inkscape y los márgenes de las reglas. Para láser usa «SVG láser» y verifica el recorte de los trazos al cruzar el cierre.

El análisis de interferencias usa una máscara rasterizada de hasta 36 píxeles/mm. La guía describe las limitaciones y el flujo de Inkscape. Pruebas de navegador en tests/taller.py, tests/registro.py, tests/doble.py, tests/laser.py, tests/rosa.py y tests/tamano.py con Playwright y Chromium.

El visor WebGL reduce resolución y omite el rebote secundario durante los gestos. Si WebGL no está disponible utiliza Canvas 2D. La guía incluye el montaje y las limitaciones de calibración.

El flujo de GitHub Actions ejecuta `tests/solar.py`, `tests/taller.py`, `tests/registro.py`, `tests/doble.py`, `tests/laser.py`, `tests/rosa.py`, `tests/tamano.py` y `tests/pedestal.py` en `develop`, en `main` y en cada pull request. Solo publica el contenido de `dist` al integrar en `main`, y únicamente si todas las pruebas pasan.


En SunMagic 0.8.0 la barra incluye [SunShadow](https://magiclab-coding.github.io/sunmagic/shadow/). El enlace abre el taller en la ventana principal incluso desde el anillo integrado.
