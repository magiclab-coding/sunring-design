# SunRing Design

Taller paramétrico de relojes solares anulares. Abre `dist/index.html` en un navegador con WebGL. La aplicación calcula la hora solar aparente para el día 15 de cada mes.

## Modelos y montaje

| Preajuste | Exterior × interior × ancho | Montaje |
| --- | --- | --- |
| Fijo | 23 × 20 × 14 mm | Cuerpo con taladro axial, rebajes y estribo de alambre conformado |
| Móvil simple | 24 × 20 × 14 mm | Cuerpo con labio integral, collar giratorio y retenedor |
| Móvil doble | 24 × 20 × 14 mm | Dos collares independientes sobre el mismo cuerpo |

Las dimensiones del fijo y del móvil simple proceden de las fichas [Helios II](https://www.helios-sonnenuhren.de/en/helios-solar-ring-ii) y [Helios I](https://www.helios-sonnenuhren.de/en/helios-solar-ring-i?sku=BR006). El doble es una variante propia. Las cotas excluyen el enganche.

En el fijo, pasar el tramo recto del alambre por el taladro y conformar el segundo brazo tras el montaje. Acabar y cerrar los extremos según el proceso de joyería elegido. En el móvil, introducir el collar A desde el extremo abierto, seguido del B cuando corresponda. Alinear las orejetas y fijar únicamente el retenedor sobre su asiento. El modelo propone 0,10 mm de juego radial por lado, 0,18 mm axial en los extremos de los collares y 0,06 mm radial en el asiento para adhesivo. Validar rebabas, acabado, espesor del recubrimiento, giro y resistencia en una muestra física.

Elegir la pieza en «Al arrastrar» y arrastrar sobre el visor. Los controles angulares permiten un ajuste fino relativo al mes seleccionado. Activar «Despiece» para identificar los componentes. En OpenSCAD seleccionar `pieza`, renderizar con F6 y exportar cada sólido individualmente.

En el patrón el eje X mide el arco desde +Y en sentido antihorario visto desde +Z. El eje Y mide desde el borde +Z. El plano de referencia incorpora reglas fuera del área útil. El SVG de grabado conserva las dimensiones en milímetros. Convertir rótulos tipográficos a trazados antes de usar un controlador láser que no interprete fuentes.

El flujo de GitHub Actions publica el contenido de `dist` al integrar en `main` con Pages configurado para GitHub Actions.
