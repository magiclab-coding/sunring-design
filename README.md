# SunRing Design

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

En el patrón el eje X mide el arco desde +Y en sentido antihorario visto desde +Z. El eje Y mide desde el borde +Z. El plano de referencia incorpora reglas fuera del área útil. El SVG de grabado conserva las dimensiones en milímetros. Convertir rótulos tipográficos a trazados antes de usar un controlador láser que no interprete fuentes.

El flujo de GitHub Actions publica el contenido de `dist` al integrar en `main` con Pages configurado para GitHub Actions.
