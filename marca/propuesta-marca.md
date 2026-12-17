# Timepatch — Propuesta de identidad de marca

Identidad creada el 2026-12-13. Sin nombre personal: la marca es Timepatch.
Sin emojis. Iconografía de trazo estilo Lucide. Nada de vender humo: la
marca promete solo lo que el producto hace hoy.

## 1. Estrategia

**Qué es.** Timepatch es un agente que vigila el servidor VPS y el sitio
WordPress de un negocio pequeño a la vez, diagnostica lo que encuentra en
lenguaje claro y propone el arreglo. Nada se ejecuta sin aprobación del
cliente.

**Posicionamiento.** «El parche que vigila tu web». Las herramientas de
WordPress no ven el servidor y las de servidor no ven WordPress; Timepatch
cubre los dos lados juntos, que es el hueco que nadie atiende para negocios
pequeños. No compite por ser el panel más completo ni el más barato:
compite por tranquilidad verificable.

**Promesa.** Te enteras por Timepatch, no por un cliente. Cada arreglo se
propone antes de ejecutarse y queda registrado.

**Personalidad.** Seria, clara, cercana. Como un técnico de confianza que
habla sin tecnicismos innecesarios y muestra evidencia. Nada de urgencia
falsa, nada de superlativos, nada de prometer clientes o resultados que no
existen.

**Arquetipo.** El Cuidador con oficio de Artesano: protege lo que el
negocio ya construyó y repara con método (diagnóstico, propuesta,
aprobación, registro). No es el héroe que salva el día con magia; es el
que evita que el día se arruine.

**Audiencia.** Dueños de negocios pequeños con WordPress (tiendas,
servicios, membresías) que no tienen equipo técnico y temen caídas, hackeos
y certificados vencidos.

## 2. El logo: concepto

**«Parche pulso».** Tres ideas en un solo trazo continuo de lectura:

1. **El parche**: cuadrado redondeado verde, la pieza que se aplica para
   reparar. Es también el contenedor tipo app, reconocible en perfiles y
   favicon.
2. **El tiempo**: anillo de reloj abierto por la derecha. El hueco no es
   un defecto: es la abertura por donde sale la señal.
3. **La vigilancia**: la línea de pulso (monitor de signos vitales /
   uptime) cruza el anillo y sale por la abertura. El sitio tiene pulso y
   alguien lo está mirando.

El símbolo evoluciona el favicon que la landing ya usaba (cuadrado verde
con pulso), conservando el reconocimiento acumulado, y le suma el anillo
de tiempo con geometría construida, no decorada.

### Construcción sobre retícula

Retícula base de 64 × 64 unidades. Todo trazo es múltiplo de la unidad.

| Elemento | Medida |
|---|---|
| Parche | cuadrado de 56 × 56 en (4, 4), radio de esquina 16 |
| Anillo de reloj | centro (32, 32), radio 17, abertura de 110° a la derecha (de −55° a 55°) |
| Pulso | polilínea (18,32) → (25,32) → (29,23) → (35,41) → (39,32) → (47,32) |
| Grosor de trazo | 5 unidades, extremos y uniones redondeados |
| Wordmark | Inter SemiBold, 34 unidades, tracking −1, línea base en y = 44 |
| Separación símbolo–wordmark | 16 unidades (un cuarto del símbolo) |

El pico del pulso (29, 23) y el valle (35, 41) quedan dentro del anillo;
el segmento final sale por la abertura y termina en x = 47, antes del
borde del parche. Nada toca nada: cada elemento respira.

### Área de respeto y tamaños mínimos

- **Área de respeto**: alrededor del logo, un margen libre igual a la
  altura de la «T» del wordmark (o 16 unidades en la retícula del símbolo
  solo). Ningún texto, borde ni imagen entra ahí.
- **Tamaño mínimo del lockup completo**: 96 px de ancho en pantalla,
  28 mm en impreso. Por debajo, usar solo el símbolo.
- **Tamaño mínimo del símbolo**: 16 px (favicon). A ese tamaño se lee el
  parche verde con el pulso; el anillo se sugiere. Verificado por
  renderizado a 96, 48, 32 y 16 px.

### Variantes

| Archivo | Uso |
|---|---|
| `logo-principal-oscuro.svg` | Fondo oscuro (landing, X en modo oscuro) |
| `logo-principal-claro.svg` | Fondo claro (documentos, LinkedIn, Workana) |
| `logo-monocromo-negro.svg` | Una tinta negra (impresión, sellos, fax mental) |
| `logo-monocromo-blanco.svg` | Una tinta blanca sobre foto o color |
| `simbolo.svg` | Avatar de perfil, app icon, redes |
| `simbolo-monocromo-negro.svg` / `-blanco.svg` | Símbolo a una tinta |
| `favicon.svg` | Pestaña del navegador |
| `simbolo-512.png`, `simbolo-1024.png` | Perfiles y tiendas que piden PNG |
| `logo-oscuro-1024.png`, `logo-claro-1024.png` | Lockup en PNG transparente |

En monocromo el parche va relleno y el trazo en negativo, para que el
símbolo nunca dependa del color para entenderse.

## 3. Paleta

| Color | Hex | Uso |
|---|---|---|
| Verde Timepatch | `#22C55E` | Parche, acentos, «patch» del wordmark sobre oscuro |
| Verde profundo | `#15803D` | «patch» y enlaces sobre fondo claro (contraste AA) |
| Tinta del parche | `#052E16` | Trazo dentro del parche verde |
| Fondo oscuro | `#0B1220` | Fondos principales, texto sobre claro |
| Blanco | `#FFFFFF` | Wordmark sobre oscuro, fondos claros |
| Gris de apoyo | `#64748B` | Texto secundario sobre claro |
| Ámbar de aviso | `#F59E0B` | Solo estados de advertencia del producto |
| Rojo de alerta | `#DC2626` | Solo estados críticos del producto |

Reglas: el verde es señal de «todo bien / aprobado», no decoración. Ámbar
y rojo nunca en marketing, solo en estados reales del sistema. Sobre
claro, el verde `#22C55E` no se usa para texto pequeño (contraste
insuficiente): para eso está `#15803D`.

## 4. Tipografía

- **Inter** en todo: SemiBold (600) para wordmark y titulares, Regular
  (400) y Medium (500) para texto. Es la tipografía que la landing ya
  carga; la marca no introduce una segunda familia.
- Wordmark siempre «Timepatch» en una palabra, T mayúscula, resto en
  minúscula. Nunca «TimePatch», nunca «TIME PATCH», nunca con guion.
- Titulares con tracking ligeramente cerrado (−0.02em), frases cortas,
  sin exclamaciones en cadena.

## 5. Voz y tono

- Español claro, directo, sin tecnicismos sin explicar. Si se nombra SSL,
  se dice qué pasa si vence.
- Evidencia antes que adjetivos: «revisamos disponibilidad, SSL, versión
  y cabeceras» en vez de «protección total».
- La aprobación del cliente se repite como garantía central: «nada se
  ejecuta sin tu aprobación».
- Sin nombre personal en la marca: habla Timepatch, no una persona.
- Sin emojis en sitio, perfiles ni materiales. Iconos de trazo estilo
  Lucide cuando haga falta un icono.
- Nunca prometer clientes, cifras de ahorro, posiciones en Google ni
  seguridad absoluta. Lo que no está verificado, no se afirma.

Frase de apoyo (tagline) para perfiles y landing:
**«Tu web cuidada, sin sorpresas.»**

## 6. Aplicaciones

- **Landing (timepatch.dev)**: lockup oscuro en el encabezado, favicon
  nuevo, og-image con el símbolo. Fondo `#0B1220`, verde solo como señal.
- **X (@Latzii1)**: avatar `simbolo-512.png`, nombre visible «Timepatch»,
  bio de marca sin primera persona, enlace a timepatch.dev.
- **LinkedIn**: logo claro en publicaciones y documentos; el perfil
  personal no se disfraza de empresa, la marca va en el contenido.
- **Workana**: nombre público Timepatch, avatar símbolo, título
  «Mantenimiento de WordPress y servidores VPS | Timepatch».
- **Correo (hola@timepatch.dev)**: firma mínima con wordmark en texto,
  sin imágenes pesadas: «Timepatch — Tu web cuidada, sin sorpresas ·
  timepatch.dev».
- **Documentos y propuestas**: lockup claro arriba a la izquierda, área
  de respeto respetada, Inter en todo el documento.

## 7. Qué no hacer

- No recolorear el parche ni el trazo fuera de la paleta.
- No estirar, rotar, inclinar ni poner sombra o degradado al logo.
- No separar el pulso del anillo ni usar el anillo solo.
- No poner el lockup sobre fotos con poco contraste: ahí va monocromo.
- No escribir el nombre con otra capitalización ni otra tipografía.
- No agregar emojis, insignias, estrellas ni «verificado» inventados.
- No usar el nombre personal de nadie como parte de la marca.

## 8. Por qué funciona (teoría de marcas globales)

- **Simplicidad**: dos elementos (parche y trazo) que se dibujan de
  memoria. Las marcas duraderas se reducen a una forma; esta se reduce a
  un cuadrado verde con pulso.
- **Distintividad**: el anillo abierto con el pulso saliendo no es el
  escudo genérico de la ciberseguridad ni el engrane genérico del
  mantenimiento. Ocupa un territorio visual propio en su categoría.
- **Memorabilidad**: la forma cuenta la historia completa sin palabras
  (tiempo + vigilancia + reparación), y el nombre la repite: Time +
  patch. Nombre y símbolo se refuerzan, no se duplican.
- **Escalabilidad**: construido sobre retícula con un solo grosor de
  trazo; funciona de favicon de 16 px a rótulo, en color y a una tinta.
- **Atemporalidad**: geometría básica, sin efectos de moda (sin
  degradados, sin 3D, sin brillos). El verde ya estaba en uso; la
  identidad lo ordena en vez de cambiarlo por novedad.
- **Coherencia**: mismo verde, misma tipografía y misma voz en landing,
  perfiles, correo y propuestas. Una marca global no es un logo bonito:
  es el mismo gesto repetido sin fricción en cada punto de contacto.

## 9. Archivos

Todo en `~/workspace/startup-agente-servidores/marca/`: SVG editables,
PNG exportados, esta propuesta y `brand-board.html` como lámina de
presentación. Los SVG del wordmark usan texto Inter; para imprenta o
terceros sin la fuente, convertir el texto a curvas antes de enviar.
