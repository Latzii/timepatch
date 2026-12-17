# Aplicación — Startup Building 2027 by UAG (Santander X)

Preparado el 13 de diciembre de 2026. **No enviado.** Borrador listo para pegar en el formulario de Santander X en cuanto se resuelva el único bloqueo duro (ver abajo).

## Verificación de bases (fuentes oficiales, 13-dic-2026)

- **Página oficial del programa (AMPLIFIKA/UAG):** https://amplifikauag.com/startup-building/
- **Registro oficial en Santander X:** https://app.santanderx.com/calls/santander-x-mexico-connects-startup-building-by-uag-2027
  (la ficha carga por JavaScript y no expone texto a lectura automática; el enlace es el que publica la página oficial de AMPLIFIKA en el banner de la edición 2027)
- **Fecha límite:** convocatoria abierta hasta el **28 de enero de 2027** (postulación desde el 25 de noviembre de 2026, según flyer oficial UAG). La hora exacta de cierre no está publicada en la página de AMPLIFIKA; tratar el 28 como último día y enviar antes.
- **Costo:** **100% gratuito** para equipos seleccionados (presentación oficial del programa el 8-dic-2026, publicada por ampli.fika). Sin cuota de aplicación publicada.
- **Equity:** no se menciona cesión de participación en la página oficial ni en la presentación; es un programa universitario de aceleración con mentoría, no un fondo. Confirmar en los términos dentro de Santander X antes de aceptar un lugar; no firmar nada que ceda equity sin revisión.
- **Modalidad:** **híbrida** — 7.5 semanas en línea + **3 días intensivos presenciales** en la UAG, Guadalajara. Hay que presupuestar viaje La Paz–Guadalajara si seleccionan al equipo; no consta que cubran viáticos.
- **Premio:** 5 startups ganadoras compiten por experiencia internacional TrepCamp en Madrid (3 semanas, según presentación oficial). No consta premio en efectivo en esta edición en la página oficial.
- **Verticales (elegir una):** Agroindustria, Salud, **Tecnología** (modelos digitales con potencial de escalar), Industrias creativas, Deporte. Timepatch postula en **Tecnología**.
- **Requisitos duros publicados:**
  - **Equipo de 2 a 5 personas fundadoras**, mayores de 18 años. ← **BLOQUEO HOY: Timepatch tiene un solo fundador.**
  - Al menos una persona mexicana o con residencia legal en México. ✔
  - **Prototipo funcional o primera versión** del producto/servicio (idea sin prototipo queda fuera). ✔ MVP funcional + landing en vivo + repo público.
  - Disposición para validar con usuarios/clientes reales. ✔
  - Solución con potencial de escalabilidad. ✔
  - Dedicar tiempo a sesiones en línea, entregas y etapa presencial. ✔ (con viaje a Guadalajara)
  - Abierto a toda la República; no es necesario pertenecer a la comunidad UAG. ✔
  - **No exige empresa constituida, inversión previa ni clientes pagando** según lo publicado. ✔
  - Exclusiones: ganadoras de ediciones anteriores, colaboradores UAG/Santander del programa y familiares, actividad ilícita. No aplica ninguna.
- **Qué pide el formulario:** no verificable sin cuenta en Santander X (la ficha no expone el formulario a lectura pública). El borrador de abajo cubre las respuestas estándar de este tipo de convocatoria (problema, solución, mercado, modelo, equipo, tracción, uso del programa) en versiones corta y larga para pegar según el campo.

## Veredicto

**No encaja hoy tal cual, por una sola razón: equipo mínimo de 2 fundadores.** Todo lo demás encaja: gratuito, sin empresa, sin inversión, sin clientes exigidos, prototipo funcional, vertical Tecnología, nacional. La presencialidad es solo 3 días en Guadalajara.

**Ruta para aplicar ya:** sumar una segunda persona fundadora real (cofundador comercial u operativo, mayor de 18, con rol definido) antes del 28 de enero de 2027 y enviar este borrador. No inventar un cofundador de papel: el programa incluye sesiones de equipo y pitch presencial; un nombre prestado se cae en la primera entrevista y quema la relación con AMPLIFIKA.

Si no aparece cofundador, la alternativa honesta es escribir a amplifika@edu.uag.mx / startupbuilding@edu.uag.mx preguntando si aceptan fundador único con equipo en formación, y guardar la respuesta. No enviar la aplicación declarando un equipo que no existe.

---

## Borrador de respuestas (listo para pegar)

### Datos base
- **Nombre del proyecto:** Timepatch
- **Vertical:** Tecnología
- **Sitio web:** https://timepatch.dev
- **Correo de contacto:** hola@timepatch.dev
- **Código:** https://github.com/Latzii/timepatch
- **Ciudad / estado:** La Paz, Baja California Sur, México
- **Etapa:** prototipo funcional / primera versión en vivo, pre-ingresos
- **Equipo:** [COMPLETAR: 2–5 fundadores con nombre, rol y edad — requisito del programa]

### Descripción en una línea
Timepatch es un agente que vigila el servidor VPS y el WordPress de un negocio pequeño juntos, diagnostica qué está mal en lenguaje claro y propone el arreglo; nada se ejecuta sin la aprobación del dueño.

### Problema
Un negocio pequeño con tienda o sitio en WordPress y un VPS económico no tiene equipo de sistemas. Cuando el sitio se cae, el disco se llena, el certificado SSL vence o un plugin rompe la tienda, el dueño se entera por un cliente o por ventas perdidas, y no sabe si el problema está en WordPress o en el servidor. Las opciones actuales obligan a elegir: planes de mantenimiento WordPress que no tocan el servidor, herramientas de monitoreo que solo avisan sin explicar ni arreglar, o plataformas empresariales de SRE con IA pensadas para flotas y presupuestos de miles de dólares al mes. El resultado es downtime evitable, arreglos a ciegas y miedo a tocar cualquier cosa.

### Solución
Timepatch vigila las dos capas que hoy nadie cubre juntas para este segmento: el servidor (disco, memoria, PHP, SSL, caídas) y WordPress (actualizaciones, plugins, errores, respaldos). Cuando detecta un problema, lo diagnostica y lo explica en palabras claras, propone el arreglo concreto con su riesgo, y solo lo ejecuta cuando el dueño aprueba. Cada acción queda registrada y es reversible. El modelo «propone y el cliente aprueba» es el centro del producto: la responsabilidad y el control quedan en el negocio, y la confianza no depende de entregar las llaves a una caja negra.

### Producto / prototipo (estado real, sin inflar)
- Landing pública en vivo: https://timepatch.dev, con planes, páginas legales y de seguridad.
- MVP funcional con diagnóstico asistido por IA (Gemini) y modo por reglas; código público en GitHub.
- Correo de dominio propio operativo (hola@timepatch.dev) con SPF, DKIM y DMARC.
- Seguridad del propio sitio endurecida: Cloudflare, HTTPS forzado, cabeceras de seguridad, DNSSEC.
- **Sin clientes pagando todavía y sin empresa constituida**; la captación de primeros clientes piloto está en curso (perfil y propuestas en Workana, contenido y SEO en español).
- Pendiente declarado: validación de ejecución/respaldo/rollback en un VPS real de cliente y primeros pilotos pagados. Es exactamente lo que el programa ayudaría a cerrar.

### Mercado
Negocios pequeños con WordPress/WooCommerce y VPS propio en México y Latinoamérica hispanohablante: tiendas, clínicas, despachos, restaurantes con pedidos, agencias chicas que revenden cuidado de sitios. El gasto ya existe: el mantenimiento WordPress para negocio pequeño se vende típicamente entre 25 y 435 USD/mes por sitio, con el tramo común en 50–200 USD/mes. Timepatch compite en el tramo accesible de ese gasto, añadiendo la capa de servidor que los planes de ese precio no cubren. No afirmamos tamaño de mercado propio ni participación: estamos en validación.

### Modelo de negocio
Suscripción mensual por sitio, con primera revisión gratuita como puerta de entrada. Hipótesis de precio en validación: piloto de entrada por debajo del piso psicológico del mercado (25 USD/mes) y plan base en la banda 19–29 USD/mes por sitio, a confirmar con los primeros clientes antes de fijar precios públicos definitivos. Ingreso recurrente, costo marginal bajo por sitio adicional y expansión natural a agencias que administran varios sitios.

### Diferenciación
1. Servidor + WordPress juntos, en un solo cuidador; los competidores de precio accesible cubren solo WordPress y los de servidor son enterprise.
2. Diagnóstico explicado en español claro, no solo alertas.
3. Ninguna acción sin aprobación del dueño, con registro y reversa: confianza como característica, no como promesa.
4. Precio de negocio chico, no de plataforma SRE.

### Tracción (honesta)
Pre-ingresos. Activos verificables hoy: producto en vivo, código público, marca y dominio propios, correo corporativo, presencia pública (X, LinkedIn, Workana con perfil completo) y canal de captación en marcha. Cero clientes pagando, cero inversión levantada. Buscamos en el programa lo que nos falta: validación con clientes reales, mentoría comercial y preparación para financiamiento.

### Equipo
[COMPLETAR antes de enviar — requisito: 2 a 5 fundadores mayores de 18 años, al menos uno mexicano o residente legal.]
- Fundador 1: Isaac Sedano Cota — producto y tecnología, La Paz, BCS.
- Fundador 2: [nombre, rol (comercial/operaciones), ciudad]. Sin este dato la aplicación no debe enviarse.

### Qué buscamos en Startup Building
Validar el modelo con clientes reales durante el programa, convertir los primeros pilotos en clientes pagando, fortalecer el modelo de negocio y el pitch, y prepararnos para acceder a financiamiento sin ceder control antes de tiempo. Nos comprometemos con las sesiones en línea, las entregas semanales y los 3 días presenciales en Guadalajara.

### Impacto
Que un negocio pequeño en cualquier estado de México pueda tener su tienda en línea cuidada como la de una empresa grande, sin contratar un equipo de sistemas ni pagar plataformas empresariales: menos caídas, menos ventas perdidas y más negocios locales vendiendo en línea con confianza.

---

## Checklist antes de enviar

1. [ ] Segunda persona fundadora real confirmada, con rol y datos para el formulario.
2. [ ] Cuenta creada en Santander X y formulario real revisado campo por campo (este borrador se adapta a los límites de caracteres que pida).
3. [ ] Términos dentro de Santander X leídos: confirmar por escrito que no hay costo ni cesión de equity, y qué cubre o no cubre el viaje a Guadalajara y la experiencia TrepCamp.
4. [ ] Presupuesto estimado del viaje La Paz–Guadalajara para los 3 días presenciales, por si seleccionan al equipo.
5. [ ] Enviar antes del 28 de enero de 2027 (no el último día).
