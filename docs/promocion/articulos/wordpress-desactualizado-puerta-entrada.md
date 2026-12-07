# Tu WordPress desactualizado es la puerta de entrada

**BORRADOR — pendiente de aprobación de Isaac antes de publicar en ningún sitio.**

Tu web funciona y no da errores. Entonces, ¿para qué tocarla? Porque un WordPress desactualizado es la forma más común de que un sitio pequeño acabe hackeado. Los ataques son automáticos: buscan versiones viejas con fallos conocidos y entran solos. La puerta no es tu contraseña: es ese plugin que no actualizas desde 2024.

## Por qué una versión vieja es un riesgo real

Cada actualización de WordPress, de un plugin o de un tema corrige fallos de seguridad además de añadir funciones. Y cuando se publica, el fallo que corrige queda documentado en público. A partir de ahí, cualquiera puede buscar sitios con la versión vulnerable y explotarla. Un plugin con dos años sin actualizar no es "estable": es una lista de fallos conocidos esperando a que alguien los pruebe.

Lo que pasa después suele ser silencioso: la web redirige visitantes a páginas de apuestas, aparecen enlaces ocultos que Google detecta y te penaliza, se crean usuarios administradores que no reconoces, o tu servidor se usa para enviar spam y tu dominio acaba en listas negras. Te enteras por un cliente o porque tu hosting suspende la cuenta. Arreglarlo cuesta más que haber actualizado a tiempo.

## Comprueba tu versión en 1 minuto

1. **En el panel.** Entra a tuweb.com/wp-admin y mira "Actualizaciones": ves la versión del core, de cada plugin y de cada tema, y cuáles tienen actualización pendiente.
2. **En el código de la web.** Abre tu web, pulsa Ctrl+U y busca "generator". Si aparece algo como `WordPress 6.4`, esa es tu versión pública. Muchos sitios la ocultan; si no aparece, no significa que estés actualizado, solo que no se ve desde fuera.

Si alguna vía muestra una versión anterior a la última publicada en wordpress.org, estás desactualizado.

## Qué hacer: actualizar sin romper nada

1. **Haz un respaldo antes de tocar nada.** Archivos y base de datos. Un respaldo que nunca probaste no es un respaldo.
2. **Actualiza en orden: plugins primero, temas después, core al final.** Los plugins acumulan la mayoría de los fallos.
3. **Actualiza de uno en uno y revisa la web entre cada uno.** Si algo se rompe, sabrás qué lo rompió.
4. **Comprueba la web después de cada actualización.** Carga la portada, un par de páginas y, si vendes, el proceso de compra. Si algo falla, restaura el respaldo.

## Qué NO hacer

- **No actualices en producción sin respaldo.** Es la causa número uno de "actualicé y se cayó todo".
- **No dejes plugins instalados que no usas.** Un plugin desactivado y olvidado sigue siendo código vulnerable en tu servidor. Si no lo usas, elimínalo.
- **No ignores las actualizaciones de seguridad por miedo.** Posponerlas no evita el riesgo, lo acumula.
- **No confíes en que "a mí no me va a pasar".** Los ataques automatizados prueban a todo el mundo.

## La regla de oro

Si no recuerdas la última vez que actualizaste, estás desactualizado. Pon una cita mensual fija — quince minutos — para revisar actualizaciones y respaldos. Cuesta menos que una sola hora de limpieza después de un hackeo.

---

*Timepatch hace una revisión externa gratuita: escribe a hola@timepatch.dev con la URL de tu web y te decimos qué versión de WordPress se ve desde fuera, si está por debajo de la última publicada, cuántos días le quedan a tu certificado SSL y qué cabeceras de seguridad te faltan. Es solo lectura: no instalamos nada ni pedimos credenciales.*
