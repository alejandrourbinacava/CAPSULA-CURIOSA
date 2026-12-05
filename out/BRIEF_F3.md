# BRIEF FORMATO 3 — plan de planos de un episodio

Canal: **Cápsula Curiosa** (YouTube, español, "Qué le pasa a tu cuerpo si…").
Objetivo del formato 3: que el vídeo NO parezca un PowerPoint. Para eso:
- hay un **plano nuevo cada 2-5 s**; los cortes ya están hechos;
- cada plano tiene **varios elementos que entran**, sincronizados con la palabra que los nombra;
- hay **movimiento constante**, que pone el motor;
- **más o menos la MITAD de los planos son clips de vídeo o fotos REALES** de stock (Pexels/Pixabay), intercalados con los dibujos.

Tu trabajo es escribir el **plan** de un episodio. Es un JSON que dice qué va en cada plano. Las posiciones, animaciones, cámara y transiciones las calcula el compilador (`scripts/f3-compile.mjs`); tú no las tocas.

## Entradas
- `episodes/<slug>/f3/shots.txt`: la lista de planos.
  - Formato de cada línea: `[nº] duración | texto de la voz | dibujos de su escena`.
  - Antes de cada punto viene una línea con los dibujos de ese punto y su descripción:
    - `sNNN`: escena con el protagonista, un hombre de camiseta roja.
    - `oNNN`: objeto suelto.
    - `circle_NN`: el hombre dentro de un círculo.
- `episodes/<slug>/script.md`: guion completo, por si necesitas contexto.

## Salida
Un único archivo `episodes/<slug>/f3/plan.json`:
```json
{ "stickers": { "nombre_pegatina": "english prompt of ONE object" },
  "shots": [ { "i": 0, "L": "big", ... }, { "i": 1, "L": "full", ... }, ... ] }
```
- Tiene que haber **un objeto por cada plano** de shots.txt (de 0 a N-1), **sin saltarse ninguno**.
- Al terminar, ejecuta `node scripts/f3-check.mjs episodes/<slug>` y corrige hasta que diga `✔ sin errores`. Intenta que queden pocos avisos.
- Puedes escribir el archivo en varias pasadas (por ejemplo, un punto cada vez). Al final debe ser UN `plan.json` válido.
- **NO** ejecutes `f3-stock`, `f3-stickers` ni nada que gaste créditos o llame a APIs. Solo escribe el plan y ejecuta `f3-check`.

## Tipos de plano (`L`)
"w" siempre es **una palabra que aparece en el texto de ESE plano**: el elemento entra cuando la voz la dice. Escríbela tal como suena, con o sin tilde. Si no hay una palabra buena, omite "w" y el elemento entra escalonado.

Rótulos: `"lab": {"t": "TEXTO", "w": "palabra", "st": "stamp"|"pill"|"plain"}`.
- `stamp`: sello rojo que golpea. Para la idea fuerte del plano.
- `pill`: etiqueta amarilla, o blanca sobre las fotos.
- `plain`: texto que se escribe solo.

### Planos REALES (con foto o clip de stock)
- **full**: el clip o la foto ocupa TODA la pantalla, con rótulo abajo, una pegatina opcional en un disco blanco y un ✓/✗ o cifra opcionales.
  `{"i":5,"L":"full","q":"man checking his wristwatch","v":true,"lab":{"t":"4 HORAS","w":"cuatro","st":"stamp"},"stk":"k:estomago","stkw":"estómago"}`
  Opcionales: `"num":{"to":90,"suf":" %","w":"noventa"}` (cifra enorme en blanco con contorno) y `"mk":{"type":"check","w":"normal"}`.
- **card**: el clip o la foto va en una tarjeta grande a un lado, y al otro lado una pegatina o dibujo con su rótulo y una flecha.
  `{"i":6,"L":"card","q":"doctor talking to patient","v":true,"lab":{"t":"PRUEBA MÉDICA","w":"prueba","st":"pill"},"stk":"k:cronometro","stkw":"rápido"}`
  Opcionales: `num` y `mk`.
- **duo**: dos fotos o clips lado a lado, cada uno con su rótulo. Para comparar o contrastar.
  `{"i":9,"L":"duo","q":"person eating breakfast","v":true,"q2":"empty plate on table","v2":false,"w2":"nada","lab":{"t":"ANTES"},"lab2":{"t":"AHORA"},"mid":"VS"}`

Reglas para `q`, la búsqueda de stock:
- **En inglés**, de 2 a 5 palabras, y **concreta y filmable**: una persona haciendo algo, un objeto o un lugar. Ejemplos: "woman drinking glass of water", "alarm clock on nightstand", "blood glucose meter finger", "man yawning at desk", "fresh fruit market".
- **Cada plano real lleva su propia consulta**: no repitas consultas en el episodio. Para pedir algo parecido, cambia el ángulo ("man yawning in car", "tired woman rubbing eyes").
- `"v": true` es clip de vídeo; `false`, foto. Apunta a unos **2/3 de vídeo** y 1/3 de foto.
- **Prohibido**: sangre, gore, cirugía abierta, agujas clavándose en primer plano, cadáveres, personas que se ahogan o inmóviles en el agua, niños en situaciones de riesgo, desnudos, marcas comerciales y pantallas con texto.
- En temas médicos van bien "doctor", "hospital corridor", "nurse taking blood pressure", "lab test tubes" o "x-ray"; también órganos en 3D, como "human heart 3d animation", con moderación.
- Lo real debe **ilustrar literalmente lo que se dice**, o servir como metáfora clara (por ejemplo, "warehouse shelves boxes" para "tu cuerpo funciona como un almacén").

### Planos de DIBUJO
- **hero**: un dibujo grande del protagonista (`img`, una `sNNN` de su escena), un rótulo, 0-2 pegatinas (`stk`) con flecha y un `mk`/`num` opcional.
  `{"i":2,"L":"hero","img":"s002","lab":{"t":"MODO ALMACÉN","w":"almacén","st":"stamp"},"stk":["k:almacen"],"stkw":"almacén"}`
  Con dos pegatinas: `"stk":["k:a","k:b"],"stkw":"palabraA","stkw2":"palabraB"`.
- **flow**: de 2 a 3 elementos en fila, unidos por flechas, cada uno con su texto. Para procesos, cadenas y causas.
  `{"i":3,"L":"flow","items":[{"r":"k:estomago","t":"DIGIERE","w":"digiere"},{"r":"k:intestino","t":"ABSORBE","w":"absorbe"},{"r":"k:cajas","t":"GUARDA","w":"guarda"}]}`
- **stat**: una cifra enorme que cuenta hasta su valor, un texto debajo y un dibujo al lado.
  `{"i":7,"L":"stat","num":{"to":90,"suf":" %","w":"noventa"},"lab":{"t":"de la comida","w":"comida","st":"plain"},"img":"s004"}`
  `num` admite: `from` (por defecto 0), `pre`, `suf` y `dec` (decimales, que se muestran con coma). La cifra tiene que ser **exactamente la que dice la voz**.
- **big**: texto gigante con un destello. Úsalo para el plano que abre cada punto ("Ocho horas." → `"t":"8 HORAS"`) y para frases-gancho muy cortas. Pegatina opcional.
  `{"i":27,"L":"big","t":"8 HORAS","w":"ocho","stk":"k:reloj"}`
- **q**: una "?" enorme, el dibujo y un rótulo. Cuando la voz hace una pregunta.
  `{"i":5,"L":"q","img":"s003","lab":{"t":"¿Cómo lo sabe?","w":"sabe"}}`
- **list**: el dibujo a un lado y, al otro, de 1 a 3 frases cortas con ✓ o ✗ que entran una a una.
  `{"i":40,"L":"list","img":"s011","items":[{"t":"Agua","w":"agua","mk":"check"},{"t":"Café solo","w":"café","mk":"check"},{"t":"Zumo","w":"zumo","mk":"cross"}]}`
- **vs**: dos dibujos enfrentados, con "VS" o una flecha en medio.
  `{"i":50,"L":"vs","a":{"r":"k:bateria_llena","t":"ANTES","w":"antes"},"b":{"r":"k:bateria_baja","t":"AHORA","w":"ahora"},"mid":"VS"}`

## Pegatinas (`k:nombre`)
Son objetos sueltos dibujados a juego con el estilo: contorno negro, colores planos y fondo transparente.
- Defínelas en `"stickers": {"nombre": "prompt"}`.
  - El nombre va en minúsculas, sin tildes, con `_`.
  - El prompt va en inglés y describe **UN solo objeto o concepto visual**, sin texto ni letras. Por ejemplo: `"a cartoon liver organ, reddish brown, with a small happy face"`.
- Ya existen y puedes usarlas sin definirlas: `estomago`, `intestino`, `cajas`, `medico`, `comida_marcada`, `cronometro`, `cubiertos`, `migas`, `almacen`.
- **Máximo 35 pegatinas nuevas por episodio**, porque cada una cuesta créditos. **Reutilízalas** en todo el episodio, pero no la misma en planos seguidos.
- Elige pegatinas versátiles: órganos (corazón, cerebro, hígado, riñón, pulmones, músculo, piel…), batería llena o baja, termómetro, gota de agua, vaso de agua, cama, despertador, cubo de azúcar, flecha de gráfico arriba o abajo, llama de grasa, rayo de energía, escudo de defensas, bacteria, lupa, calendario, báscula…
- Usa también los dibujos del episodio: `sNNN`, `oNNN` y `circle_NN`. En `hero`, `q`, `list` y `stat`, el `img` debe ser una `sNNN` **de su propia escena** (la columna derecha de shots.txt) o, como mucho, una cercana. No repitas la misma `sNNN` en dos planos de dibujo seguidos.

## Ritmo y variedad (obligatorio)
- **Planos reales (full/card/duo): entre el 45 % y el 55 % del total**, repartidos por todo el vídeo. **Nunca más de 3 seguidos** del mismo tipo (real o dibujo); lo ideal es alternar 1-2 reales con 1-2 de dibujo.
- **No pongas el mismo `L` 3 veces seguidas.** Usa todos los tipos:
  - `flow` cuando haya procesos;
  - `stat` cuando haya cifras;
  - `vs` y `duo` cuando haya comparaciones;
  - `list` cuando haya enumeraciones;
  - `q` cuando haya preguntas;
  - `big` al abrir cada punto.
- **El primer minuto, unos 15 planos, tiene que ser especialmente variado y llamativo**: real pronto, una cifra, un flow…
- Cada plano debe tener **al menos 2-3 cosas que entran**. Por ejemplo: un rótulo y una pegatina, o un rótulo y un ✓, o una cifra y un rótulo. Un plano de dibujo con solo una imagen está prohibido.

## Textos en pantalla (crítico)
- **Español impecable**: tildes, ¿ ¡, ñ, sin faltas. "Glucógeno", "páncreas", "músculo", "corazón"…
- **Cortos**: rótulos de 1 a 4 palabras (máximo 24 caracteres) e items de 1 a 3 palabras.
- Que resuman la idea del plano **sin contradecir ni inventar** nada que no diga la voz. Las cifras son exactamente las de la voz.
- MAYÚSCULAS en `stamp` y `big`; en `pill`/`plain`, como quede mejor.
- Los nombres extranjeros que en el guion se escriben con grafía fonética ("Marichich") van en pantalla con su grafía correcta ("Maričić").
