# Tu certificado SSL vence y nadie te avisa

**BORRADOR — pendiente de aprobación de Isaac antes de publicar en ningún sitio.**

El candado de tu web lleva meses en verde y nunca has pensado en él. Hasta el día en que deja de estarlo: un certificado SSL vencido es la pantalla de "tu conexión no es privada" que ven tus clientes antes que tu web.

## Qué pasa cuando vence

El certificado SSL es lo que muestra el candado y convierte tu web en HTTPS. Tiene fecha de caducidad. Cuando vence:

- **El navegador bloquea la entrada.** Chrome, Firefox y Safari muestran una advertencia a pantalla completa, y para entrar hay que pulsar "avanzado" y aceptar el riesgo. Casi nadie lo hace.
- **Los clientes se van.** La mayoría no sabe qué es un certificado vencido: solo ve una advertencia de peligro y cierra la pestaña. Cada hora con el certificado vencido son ventas perdidas.
- **Google te penaliza.** Un sitio sin HTTPS válido pierde posiciones en los resultados de búsqueda.

Lo peor es el silencio: no hay alarma ni aviso en el panel de WordPress. El certificado vence un martes y te enteras el jueves, cuando un cliente te escribe preguntando si tu web está hackeada.

## Cómo saber cuántos días te quedan

1. **En el navegador.** Abre tu web, pulsa en el candado junto a la dirección y luego en "El certificado es válido". Ahí aparece la fecha de vencimiento. Resta días hasta hoy: ese es tu margen.
2. **Con una revisión externa.** Hay herramientas gratuitas en línea que leen el certificado de cualquier web pública y te dicen cuántos días quedan, sin acceso a tu servidor ni tus credenciales.

Hazlo hoy: si te quedan menos de 30 días, actúa ya; si son menos de 7, es urgente.

## Qué hacer antes de que venza

La mayoría de los certificados actuales son de Let's Encrypt y se renuevan solos cada 90 días. Cuando vencen, casi siempre es porque la renovación automática falló en silencio.

1. **Comprueba si tu renovación es automática.** Si tu hosting gestiona el certificado, entra a su panel: la sección de SSL tiene que decir que la renovación automática está activa.
2. **Si usas Let's Encrypt con tu propio servidor, verifica el cron de renovación.** El comando `certbot renew` tiene que estar programado para correr solo, y la última renovación tiene que haberse hecho de verdad: míralo en la fecha del certificado.
3. **Pon un recordatorio en el calendario.** Aunque la renovación sea automática, pon una alarma 14 días antes del vencimiento.
4. **Después de renovar, verifica el candado** en una ventana de incógnito.

No compres un certificado caro por pánico: para la mayoría de los sitios pequeños, un certificado gratuito de Let's Encrypt, bien renovado, es suficiente. Y no asumas que "el hosting se encarga": la renovación puede fallar por un cambio de DNS o un archivo de verificación borrado. Tampoco esperes a que te avise alguien: nadie lo hará.

## La regla de oro

Un certificado no se revisa cuando vence: se revisa con un mes de antelación. Añade la fecha de vencimiento a tu calendario hoy mismo, con un recordatorio a 30 días y otro a 7.

---

*Timepatch hace una revisión externa gratuita: escribe a hola@timepatch.dev con la URL de tu web y te decimos los días exactos que le quedan a tu SSL, quién lo emitió, si tu WordPress está desactualizado y qué cabeceras de seguridad te faltan. Es solo lectura: no instalamos nada ni pedimos credenciales. La revisión es puntual, no es monitoreo continuo.*
