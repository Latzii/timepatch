# Piloto Timepatch con un cliente de Workana

> Fecha: 2026-11-20. Estado: documento de trabajo, sin clientes ni servidores
> inventados. No existe ningún piloto en marcha: este documento es el plan y
> el guion para conseguir el primero.
>
> Enfoque: **servicio primero, producto después**. Isaac ya hace
> mantenimiento de servidores y WordPress como freelance; el piloto vende a
> un cliente real de Workana el cuidado mensual de su servidor, con
> Timepatch como la herramienta que lo hace posible. El piloto corre como
> **servicio asistido**: Isaac revisa cada plan antes de enviarlo al
> cliente. Nada se auto-ejecuta.
>
> Marca: **Timepatch** (elegida por Isaac el 2026-11-20). Ojo: el código
> todavía se llama `timepatch` internamente (CLI `timepatch`, variables `TIMEPATCH_*`).
> Ver `docs/vps-prueba.md` para el detalle. Al cliente solo se le habla de
> Timepatch.

## 1. Guion de oferta (listo para enviar por Workana)

Copiar, rellenar los `[corchetes]` y enviar. No prometer nada que el
producto no haga hoy (ver "Qué NO hace").

---

Hola [Nombre del cliente],

Soy Isaac, te he ayudado antes con [el mantenimiento / la depuración de tu
VPS en Hostinger / tu sitio WordPress — ajustar a lo que realmente se hizo
con ese cliente]. Te escribo porque estoy lanzando **Timepatch**, un
servicio de cuidado mensual para servidores VPS con WordPress, y quiero
ofrecerte ser uno de los primeros clientes piloto.

**El problema que resuelve:** tu web es tu negocio, pero nadie la vigila
entre visita y visita. El disco se llena, un plugin se queda viejo, el
certificado SSL caduca o la versión de PHP se queda atrás, y te enteras
cuando la web ya se cayó o cuando te lo dice un cliente. Timepatch revisa
tu servidor y tu WordPress de forma regular, te explica en palabras claras
qué encontró y te propone el arreglo — y **no se toca nada sin que tú lo
apruebes antes**.

**Qué incluye el piloto (30 días):**

- 1 revisión completa de salud de tu servidor y tu WordPress (disco,
  uptime, versiones de WordPress/plugins/temas, versión de PHP,
  certificado SSL y estado de tus respaldos), solo lectura: la revisión no
  cambia nada en tu servidor.
- 1 informe de salud en español claro: qué está bien, qué hay que arreglar
  y en qué orden, con el riesgo de cada cosa explicado.
- 1 plan de arreglo con los pasos exactos, qué se va a hacer y cómo se
  vuelve atrás si algo sale mal. El respaldo va siempre primero.
- La ejecución de los arreglos que tú apruebes, conmigo revisando cada paso
  y con registro de todo lo hecho.
- 1 revisión de seguimiento al final del piloto para comprobar que todo
  sigue sano.

**Qué NO hace Timepatch (esto es lo importante):**

- Nunca toca nada sin tu aprobación explícita. Recibes la propuesta por
  escrito y solo se ejecuta lo que tú digas que sí, paso por paso.
- No edita el contenido de tu web (textos, fotos, productos). Esto es
  cuidado de servidor y WordPress, no diseño ni redacción.
- No borra respaldos ni bases de datos, nunca. Tampoco cambia contraseñas
  ni toca otros sitios: cada revisión y cada arreglo es solo para tu sitio.
- No te deja solo con un informe: yo reviso cada propuesta antes de
  enviártela.

**Precio piloto:** la primera revisión de salud es **gratuita** (solo
lectura, sin compromiso). Si después quieres el cuidado mensual durante el
piloto, son **[19 USD/mes durante el piloto]** (ver justificación abajo).
Al terminar los 30 días decides si sigues o no; si sigues, el precio pasa
a [29 USD/mes] y puedes cancelar cuando quieras. Sin permanencia.

**Duración:** 30 días desde la primera revisión. Al final te entrego el
informe de cierre y decides.

Si te interesa, solo necesito que me pases los datos de la lista de abajo
(acceso SSH con llave, no contraseña) y empezamos con la revisión gratuita.
¿Te parece que lo probemos?

Gracias,
Isaac

---

**Datos que le pediré (para que el cliente lo vea venir):** dirección IP o
host del servidor, usuario SSH, tu llave pública, ruta de WordPress,
dominio y dónde guardas los respaldos. La lista exacta está en la
sección 2 y en `docs/vps-prueba.md`. Nunca te pediré la contraseña por
chat.

## 2. Precio piloto sugerido (con justificación)

Precios de mercado verificados en `docs/investigacion.md` (nov 2026):

| Referencia | Precio/mes | Qué cubre |
|---|---|---|
| ClickWP ClickProtect (piso del mercado) | $25 | Respaldos, actualizaciones, monitoreo; el trabajo práctico se cobra aparte con pases de soporte |
| GoWP Pro (competidor IA más cercano) | $39 | Ediciones por IA, respaldos diarios, escaneos; orientado a agencias, no a servidor |
| WP Buffs Maintain (entrada) | $89 | Mantenimiento humano semanal, respaldos, monitoreo |
| Típico para negocio chico | $50–$200 | Rango habitual de planes de mantenimiento |

**Precio piloto sugerido: $19/mes durante el piloto (30 días), con la
primera revisión de salud gratuita.**

Justificación:

- Está por debajo del piso psicológico del mercado ($25 de ClickWP) y por
  debajo del Pro de GoWP ($39), que es el techo realista para un plan base
  según la investigación. Entra en la banda $19–$29/mes que la
  investigación marca como hipótesis a validar, no como precio decidido.
- A diferencia de ClickWP a $25, el piloto **incluye la ejecución** de los
  arreglos aprobados, no solo avisar: el cliente no paga pases aparte.
- Es precio de piloto, no precio final: el descuento se justifica porque
  el cliente es de los primeros, el servicio es asistido por Isaac y a
  cambio se le pide permiso para usar su experiencia (sin datos sensibles)
  para mejorar el producto.
- **Precio de conversión sugerido tras el piloto: $29/mes.** Sigue por
  debajo de GoWP Pro ($39) y muy por debajo de WP Buffs ($89), y queda
  dentro de la banda validada. El cliente lo sabe desde la oferta, sin
  sorpresas al final.

> Estos precios son **sugeridos**. Isaac los confirma o los cambia antes de
> enviar la oferta; no son un compromiso con ningún cliente hasta que él
> los apruebe.

## 3. Checklist de onboarding del piloto

### 3.1 Datos que hay que pedirle al cliente

- [ ] Nombre y contacto (Workana / correo / WhatsApp) y zona horaria.
- [ ] Dominio del sitio (p. ej. `mi-negocio.mx`) y URL pública.
- [ ] IP o host del VPS y puerto SSH (normalmente 22).
- [ ] Usuario SSH (p. ej. `deploy`; nunca `root` si se puede evitar).
- [ ] Llave pública SSH del cliente o, mejor: que el cliente añada la
      llave pública de Timepatch a `~/.ssh/authorized_keys` del usuario.
      **Nunca pedir la contraseña por chat ni por correo.**
- [ ] Ruta de WordPress en el servidor (p. ej. `/var/www/mi-negocio.mx`).
- [ ] Dónde guarda los respaldos hoy (directorio, o "no tengo respaldos"
      — es un hallazgo, no un bloqueo).
- [ ] ¿Tiene staging? (Sí / No. Si no tiene, la propuesta lo dirá
      explícitamente y el riesgo quedará registrado.)
- [ ] ¿Quién aprueba los cambios? (El cliente mismo u otra persona; nombre
      y canal: Workana, correo o WhatsApp.)
- [ ] Ventana preferida para aplicar cambios (día/hora con menos tráfico).
- [ ] ¿Hay algo que NO se debe tocar bajo ningún concepto? (Anotarlo por
      escrito.)

### 3.2 Accesos: cómo se piden y cómo se guardan

- [ ] La llave privada de Timepatch vive solo en la máquina de Isaac
      (`~/.ssh/`, nunca en el repo, nunca en `data/`, nunca en el chat).
- [ ] Una llave por cliente/sitio; nunca una llave maestra para todos.
- [ ] Variables de entorno en la máquina de Isaac, nunca en archivos
      compartidos (ver `docs/vps-prueba.md`).
- [ ] Probar la conexión SSH en solo lectura antes de prometer la primera
      revisión (ver verificación en `docs/vps-prueba.md`).
- [ ] Anotar la fecha de alta del acceso y quién lo autorizó.

### 3.3 Qué se configura primero

1. Variables de entorno del sitio (host, usuario, llave, ruta WP, dominio,
   directorio de respaldos).
2. `timepatch check --ssh` (solo lectura) para confirmar que la recolección
   funciona: disco, uptime, PHP, SSL, WordPress, respaldos.
3. Si falta WP-CLI en el servidor, el chequeo marca WordPress/plugins/
   temas como "no detectado" y sigue: no es un bloqueo, se anota en el
   informe.
4. Carpeta local de trabajo del piloto (fuera del repo): planes y auditoría
   de ese cliente. No mezclar clientes en el mismo `data/`.

### 3.4 Cómo se hace la primera revisión

1. `check --ssh` → reporte estructurado (solo lectura).
2. `diagnose --ssh` → diagnóstico por reglas (y Gemini si hace falta;
   Claude solo con créditos del programa, que hoy no existen — no
   prometerlo).
3. Isaac revisa el diagnóstico y redacta el informe en español claro:
   qué está bien, qué hay que arreglar, en qué orden y con qué riesgo.
4. `plan --ssh` → plan borrador (respaldo siempre primero, rollback
   definido). Isaac lo revisa antes de enviarlo.
5. Enviar al cliente: informe + plan. **Nada se ejecuta todavía.**

### 3.5 Cómo se entrega el primer reporte

- [ ] Formato: mensaje/adjunto por el canal acordado (Workana o correo),
      en español claro, sin comandos crudos: resumen + qué se propone +
      qué puede salir mal + cómo se vuelve atrás.
- [ ] El cliente aprueba por escrito (mensaje o correo) qué pasos se
      ejecutan y cuáles no. Guardar esa aprobación con fecha.
- [ ] Solo después de la aprobación: `approve <plan-id>` (con `--dry-run`
      primero para mostrar qué haría) y luego `execute`.
- [ ] Después de ejecutar: chequeo de salud (el sitio responde, sin
      errores) y registro en la auditoría. Si algo falla, rollback al
      respaldo y aviso inmediato al cliente.
- [ ] Informe de cierre del piloto (día 30): qué se encontró, qué se
      arregló, qué queda pendiente y propuesta de continuidad a $29/mes.

## 4. Criterios de éxito del piloto

El piloto se da por bueno si se cumplen **todos** los de la lista A y al
menos dos de la lista B.

### A. Imprescindibles

- [ ] La primera revisión de salud se completó por SSH en solo lectura,
      sin incidentes y sin tocar nada.
- [ ] El cliente recibió el informe y el plan, los entendió (lo confirma
      con sus palabras, no con un "ok") y aprobó al menos un arreglo.
- [ ] Al menos un arreglo aprobado se ejecutó con respaldo previo,
      verificación posterior y registro en auditoría, sin caída del sitio.
- [ ] Cero incidentes de seguridad: ninguna credencial compartida por
      chat, ninguna llave en el repo, ningún cambio sin aprobación
      registrada.
- [ ] El cliente dice explícitamente si quiere seguir o no al terminar
      los 30 días (un "no" claro también es un piloto válido; el silencio
      no cuenta como éxito).

### B. Señales de que convierte

- [ ] El cliente acepta pasar al plan de $29/mes (o negocia, pero sigue).
- [ ] El cliente refiere a otro negocio o acepta que se use su caso
      (sin datos sensibles) como referencia.
- [ ] El diagnóstico acertó: los hallazgos del informe eran reales y la
      priorización tenía sentido para el cliente.
- [ ] El cliente aprobó un segundo cambio sin fricción (confianza ganada).

### Conversión a cliente de pago

- Al día 30, enviar el informe de cierre + propuesta de continuidad
  ($29/mes, cancelable cuando quiera).
- Si acepta: alta como cliente de pago, con su propio calendario de
  revisiones y su carpeta de auditoría separada.
- Si no acepta: revocar el acceso SSH, borrar sus credenciales locales,
  entregarle copia de sus informes y cerrar el piloto por escrito.

## 5. Riesgos y mitigaciones

| Riesgo | Qué puede salir mal | Mitigación |
|---|---|---|
| El cliente no confía en dar acceso SSH | No hay piloto | Empezar por la revisión gratuita en solo lectura; explicar la puerta de aprobación; ofrecer que sea él quien añada la llave; si se niega, no forzar: piloto cancelado sin costo |
| Un arreglo rompe el sitio | Caída o errores tras ejecutar | Respaldo verificado antes de cada cambio; dry-run antes de aprobar; rollback definido en el plan; chequeo de salud tras ejecutar; Isaac revisa cada plan antes de enviarlo |
| El cliente aprueba sin leer | Aprueba algo que no entiende | La aprobación se pide sobre el cambio en lenguaje claro, no sobre el comando; una aprobación por cambio, no por subcomando; si algo es de riesgo alto, avisar por escrito y pedir confirmación explícita |
| Sin WP-CLI o sin respaldos | Diagnóstico incompleto | WP-CLI es opcional: se marca "no detectado" y se sigue; si no hay respaldos, el primer hallazgo es ese y el primer plan es crear uno antes de cualquier otro cambio |
| Sin staging | Un cambio de riesgo no se puede probar antes | La propuesta lo dice explícitamente y el riesgo queda registrado; cambios de riesgo alto se hacen en ventana de poco tráfico y con rollback listo |
| El cliente no responde | El piloto se queda a medias | Plazo de respuesta acordado al inicio (p. ej. 5 días por propuesta); pasado el plazo, se cierra el piloto por escrito y se revoca el acceso |
| Credenciales expuestas | Llave o contraseña en chat, repo o logs | Nunca pedir contraseñas por chat; llave privada solo en `~/.ssh/` de Isaac; secretos solo por variables de entorno; revisar `git status` antes de cualquier push |
| Expectativa de "IA que lo arregla todo" | El cliente espera autonomía total | Dejar claro desde la oferta: Timepatch propone, el cliente aprueba; la IA diagnostica y explica, no ejecuta sola. Es control, no magia |
| Costo de IA | Claude no está disponible (programa cerrado, sin créditos) | El piloto corre con reglas + Gemini ($0); no prometer diagnósticos con Claude hasta que existan créditos del programa |
| Oracle / VPS de prueba | No hay entorno propio para practicar | El piloto se hace sobre el servidor real del cliente (con su permiso, en solo lectura primero); no hace falta VPS propio para el primer piloto (ver `docs/vps-prueba.md`) |

## 6. Qué falta para lanzar el primer piloto (pendiente de Isaac)

- [ ] Elegir el cliente de Workana al que se le envía la oferta (nombre
      real; no inventar ninguno).
- [ ] Confirmar o cambiar el precio piloto ($19/mes) y el de conversión
      ($29/mes).
- [ ] Confirmar el canal de aprobación con el cliente (Workana, correo o
      WhatsApp).
- [ ] Pedir los accesos según `docs/vps-prueba.md` y verificar la
      conexión SSH antes de la primera revisión.
