# Ruta de monetización — Timepatch

Fecha: 2026-12-07. Estado: documento de trabajo, no publicado. Las cifras de mercado y competencia son las verificadas en `docs/investigacion-fase2.md` (20 nov 2026). Todo lo que es proyección va marcado como **HIPÓTESIS**; nada de lo que sigue afirma clientes, ingresos o conversiones que no existan.

## (a) El camino en pasos

El camino es un embudo corto, con un paso gratis que no pide nada y un piloto asistido antes de cobrar el precio completo:

1. **Revisión externa gratuita — $0, sin fricción.** Cualquiera escribe a hola@timepatch.dev con la URL de su web y recibe un informe: disponibilidad, días que le quedan al certificado SSL, versión de WordPress visible desde fuera y si está por debajo de la última publicada, y qué cabeceras de seguridad le faltan. Es el `timepatch check <url>` de la fase 4, hecho a mano por correo. No pide credenciales, no instala nada, no toca el sitio. Su único trabajo es demostrar que el problema existe y que Timepatch lo ve.
2. **Piloto Workana — $19/mes, 30 días, servicio asistido.** Los primeros clientes son los clientes freelance reales de Isaac en Workana (ver `docs/piloto-workana.md`). Precio piloto sugerido: $19/mes durante 30 días. Aquí ya hay acceso al servidor por SSH: el agente vigila disco, PHP, versiones de WordPress/plugins/temas, SSL y respaldos, y propone arreglos que el cliente aprueba antes de ejecutar nada. Es un servicio asistido, no un producto autoservicio: Isaac está en el medio, aprende qué duele de verdad y recoge los primeros casos reales.
3. **Conversión — $29/mes.** Al terminar los 30 días, el piloto pasa a $29/mes, cancelable cuando quiera. Es el precio de conversión sugerido en el piloto Workana.
4. **Planes de la landing — $25 / $49 / $89 al mes.** Son los tres planes publicados hoy en la landing de timepatch.dev. El paso 3 y el paso 4 no encajan entre sí (ver §c): es una decisión pendiente de Isaac, no un error de este documento.

## (b) Qué convierte en cada paso y qué lo frena

### Paso 1 → 2: de la revisión gratis al piloto

**Qué convierte:** el informe gratis es concreto y personal — habla de *su* web, no de WordPress en general. Un SSL a 12 días de vencer o un WordPress dos versiones atrás es un problema con fecha, y eso mueve más que cualquier promesa. Además no pide nada: ni tarjeta, ni acceso, ni instalar un plugin. La fricción es cero.

**Qué lo frena:** la revisión externa solo ve lo de fuera. No ve disco, PHP, plugins instalados ni respaldos (ver `docs/fase4-checks-externos.md`), así que el informe puede salir limpio en una web que por dentro está mal. Y al revés: el dueño puede leer el informe, arreglarlo solo o ignorarlo, y no pasar nunca al piloto. La revisión es un imán, no una venta.

**Números honestos:** hoy hay 0 revisiones hechas y 0 pilotos. No hay tasa de conversión que citar. **HIPÓTESIS:** si de cada 10 revisiones 1 persona acepta el piloto, harían falta 10 revisiones por cada piloto. Es una cuenta, no una predicción.

### Paso 2 → 3: del piloto a $29/mes

**Qué convierte:** durante 30 días el cliente ve el valor real: un informe que le explica qué pasa en palabras claras, un arreglo propuesto que él aprueba y que se ejecuta con respaldo previo y verificación posterior. El piloto asistido además genera confianza, que es justo lo que el mercado de agentes de IA no tiene (el caso SiteGround, con 1,7/5 en WordPress.org por instalar su agente sin pedir permiso, es la prueba de lo que no hay que hacer).

**Qué lo frena:** el salto de $19 a $29 es un aumento del 53% en el primer mes. El cliente tiene que sentir que el mes piloto valió $29, no $19. Y el servicio asistido no escala: cada piloto cuesta horas de Isaac. Si el piloto no se convierte, esas horas no se recuperan.

**Números honestos:** el precio de conversión ($29/mes) tiene un comparador directo verificado: WordpexAI Operate, $29/sitio/mes, mismo modelo (remediación con aprobación + rollback + auditoría), solo WordPress. Nuestro $29 añade el servidor, que WordpexAI no cubre. Por debajo quedan CortexWP ($5 en tokens), AeroNex ($9 de lanzamiento; su propia FAQ dice $19 tras la prueba) y WordpexAI Monitor ($12). La justificación del precio no puede ser "somos baratos": tiene que ser "somos los únicos que cuidan servidor + WordPress juntos".

### Paso 3 → 4: de $29/mes a los planes de la landing

**Qué convierte:** los planes de la landing existen y están publicados ($25/$49/$89). Un cliente que ya paga $29 y quiere más sitios o más cobertura tiene a dónde subir.

**Qué lo frena:** la inconsistencia de precios (ver §c). Un cliente que paga $29 y ve un plan de $25 en la web va a preguntar por qué paga más que el plan más barato. Esa pregunta, hoy, no tiene respuesta.

### Las cuentas, en claro

Estas son operaciones aritméticas sobre los precios, no proyecciones. No afirman que esos clientes llegarán.

| Escenario | Cálculo | Ingreso mensual |
|---|---|---|
| 10 clientes a $29/mes | 10 × $29 | $290/mes ($3.480/año) |
| 35 clientes a $29/mes | 35 × $29 | $1.015/mes |
| 100 clientes a $29/mes | 100 × $29 | $2.900/mes |
| 10 clientes en piloto a $19/mes | 10 × $19 | $190/mes |
| 40 clientes al plan de $25/mes | 40 × $25 | $1.000/mes |

Lectura: a $29/mes hacen falta 35 clientes que paguen para superar los $1.000/mes. A $25/mes hacen falta 40. Ninguna de las dos cifras dice nada de cuántos clientes se conseguirán ni en cuánto tiempo: hoy hay 0 clientes de pago. **HIPÓTESIS:** el primer objetivo realista no es una cifra de ingresos, es conseguir 3 pilotos y convertir al menos 1. Todo lo demás es aritmética, no plan.

Contexto de mercado (verificado, fase 2): el mantenimiento de WordPress se paga entre $25 y $435/mes, con lo típico entre $50 y $200. Nuestro precio ($19–$29) está por debajo del piso psicológico del mercado ($25 de ClickWP) y por debajo de GoWP Pro ($39) y WP Buffs ($89). Eso es una ventaja para entrar y un riesgo para sostener: si el precio es demasiado bajo, el cliente sospecha; si sube, hay que justificarlo con el servidor, que es lo que nadie más cubre.

## (c) La inconsistencia de precios — decisión pendiente de Isaac

Hay dos escalas de precios que no encajan y nadie las ha reconciliado:

- **Piloto Workana:** $19/mes durante 30 días → conversión a $29/mes.
- **Landing (timepatch.dev):** planes de $25 / $49 / $89 al mes.

Los problemas concretos:

1. El plan más barato de la landing ($25) es **más barato que la conversión del piloto ($29)**. Un piloto que convierte a $29 paga más que un cliente nuevo que entra por la web al plan de $25.
2. No está definido qué incluye cada plan de la landing frente al piloto: ¿el plan de $25 es el piloto convertido, con menos cobertura? ¿El de $49? No hay una tabla que lo diga.
3. El piloto a $19 está por debajo del piso del mercado ($25), lo cual es defendible como precio de lanzamiento para los primeros clientes, pero no como precio permanente.

Este documento **no resuelve** la inconsistencia. Opciones que Isaac tiene que elegir (sin recomendación impuesta aquí, porque el precio es su decisión):

- **A:** alinear el piloto con la landing: piloto $19 → conversión al plan de $25 (y los de $49/$89 como subidas por más sitios o más cobertura).
- **B:** mantener $29 como precio del plan base y cambiar la landing a $29 / $49 / $89.
- **C:** dejar el piloto como precio de fundador ($19 → $29 de por vida para los primeros) y la landing como precio público ($25/$49/$89), explicándolo así.

Hasta que Isaac elija, no se puede publicar ningún precio nuevo ni prometerle a un piloto una cifra distinta de la del piloto Workana.

## (d) Qué sigue necesitando a Isaac

Nada de lo siguiente se puede hacer sin él:

1. **Elegir los clientes piloto.** Son sus clientes de Workana, no hay otra lista. Sin su elección no hay piloto.
2. **Confirmar los precios.** Piloto $19, conversión $29 y la inconsistencia con la landing (§c). También si el piloto es de 30 días exactos y qué pasa si el cliente no convierte.
3. **Publicar desde sus cuentas.** Product Hunt, directorios de startups y redes sociales son sus cuentas; la publicación no se puede delegar a un agente. Los artículos de `docs/promocion/articulos/` son borradores que él tiene que aprobar antes de publicarlos en ningún sitio.
4. **Constituir la empresa.** Es requisito duro para los programas: Claude for Startups (cerrado, cohorte llena, sin fecha de reapertura; los $1.000 en créditos y el año de Claude Team están suspendidos desde octubre de 2026, quedan las ofertas de socios de hasta $45K y hasta $100K extra solo con VC socio) y Cloudflare for Startups (Tier 3: $10.000 en créditos de infraestructura por un año para startups bootstrapped sin inversión). Sin empresa constituida no se puede aplicar a ninguno de los dos.
5. **Correo de empresa y cuentas de los programas.** hola@timepatch.dev existe como contacto, pero la suscripción al boletín de Claude for Startups y la solicitud de Cloudflare for Startups las tiene que hacer él.
6. **Validación en vivo contra un VPS real.** R8/R9 (verificación del respaldo y rollback reales) están probados contra un servidor SSH falso local; falta un VPS real o el servidor del primer piloto. Oracle sigue bloqueado; las alternativas cotizadas son Vultr ($5/mes) o Hetzner (~€4,50/mes), ambas por horas, sin contratar nada sin su decisión.

## (e) Próximos pasos, ordenados por impacto y esfuerzo

Lo que se puede hacer **sin dinero y sin VPS** va primero. Nada de esto cuesta nada ni necesita su contraseña ni su tarjeta.

| # | Paso | Esfuerzo | Impacto | Necesita a Isaac |
|---|---|---|---|---|
| 1 | Publicar los dos artículos (tras su aprobación) en la web o en un blog, con la revisión gratuita como llamada final | Bajo | Alto: es el imán del paso 1 | Sí: aprobar el texto y el canal |
| 2 | Ofrecer la revisión externa gratuita a sus clientes actuales de Workana por correo | Bajo | Alto: son los pilotos potenciales | Sí: elegir a quién escribir |
| 3 | Hacer las primeras 3–5 revisiones externas a mano y guardar los informes como casos reales (anonimizados si el cliente lo pide) | Bajo | Alto: sin casos reales no hay prueba de valor | Parcial: solo para contactar |
| 4 | ~~Añadir a la landing una sección "Revisión gratuita"~~ — HECHO en fase 5 (2026-12-07): la landing ya tiene la sección "Revisión real" (resultados reales de `timepatch check`) y "Revisa gratis la salud de tu web", publicadas en timepatch.dev | Bajo | Medio: convierte visitas en correos | No: ya está publicado |
| 5 | Resolver la inconsistencia de precios (§c) | Bajo | Alto: bloquea cualquier promesa de precio | Sí: es su decisión |
| 6 | Suscribirse al boletín de Claude for Startups como radar de reapertura | Mínimo | Medio: es la única vía de aviso | Sí: desde su cuenta |
| 7 | Solicitar Cloudflare for Startups (Tier 3, $10.000 en créditos) | Medio | Alto: infraestructura gratis por un año | Sí: empresa + cuenta + tarjeta |
| 8 | Poner `timepatch check` en cron y guardar los reportes para tener historial y uptime | Medio | Medio: convierte el chequeo puntual en monitoreo | No: es trabajo técnico |
| 9 | Validar R8/R9 contra un VPS real o el servidor del primer piloto | Medio | Alto: es la última validación técnica pendiente | Sí: elegir el VPS o el piloto |
| 10 | Constituir la empresa | Alto | Alto: desbloquea los dos programas | Sí: es su decisión y su dinero |

El orden recomendado es 1 → 2 → 3 → 5 → 4. Los artículos y las revisiones gratuitas son el trabajo de esta semana; la empresa y los programas son el trabajo de este trimestre. Ningún paso promete ingresos: el primer ingreso real será el primer piloto a $19/mes, y eso solo pasa si Isaac elige a quién escribirle.
