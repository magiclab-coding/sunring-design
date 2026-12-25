# SunRing Design · 0.10.1

Arrastra para girar, usa la rueda para ampliar y el botón central o la mano para desplazar. En pantallas táctiles, desliza en vertical para recorrer la página, empieza en horizontal o mantén pulsado para girar, y usa dos dedos para desplazar y ampliar. El doble toque recupera la vista inicial.

La distribución estática incluye una copia de camera.js de SunEngine 0.6.0 (94fa99e). Al actualizar el controlador, sincroniza dist/camera.js y revisa ambos renderizadores. El control frontal y el giro de las articulaciones siguen siendo propios del anillo.

Taller paramétrico de relojes solares anulares. Abre `dist/index.html` y selecciona mes y día de un año común. En el móvil, el collar gira hasta la fecha del calendario exterior. En el fijo, una guía naranja señala la lectura en la pared interior. El patrón 2D también muestra la selección. Los SVG para láser contienen únicamente el grabado permanente.

## Modelos y montaje

| Preajuste | Exterior × interior × ancho | Montaje |
| --- | --- | --- |
| Fijo | 23 × 20 × 14 mm | Cuerpo de una pieza con dos muescas de suspensión, abertura avellanada y sol grabado |
| Móvil simple | 24 × 20 × 14 mm | Cuerpo con labio integral, collar giratorio y retenedor |
| Móvil doble | 24 × 20 × 14 mm | Dos collares independientes sobre el mismo cuerpo |

Las dimensiones del fijo y del móvil simple proceden de las fichas [Helios II](https://www.helios-sonnenuhren.de/en/helios-solar-ring-ii) y [Helios I](https://www.helios-sonnenuhren.de/en/helios-solar-ring-i?sku=BR006). El doble es una variante propia. Las cotas excluyen el enganche.

Apoyar la cadena en las dos muescas de los cantos. El móvil simple reserva el 32 % de la anchura para la pista. Los meses de enero a junio y de julio a diciembre se graban en hombros opuestos. En el interior se leen las curvas AM/PM. La localidad y la latitud se graban en grados y minutos. El fijo conserva la escala anual por meses.

El ancho admite 10 mm y la pared radial **total** admite 1 mm, incluido el collar. En el móvil, introducir el collar A desde el extremo abierto, seguido del B cuando corresponda. Alinear las muescas y fijar el retenedor sobre su asiento. El diseño propone 0,10 mm de juego radial por lado y 0,06 mm radial en el asiento para adhesivo. A 10 mm de ancho, el juego axial nominal en cada extremo del collar es 0,06 mm. Comprobar tolerancias, recubrimiento, ajuste y resistencia en una muestra del material elegido.

Elegir la pieza en «Al arrastrar» y arrastrar sobre el visor. Los controles angulares permiten un ajuste fino relativo al mes seleccionado. Activar «Despiece» para identificar los componentes. En OpenSCAD seleccionar `pieza`, renderizar con F6 y exportar cada sólido individualmente.

En el patrón el eje X mide el arco desde +Y, horario en el interior y antihorario en el exterior visto desde +Z. El eje Y mide desde el borde +Z. El plano de referencia incorpora reglas fuera del área útil.

## Grabado editable

En Inscripciones descarga cada superficie por separado. Conserva el tamaño de página en milímetros y el viewBox. Vuelve a importar un SVG simple de hasta 1,5 MB en la misma superficie. Se admiten grupos, texto y geometría vectorial básica con estilo en cada elemento. Convierte las fuentes a trazados para el láser. El punto solar y las ayudas de lectura quedan fuera del archivo. Cada edición se conserva localmente por modelo y superficie y se suspende si cambia la configuración geométrica o geográfica. Revisa manualmente los dibujos externos y guarda una copia antes de recuperar el original.

## Registro de mecanizados

En Inscripciones, selecciona el collar o el exterior del fijo para editar el motivo solar. El registro de cada superficie se mide desde el enganche, de 0° a 360°. El giro se aplica solo al dibujo. «SVG por capas» conserva el ángulo de montaje, las seis capas de Inkscape y los márgenes de las reglas. Para láser usa «SVG láser» y verifica el recorte de los trazos al cruzar el cierre.

El análisis de interferencias usa una máscara rasterizada de hasta 36 píxeles/mm. La guía describe las limitaciones y el flujo de Inkscape. Pruebas de navegador en tests/taller.py y tests/registro.py con Playwright y Chromium.

El visor WebGL reduce resolución y omite el rebote secundario durante los gestos. Si WebGL no está disponible utiliza Canvas 2D. La guía incluye el montaje y las limitaciones de calibración.

El flujo de GitHub Actions ejecuta `tests/solar.py`, `tests/taller.py` y `tests/registro.py` en `develop`, en `main` y en cada pull request. Solo publica el contenido de `dist` al integrar en `main`, y únicamente si las tres pruebas pasan.


En SunMagic 0.8.0 la barra incluye [SunShadow](https://magiclab-coding.github.io/sunmagic/shadow/). El enlace abre el taller en la ventana principal incluso desde el anillo integrado.
