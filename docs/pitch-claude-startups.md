# Pitch — Timepatch para Claude for Startups

> Documento de trabajo, fase 1 (2026-11-20). No hay clientes, tracción ni
> métricas todavía: todo lo que aquí se afirma como hecho está construido o
> verificado; lo demás se marca como plan.

## Qué construimos

**Timepatch** es un agente que cuida servidores y webs de
negocios pequeños: VPS con WordPress. En su primera versión ya funciona de
punta a punta en modo demo:

- **Colectores de solo lectura por SSH**: disco, carga, uptime, versión de
  WordPress core, plugins y temas, versión de PHP, expiración del
  certificado SSL y estado del último respaldo. Datos estructurados con
  timestamp.
- **Diagnóstico por reglas** ($0, siempre disponible) y **diagnóstico con
  IA** vía proveedores intercambiables.
- **Plan de arreglo** con pasos, nivel de riesgo por paso, comando exacto y
  rollback. El respaldo va siempre primero.
- **Modelo "propone y el cliente aprueba"**: nada se ejecuta sin una
  aprobación explícita registrada. Dry-run que muestra qué haría sin
  hacerlo. Auditoría append-only (JSONL) de cada chequeo, propuesta,
  aprobación y ejecución.
- **CLI funcional**: `timepatch check / diagnose / plan / approve / execute /
  audit / status`, con modo demo (servidor sano y servidor con problemas).
- **53 pruebas unitarias en verde** (Node test runner; 24 de fase 1 + 29
  de seguridad de fase 2) y landing page estática.

Repositorio: código TypeScript + Node, `README.md` con arquitectura,
instrucciones de demo, conexión SSH real y push a GitHub.

## Cómo Claude es el cerebro del producto

Claude no es un adorno: es el componente que convierte datos crudos en
decisiones que un dueño de negocio puede entender y aprobar.

1. **Diagnóstico**: Claude lee el reporte estructurado del servidor
   (disco, versiones, SSL, respaldos) y lo traduce a hallazgos priorizados
   en español claro, con evidencia citada. Sin Claude, el producto solo
   tiene reglas: detecta, pero no explica ni prioriza.
2. **Priorización**: no todos los problemas pesan igual. Claude ordena por
   riesgo real de negocio (un SSL a 9 días de vencer pesa más que un tema
   desactualizado) y lo justifica.
3. **Planes de arreglo**: Claude redacta los pasos, estima el riesgo de
   cada uno y propone el rollback. Es lo que el cliente lee antes de
   aprobar: la calidad del plan es la confianza del producto.
4. **Comunicación con el cliente**: los resúmenes que recibe el dueño del
   negocio (qué pasó, qué se va a hacer, qué puede salir mal) los escribe
   Claude, no un template.

El diseño es de proveedores (`rules | gemini | claude`). Claude es la vía
de producción; Gemini es el motor de desarrollo y pruebas.

## Por qué ahora

- **WordPress corre ~40% de la web** y la inmensa mayoría son negocios
  pequeños sin administrador de sistemas: el dueño es también el que
  atiende el mostrador. Cuando su web se cae o la hackean por un plugin
  viejo, se entera por sus clientes.
- **El mercado ya paga por esto**: el cuidado/mantenimiento de WordPress se
  vende entre $25 y $435/mes (lo típico, $50–$200). Es un gasto que el
  negocio pequeño ya entiende; lo que no existe es una versión con agente
  de IA que explique y proponga en su idioma, a precio de negocio chico.
- **La competencia con IA vende a empresas**, no al negocio chico. La
  brecha es precio, idioma y confianza (el modelo de aprobación es justo
  lo que un dueño desconfiado necesita para dejar entrar a un agente a su
  servidor).
- **El programa Claude for Startups está cerrado en este momento** (grupo
  completo, nov 2026, solo lista de espera). Eso nos da el tiempo para
  llegar con producto construido, no con una idea: cuando reabra, Timepatch ya
  corre, ya tiene usuarios piloto y ya usa Claude como cerebro.

## Plan de tracción (sin inventar nada)

No hay clientes ni métricas todavía. El plan, realista, es:

1. **Primeros usuarios = clientes reales de mantenimiento**: el fundador
   ya hace mantenimiento de VPS/WordPress como freelance (trabajos de
   depuración y mantenimiento de VPS en Hostinger, con WordPress, y
   automatización). Esos clientes son los primeros pilotos: ya confían en
   él, ya pagan por el servicio, y el agente les da más por lo mismo.
2. **De servicio a producto**: el piloto corre como servicio asistido
   (el fundador revisa cada plan antes de enviarlo al cliente). Cuando los
   planes de Claude acierten de forma consistente, el piloto pasa a
   autoservicio con aprobación del cliente.
3. **Canal**: Workana y referidos de esos mismos clientes. Sin gasto en
   anuncios en fase 1.
4. **Señal de éxito de fase 1**: 3–5 negocios piloto usando Timepatch a diario
   y aprobando planes. No prometemos cifras de ingresos hasta tenerlos.

## Modelo de costos — la regla que manda

**Decisión del fundador (2026-11-20): no paga por Claude de su bolsillo.**
Ni suscripción ni API. El producto está diseñado alrededor de esa regla:

| Fase | Motor | Costo para el fundador |
| --- | --- | --- |
| Desarrollo y pruebas | Reglas + Gemini (llave ya conectada) | $0 |
| Producción | Claude | Solo con créditos del programa Claude for Startups |

La integración con Claude está **cableada pero inactiva por defecto**:
solo se enciende con `ANTHROPIC_API_KEY` **y** `CLAUDE_ENABLED=true`.
Sin ambas, el producto sigue funcionando con reglas y Gemini. El gasto de
API de Claude en producción se cubre con los créditos del programa
($1,000 en créditos API en el nivel base), no con dinero del fundador.
Si los créditos se agotan, el producto vuelve a reglas + Gemini; nunca
genera un cargo sorpresa.

## Lo que falta (checklist para aplicar al programa)

- [x] **Nombre de marca definitivo**: **Timepatch**, elegido por el
  fundador el 2026-11-20 (ver `docs/verificacion-fase1.md`). La ruta de
  dominio es **timepatch.dev** (ver abajo); timepatch.com está
  registrado y estacionado y NO es nuestro.
- [ ] **Empresa constituida** (requisito del programa; fundada en los
  últimos 5 años).
- [ ] **Dominio + correo de empresa**: registrar **timepatch.dev**
  (gratis 1 año con el GitHub Student Developer Pack, oferta de
  Name.com; Isaac ya está en el programa) y confirmar el registro.
  Respaldos: timepatch.me (Namecheap, también gratis 1 año con el pack)
  y timepatch.tech. El correo de empresa debe coincidir con el dominio
  (p. ej. `hola@timepatch.dev`): el programa Claude for Startups lo
  exige. La renovación después del año gratis es pagada.
- [ ] **Cuenta de Anthropic Console** y llave API (por canal seguro;
  solo se activa con `CLAUDE_ENABLED=true`).
- [ ] **Cuenta de GitHub** para publicar el repo (instrucciones de push
  en el README; no se ha subido nada).
- [ ] **Web real**: la landing de este repo (`landing/index.html`) es la
  base; falta publicarla en timepatch.dev una vez registrado.
- [ ] **Pilotos**: 3–5 negocios reales usando el producto.
- [ ] **Boletín del programa**: el programa está cerrado ahora; hay que
  apuntarse a la lista de espera en
  <https://claude.com/programs/startups> y aplicar cuando reabra.

## Riesgos honestos

- **Conseguir los primeros clientes**: la audiencia actual del fundador
  no es de dueños de negocios. Mitigación: los pilotos salen de su
  clientela freelance real, no de sus redes.
- **Confianza**: un agente que toca servidores ajenos es un producto de
  confianza. Mitigación: solo lectura por defecto, aprobación explícita,
  dry-run, auditoría append-only y respaldo primero.
- **Dependencia de créditos**: si el programa no acepta la startup, Claude
  en producción no se paga. Mitigación: el producto corre completo con
  reglas + Gemini; Claude es mejora, no dependencia vital.
