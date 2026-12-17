# Paquete de captación de clientes — Timepatch (diciembre 2026)

> Estado: listo para aprobación de Isaac. Nada se ha enviado ni publicado.
> Objetivo: primeros clientes de pago esta semana y las siguientes, ingreso
> real rumbo a Tecate Pa'l Norte (marzo 2027). Sin humo: solo se ofrece lo
> que Timepatch ya hace hoy.
> Fuentes: `docs/piloto-workana.md`, `docs/ruta-monetizacion.md`,
> `docs/promocion/posts-redes.md`, `docs/promocion/directorios-gratuitos.md`.

---

## 1. La oferta en un párrafo

Timepatch cuida el servidor VPS y el WordPress de un negocio chico juntos
(eso no lo hace nadie más: las herramientas de WordPress no ven el servidor
y las de servidor no ven WordPress), explica lo que encuentra en español
claro y **no toca nada sin que el cliente apruebe antes**. La entrada es
una **revisión externa gratuita** con solo la URL pública del sitio
(disponibilidad, certificado SSL y cuándo caduca, versión de WordPress,
cabeceras de seguridad; sin accesos, sin instalar nada, sin tarjeta). Si el
informe muestra problemas, sigue el **piloto de 30 días** con revisión
profunda por SSH, informe, plan de arreglo con respaldo primero y ejecución
de lo aprobado, con Isaac revisando cada paso. Al terminar el piloto, el
cliente decide si sigue en el plan mensual, cancelable cuando quiera.

### La inconsistencia de precios y la decisión que falta

Hoy conviven dos escalas que no encajan:

- **Piloto:** $19 USD/mes por 30 días → conversión a **$29 USD/mes**.
- **Landing (timepatch.dev):** planes de **$25 / $49 / $89 USD/mes**.

El problema: un piloto que convierte a $29 pagaría más que un cliente nuevo
que entra por la web al plan de $25. Esa pregunta no tiene respuesta hoy, y
bloquea prometer cualquier precio en los mensajes de abajo.

**Recomendación: opción B.** Cambiar la landing a **$29 / $49 / $89** y
dejar el piloto en $19 → $29.

- Nadie ha comprado el plan de $25: cambiar un número en la landing hoy no
  cuesta nada y no confunde a ningún cliente existente (no hay ninguno).
- $29 tiene comparador directo verificado: WordpexAI Operate cobra $29/mes
  solo por WordPress, con el mismo modelo de aprobación. Timepatch a $29
  añade el servidor, que es justo lo que nadie más cubre: el precio se
  justifica con eso, no con ser el más barato.
- El piloto a $19 queda como descuento real de entrada (primeros clientes,
  servicio asistido), no como precio permanente por debajo del piso del
  mercado ($25 de ClickWP).

Definición propuesta de la escalera (para que cada plan signifique algo):

| Plan | Precio | Qué incluye |
|---|---|---|
| Base | $29/mes | 1 sitio: servidor + WordPress, revisión mensual, informe en español claro, ejecución de arreglos aprobados con respaldo previo |
| Plus | $49/mes | Hasta 3 sitios, o 1 sitio con revisión quincenal |
| Pro | $89/mes | Hasta 5 sitios, revisión semanal, prioridad en ventana de cambios |

**Alternativa (opción A):** piloto $19 → conversión al plan base de $25 de
la landing, sin tocar la web. Entra más fácil por precio, pero deja
$4/mes por cliente sobre la mesa para siempre y el precio queda pegado al
piso del mercado.

**Lo que Isaac decide:** A o B. Los mensajes de la sección 2 usan
`[PRECIO_CONVERSION]` como marcador: se rellena con $29 (opción B) o $25
(opción A) en cuanto decida. El piloto a $19 no cambia en ninguna opción.

---

## 2. Mensajes listos para enviar

Reglas de todos: español, cortos, sin emojis, sin prometer lo que no
existe, marcadores entre `[corchetes]` que se rellenan con datos reales de
cada cliente. Nunca inventar nombres ni trabajos no hechos.

### 2.1 Propuesta para Workana (proyectos nuevos)

Para aplicar a proyectos de mantenimiento de WordPress/VPS. Las primeras
dos líneas son las que se leen en la lista de propuestas: nombran el
problema del cliente, no a Timepatch.

> Hola, soy Isaac. Vi que necesitas [mantenimiento de tu WordPress / ayuda
> con tu VPS en Hostinger / que tu sitio dejó de responder — el problema
> exacto del proyecto]. Hago mantenimiento de servidores VPS y WordPress
> para negocios chicos, y estoy lanzando Timepatch, un servicio de cuidado
> mensual que vigila tu servidor y tu WordPress juntos y no cambia nada sin
> tu aprobación.
>
> Antes de que me des cualquier acceso, te hago una revisión gratuita de
> tu sitio con solo la URL pública: si responde bien, si tu certificado
> SSL está vigente y cuándo caduca, si tu WordPress está desactualizado y
> si te faltan cabeceras básicas de seguridad. Te entrego el informe en
> español claro, sin compromiso, y con eso decides.
>
> Si quieres el cuidado mensual, el piloto es de 30 días a 19 USD/mes, con
> revisión profunda, informe, plan de arreglo con respaldo primero y
> ejecución de lo que apruebes. Al terminar decides si sigues a
> [PRECIO_CONVERSION] USD/mes o no, sin permanencia.
>
> ¿Me pasas la URL de tu sitio y te hago la revisión gratuita?

### 2.2 Mensaje directo a un cliente freelance anterior (WhatsApp o correo)

Es el envío con más probabilidad de convertir: ya hay confianza. Isaac
elige a quién (su lista de clientes de Workana); Jarvis no inventa nombres.

> Hola [Nombre del cliente], soy Isaac. Te ayudé antes con [el
> mantenimiento de tu VPS / tu sitio WordPress — lo que realmente se
> hizo], y te escribo porque estoy lanzando Timepatch, un servicio de
> cuidado mensual para servidores VPS con WordPress.
>
> Quiero ofrecerte una revisión gratuita de tu sitio, sin compromiso. Es
> externa: con solo la URL pública reviso si tu web responde y cuánto
> tarda, si tu certificado SSL está vigente y cuándo caduca, si tu
> WordPress está desactualizado y si te faltan cabeceras básicas de
> seguridad. No necesito ningún acceso y no se toca nada. Te entrego el
> informe en español claro, con qué está bien y qué conviene arreglar, en
> orden de riesgo.
>
> Lo que esta revisión no puede ver: el disco de tu servidor, la versión
> de PHP, la lista completa de plugins ni si tus respaldos funcionan. Eso
> solo se ve con una revisión profunda, que se hace solo si tú la quieres
> después de ver el informe.
>
> Si quieres el cuidado mensual, el piloto es de 30 días a 19 USD/mes y al
> terminar decides si sigues a [PRECIO_CONVERSION] USD/mes o no, sin
> permanencia. ¿Me pasas la URL pública de tu sitio para hacerte la
> revisión gratuita?
>
> Gracias,
> Isaac

Seguimiento si no responde en 5 días (uno solo, sin insistir más):

> Hola [Nombre del cliente], soy Isaac de nuevo. Te escribí hace unos días
> para ofrecerte la revisión gratuita de tu sitio con Timepatch. La oferta
> sigue en pie: con solo la URL pública reviso respuesta, SSL, versión de
> WordPress y cabeceras de seguridad, sin pedirte accesos y sin tocar
> nada. Si no te interesa, no pasa nada, solo dímelo y no te vuelvo a
> escribir sobre esto. ¿Quieres que te la haga?

### 2.3 Post para grupos de Facebook / WhatsApp de negocios

Valor primero, venta suave al final. Revisar las reglas de cada grupo
antes: muchos prohíben autopromoción y el post se borra (y la cuenta puede
salir castigada). Si el grupo lo prohíbe, no se publica ahí.

> Una pregunta para los que tienen página web de su negocio: ¿saben cuándo
> caduca el certificado SSL de su sitio? Cuando caduca, el navegador le
> muestra a sus clientes una pantalla de "sitio no seguro" y la mayoría se
> va sin comprar. Lo mismo pasa si WordPress lleva meses sin actualizar:
> nadie se entera hasta que algo se cae o lo hackean.
>
> Hago mantenimiento de servidores y WordPress, y estoy ofreciendo una
> revisión gratuita para negocios de aquí: con solo la dirección de tu
> página reviso si responde bien, cuándo caduca tu SSL, si tu WordPress
> está desactualizado y si te faltan protecciones básicas. No necesito
> contraseñas ni accesos, no se toca nada de tu sitio, y te entrego el
> informe en palabras claras.
>
> Si quieres la tuya, déjame la dirección de tu página en los comentarios
> o mándamela por mensaje y te la hago sin costo ni compromiso.

---

## 3. Dónde enviar primero esta semana

Orden por probabilidad de conversión, no por volumen:

**1. Clientes anteriores de Isaac (lo más caliente).** Mensaje 2.2 a cada
cliente de Workana al que ya le hizo mantenimiento de VPS/WordPress.
Isaac da los nombres (o acceso a su historial de Workana) y aprueba el
texto una vez; Jarvis prepara cada mensaje con el dato real de lo que se
hizo con ese cliente. Realista: todos los que haya, en 1-2 días. Son pocos
y son los que más convierten.

**2. Proyectos nuevos en Workana (flujo diario).** Jarvis caza cada día y
prepara propuestas con la plantilla 2.1 adaptada al problema exacto de
cada proyecto; Isaac aprueba el lote (o pre-aprueba la plantilla y Jarvis
aplica directo, según su regla freelance de siempre: Jarvis encuentra y
aplica, Isaac entra cuando se gana).

Términos de búsqueda en Workana:

- `mantenimiento WordPress`
- `administrador de servidor` / `administración de servidor`
- `VPS` / `Hostinger` / `DigitalOcean`
- `seguridad WordPress` / `sitio hackeado WordPress`
- `certificado SSL`
- `soporte WordPress` / `actualizar WordPress`
- `sysadmin Linux` / `administrador Linux`

Tipos de proyecto que sí encajan: mantenimiento mensual, cuidado de VPS,
actualizaciones y seguridad de WordPress, limpieza de sitio hackeado (la
limpieza es el trabajo de entrada; el piloto es el cuidado para que no se
repita), migración a VPS (después de migrar, el cuidado mensual es la
oferta natural). Que NO encajan: diseño web, tiendas desde cero, redacción,
SEO de contenido. Ahí no se gasta propuesta.

Volumen realista: **3 a 5 propuestas bien adaptadas por día** en días con
proyectos que encajen. Más que eso en Workana se vuelve spam genérico y
quema la cuenta; menos, y el flujo no alcanza. Cada propuesta lleva el
problema del cliente en la primera línea: eso es lo que se lee.

**3. Grupos de negocios (Facebook/WhatsApp).** Post 2.3 en 2-3 grupos
donde Isaac ya sea miembro y las reglas lo permitan. Uno por grupo, sin
repetir el mismo día en todos. Las respuestas se atienden con la revisión
gratuita, no con precios en comentarios.

**4. Directorios gratuitos (fichas permanentes, sin fecha).** SaaSHub y
AlternativeTo primero (copy listo en `directorios-gratuitos.md`), luego
Crunchbase y Wellfound. Product Hunt y Show HN se dejan para cuando haya
al menos un caso real que enseñar: un solo intento, no se quema ahora.

Meta de la semana, en números honestos: mensajes a todos los clientes
anteriores, 15-25 propuestas Workana adaptadas, 2-3 posts en grupos, y las
primeras revisiones gratuitas hechas y entregadas. La hipótesis de trabajo
(sin datos todavía): 1 piloto por cada 10 revisiones gratuitas. El primer
ingreso real es el primer piloto a $19; todo lo demás es aritmética.

---

## 4. hola@timepatch.dev: la forma más barata y confiable

Hoy el correo no existe: la landing invita a escribir a una dirección que
nadie recibe. Hay que crearlo antes de publicar cualquier post. Dominio en
Name.com, sitio en GitHub Pages. Los registros de correo (MX/SPF/DKIM) no
tocan los registros A/CNAME de GitHub Pages: la web no se cae por esto.

### Recomendación: Zoho Mail, plan Forever Free — $0, sin tarjeta

Verificado en diciembre 2026: hasta 5 usuarios en 1 dominio, 5 GB por
usuario, buzón real (recibe **y envía** como hola@timepatch.dev desde el
webmail y la app de Zoho). Límites reales: sin IMAP/POP (no se conecta a
Outlook ni a la app de Gmail; se lee en Zoho), y el plan gratis solo se
ofrece en algunos centros de datos, así que puede no aparecer al
registrarse desde México. Si no aparece, plan B abajo.

Pasos exactos:

1. **Isaac** crea la cuenta en zoho.com/mail eligiendo el plan Forever
   Free (su correo personal como respaldo; la contraseña la pone él, nunca
   por chat). Sin tarjeta.
2. En la consola de Zoho Mail, añadir el dominio `timepatch.dev`.
3. Zoho da un registro TXT de verificación: se añade en el DNS de Name.com
   (panel del dominio → DNS records → TXT). Jarvis puede guiar o hacerlo
   en el navegador con la sesión de Isaac; no necesita su contraseña si él
   deja la sesión abierta.
4. Crear el usuario `hola` (hola@timepatch.dev).
5. Añadir en Name.com los registros MX de Zoho: `mx.zoho.com` prioridad
   10, `mx2.zoho.com` prioridad 20, `mx3.zoho.com` prioridad 50. Borrar
   cualquier MX anterior si existe.
6. Añadir el SPF que Zoho indica (TXT `v=spf1 include:zoho.com ~all`) y el
   DKIM que genera la consola de Zoho (TXT con la llave que dé). Esto hace
   que los correos enviados no caigan en spam.
7. Probar: enviar un correo a hola@timepatch.dev desde otra cuenta y
   responder desde Zoho. Si llega y sale, está listo.

Costo: **$0**. Necesita de Isaac: crear la cuenta (su correo y contraseña)
y acceso al panel de Name.com para los registros DNS. Nada de tarjeta.

### Plan B si Zoho no ofrece el plan gratis en su región: ImprovMX gratis — $0

Reenvío de correo: hola@timepatch.dev reenvía a su Gmail. Verificado
diciembre 2026: plan gratis con 1 dominio, 25 alias, 500 correos
reenviados al día. Límite real: **solo recibe, no envía** como
hola@timepatch.dev (enviar es de pago, desde $50/año); las respuestas
salen desde su Gmail personal, menos profesional frente a clientes.
Pasos: cuenta gratis en improvmx.com, añadir el dominio y el alias
`hola` → su Gmail, poner en Name.com los 2 registros MX y el SPF que
ImprovMX indica. Costo $0, sin tarjeta.

### Lo que no se recomienda ahora

Google Workspace (~$7 USD/usuario/mes, con tarjeta) es lo más profesional,
pero Isaac no va a pagar de su bolsillo por esto hoy; Zoho gratis cubre el
piloto. Si entran clientes de pago, se migra entonces (Zoho Mail Lite es
~$1 USD/usuario/mes anual y añade IMAP).

---

## 5. Posts de lanzamiento listos para publicar

De `posts-redes.md`, apretados. Cero emojis, sin precios (el precio se
habla por mensaje, y además depende de la decisión de la sección 1). No se
publica ninguno hasta que hola@timepatch.dev reciba correo (sección 4),
porque la landing manda a escribir ahí.

### 5.1 X (cuenta personal de Isaac)

> Tu web de WordPress puede estar caída o con el certificado a punto de
> caducar sin que te enteres. Timepatch la revisa: disponibilidad, SSL,
> versión de WordPress y cabeceras de seguridad. Primera revisión gratis,
> sin tarjeta. https://timepatch.dev #WordPress #SeguridadWeb #VPS

276 caracteres con enlace incluido; verificar el conteo en el compositor
antes de publicar. Horario: 9:00-11:00 o 17:00-19:00.

### 5.2 LinkedIn (cuenta personal de Isaac)

> Tu web de WordPress puede llevar días caída, con el certificado SSL a
> punto de caducar o con una versión desactualizada, y que te enteres por
> un cliente.
>
> Eso pasa porque las herramientas de WordPress no ven el servidor y las
> herramientas de servidor no ven WordPress. Nadie vigila los dos lados
> juntos.
>
> Timepatch es un agente que vigila tu VPS y tu WordPress a la vez, te
> explica lo que encuentra en lenguaje claro y no cambia nada sin tu
> aprobación. Nada se ejecuta sin que tú lo apruebes.
>
> La primera revisión es gratis y no pide tarjeta: revisa disponibilidad,
> certificado SSL, versión de WordPress y cabeceras de seguridad de
> cualquier web pública.
>
> Pruébala aquí: https://timepatch.dev
> Código abierto: https://github.com/Latzii/timepatch
>
> #WordPress #SeguridadWeb #VPS #PequeñasEmpresas

Si va desde su cuenta personal, Isaac añade una primera línea real suya
(que hace mantenimiento freelance de VPS y WordPress). Esa línea la escribe
él, no se inventa aquí.

### 5.3 Facebook (perfil/página de Isaac y grupos que lo permitan)

> ¿Tu web de WordPress está caída y no te has enterado? ¿Tu certificado
> SSL caduca esta semana? ¿Tu WordPress lleva meses sin actualizar?
>
> Timepatch vigila tu servidor y tu WordPress juntos, te dice lo que
> encuentra en palabras claras y no toca nada sin tu permiso. La primera
> revisión es gratis, sin tarjeta y sin instalar nada: disponibilidad,
> SSL, versión de WordPress y cabeceras de seguridad.
>
> Revísala aquí: https://timepatch.dev
>
> #WordPress #SeguridadWeb #NegociosLocales #VPS

En grupos de negocios va mejor el post 2.3 (valor primero); este es para
su propio perfil/página. No responder comentarios prometiendo arreglos
automáticos ni precios.

### 5.4 Directorios (cuentas de Isaac, copy listo en directorios-gratuitos.md)

En este orden: SaaSHub y AlternativeTo (fichas permanentes), Crunchbase y
Wellfound (ficha de empresa). StartupBase solo si Isaac acepta poner su
badge en timepatch.dev (cola gratis de 4-5 semanas con badge). Product
Hunt y Show HN esperan a tener un caso real.

---

## 6. Checklist de una semana

### Jarvis hace solo (sin esperar a Isaac)

- [ ] Cazar proyectos en Workana a diario con los términos de la sección 3
      y preparar las propuestas adaptadas, listas para aprobar o aplicar.
- [ ] Correr `timepatch check <url>` de cada sitio que responda y redactar
      el informe en español claro, listo para que Isaac lo revise y envíe.
- [ ] Preparar los mensajes a clientes anteriores en cuanto Isaac dé los
      nombres, con el dato real de cada cliente.
- [ ] Dejar listos los registros DNS exactos (TXT/MX/SPF/DKIM) para
      hola@timepatch.dev según la opción que salga en Zoho.
- [ ] Si Isaac elige la opción B de precios: cambiar la landing a
      $29/$49/$89 con las definiciones de la sección 1 y publicar.
- [ ] Llevar el registro de envíos, respuestas y revisiones hechas (quién,
      cuándo, qué salió), para saber qué convierte y qué no.

### Necesita a Isaac (aprobación o toque suyo), en orden

1. [ ] **Decidir el precio:** opción A ($19 → $25) u opción B ($19 → $29,
       recomendada). Sin esto no se rellena `[PRECIO_CONVERSION]` ni se
       envía ningún mensaje con precio.
2. [ ] **Dar los nombres de sus clientes anteriores** de Workana (o decir
       que no hay ninguno aprovechable) y aprobar el mensaje 2.2.
3. [x] **Crear la cuenta de Zoho Mail** — hecho el 2026-12-13: buzón
       hola@timepatch.dev en Zoho Mail Free ($0) con alias isaac@ y
       soporte@, DNS (verificación, MX, SPF, DKIM) agregados en Name.com
       sin tocar GitHub Pages, correo de prueba entregado a Gmail y MX ya
       propagados en el DNS público. Falta solo probar un correo entrante
       a hola@timepatch.dev antes de publicar los posts.
4. [ ] **Aprobar el lote de propuestas Workana** del día, o pre-aprobar la
       plantilla 2.1 para que Jarvis aplique directo.
5. [ ] **Publicar los posts** 5.1 (X) y 5.2 (LinkedIn) desde sus cuentas,
       ya con el correo funcionando. El de Facebook/grupos (2.3 o 5.3)
       cuando elija en qué grupos.
6. [ ] **Enviar las fichas** de SaaSHub y AlternativeTo desde sus cuentas
       (copy listo; Jarvis lo deja pegado y listo).
7. [ ] **Revisar y enviar cada informe** de revisión gratuita que Jarvis
       prepare, y entrar a hablar con el cliente cuando haya interés en el
       piloto (regla de siempre: Jarvis caza y prepara, Isaac cierra).

### Orden de la semana

- **Día 1:** decisión de precio + nombres de clientes anteriores + cuenta
  Zoho y DNS de hola@timepatch.dev.
- **Día 2:** mensajes a clientes anteriores enviados; primera caza Workana
  y primer lote de propuestas.
- **Día 3:** posts X y LinkedIn publicados (correo ya recibiendo); caza
  Workana; primeras revisiones gratuitas a quien responda.
- **Día 4:** post en 2-3 grupos de negocios; caza Workana; informes
  entregados.
- **Día 5:** fichas SaaSHub y AlternativeTo; seguimiento a quien pidió
  revisión y no contestó (uno solo).
- **Día 6-7:** caza Workana; revisión de la semana con números reales:
  mensajes enviados, respuestas, revisiones hechas, pilotos abiertos. Con
  eso se decide si el precio y el mensaje se ajustan.

Nada de esta semana cuesta dinero. El único gasto posible es si Isaac
decide pagar algo (Workspace, directorio de pago), y eso no está en este
plan.
