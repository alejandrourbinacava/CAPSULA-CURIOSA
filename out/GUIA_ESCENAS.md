# GUÍA — escribir un episodio con el motor de ESCENAS DE DIAGRAMA (Cápsula Curiosa)

Estándar validado por el usuario ("el mejor vídeo que hemos hecho"): `episodes/025-cada-civilizacion-del-universo` (render ya hecho).
**Ejemplo trabajado completo: `out/make025b.mjs`** (lee todo el array `B`, `NEW`, `PHOTOS`, `CLIPS`). Tu trabajo es producir el equivalente para tu episodio: `out/beats_<slug>.mjs`.

## Qué es
Cada beat = UNA escena de 2.5–9 s que narra una o dos frases. Los elementos (nodos = icono doodle / foto / clip + rótulo) entran **cuando el narrador dice su palabra**, se unen con flechas que se dibujan, y todo sale junto al final. Fondo SIEMPRE blanco (identidad del canal). El motor ya añade cámara, entradas/salidas variadas, sonidos.

## Pasos
1. `node out/sentences.mjs episodes/<slug>` → frases con tiempos. Léelas TODAS (y `episodes/<slug>/script.md`).
2. Parte el guion en beats contiguos y en ORDEN que cubran todo el audio (cada beat acaba donde empieza el siguiente). Beats de 2.5–9 s (≈70–90 por vídeo). Un beat empieza en **la primera palabra de su primera idea** (el 1er NODE entra al empezar el beat).
3. Escribe `out/beats_<slug>.mjs` (formato abajo). 
4. `node out/mk.mjs episodes/<slug> out/beats_<slug>.mjs` → genera storyboard.md y añade assets; imprime avisos (assets que faltan, plantillas repetidas seguidas, icono de capítulo usado como nodo).
5. `node out/timecheck.mjs episodes/<slug>` → duración de cada beat y orden. Corrige hasta "OK" (partir beats >9.3 s, o cambiar la frase inicial `s` si empieza antes que el anterior). Repite 4–5.
NO ejecutes nada más (ni compilar sin DRY, ni 01-assets, ni qa-frames, ni verify, ni git): el resto lo hace otro proceso en secuencia. Sólo escribes `out/beats_<slug>.mjs` y lo que mk.mjs escribe dentro de tu episodio. No edites `scripts/` ni `src/`.

## Formato del módulo `out/beats_<slug>.mjs`
```js
export const NEW = { "id-doodle": "descripción en INGLÉS del dibujo (simple, 1 idea, sin texto)" };   // doodles NUEVOS (≈ $0.04 c/u)
export const PHOTOS = { "photo-x": ["consulta", "Título exacto del artículo de Wikipedia", "es"] };  // fotos reales
export const CLIPS = { "clip-x": "english stock footage query" };                                     // clips NUEVOS (si no hay uno bueno ya)
export const B = [];  const add = (s, t, n, o = {}) => B.push({ s, t, n, ...o });
add("Primeras dos palabras", "flow", [["asset-id", "rótulo", "palabra"], ...], { v: "curve", chap: ["Rótulo capítulo", "icono-id"], stat: ["valor", "unidad", "palabra"] });
```
- `s`: las PRIMERAS 3–5 PALABRAS EXACTAS de ese tramo del guion (como en script.md, orden correcto; sin puntuación problemática). Debe ser único tras el beat anterior.
- `n`: nodos `[asset, rótulo, palabra]`. `asset` = id de assets.json del episodio (doodle/foto/clip) o `"-"` (sólo texto). `palabra` = la PRIMERA palabra (del guion) de esa idea (el nodo entra cuando se dice). Rótulos en español, ≤ ~36 caracteres (se parten en 2 líneas), fieles a lo que se dice en ese momento.
- `chap`: abre un capítulo (HUD arriba-izq). Uno cada ~30–45 s, en el beat donde empieza la sección. El icono del capítulo NO puede usarse como nodo dentro de esa sección.
- `stat`: sólo para plantilla `stat` (número que cuenta). Años de 4 cifras sin punto ("1977").

## Plantillas (campo `t`) y nº de nodos
- `single` 1 nodo (idea contundente; foto/clip/doodle grande)  · `flow` 2–5 en fila con flechas (v: `curve`, `grow` sólo con doodles, `rtl`)
- `hub` nodo 0 = centro + 1–5 satélites (v: `mirror`) · `radial` centro + 3–4 satélites alrededor · `converge` 2–3 fuentes + último = resultado
- `versus` EXACTAMENTE 2 (aparece VS) · `list` 3–5 filas con ✓ · `grid` 4–6 en dos columnas sin flechas
- `ladder` 2–6 ascendente (v: `down`) · `cycle` 3–5 en anillo cerrado · `zigzag` 3–5 sube/baja · `timeline` 3–5 sobre una línea
- `stat` 1 nodo + `stat:[valor,unidad,palabra]` · `focus` nodo 0 = foto/clip grande al centro + 1–4 etiquetas alrededor (pueden ser `"-"`)
- `words` 1–4 nodos `"-"`: frase grande que se escribe con la voz; `"*texto*"` = rojo con marcador amarillo (para frases de impacto; máx ~1 de cada 8 beats)
- Variantes opcionales de cámara en `v`: `push` `pull` `track`. NO uses `dark paper tint plate tilt wipe` (cambian la identidad del canal).
- Nunca dos plantillas iguales seguidas. Reparte TODAS las plantillas.

## Reglas de calidad (el gate las comprueba)
- ≥ 30–35 % de los nodos deben ser FOTO o CLIP reales (si el tema lo permite); el resto doodles. Nunca texto solo salvo `words`.
- Ningún asset repetido en < 16 s (ni como nodo ni como icono de capítulo). Reutiliza doodles ya existentes del episodio (`assets.json`: ya están generados, cuestan 0) cuando encajen con lo que se dice; crea nuevos (`NEW`) cuando no.
- Una idea nueva cada ~2–3 s. Escenas de 1 solo nodo ≤ ~6 s. Escenas largas (7–9 s) con 3 nodos.
- `NEW`: descripción en inglés, UNA cosa concreta y dibujable, estilo doodle 2D; añade "no text" si pudiera salir texto. ids en kebab-case únicos (no repitas ids ya existentes en assets.json con otro significado).
- FOTOS: usa SIEMPRE un título exacto de Wikipedia verificado (`curl "https://es.wikipedia.org/w/api.php?action=query&titles=T&prop=pageimages|description&piprop=thumbnail&pithumbsize=600&format=json&redirects=1"`): tiene que tener imagen y la descripción debe corresponder (no cantantes, bandas, películas...). Nada de fotos de personas privadas.
- CLIPS: usa los que ya existen (`ls public/assets/clips`; miniaturas en `out/clips_sheet_1.png`, `_2`, `_3`: mira el que vayas a usar; hay malos: clip-stars, clip-planet, clip-space son oscuros/duplicados). Ya declarados en el assets.json del episodio algunos; para los demás añade `CLIPS: {"clip-x": "..."}` solo si el id existe como fichero (si el id ya existe en public/assets/clips, basta repetir el id y se reutiliza) o es nuevo (se descargará de Pexels).
- Rótulos fieles al guion; datos correctos (no inventes cifras que el guion no dice).
- Sin lenguaje que YouTube pueda penalizar (nada gore explícito ni consumo de drogas atractivo).

## Cuidado con
- `s` repetido en el guion (frases que empiezan igual): elige 4–5 palabras que sean únicas tras el beat anterior.
- Beats que empiezan a mitad de frase están bien (parte frases largas por comas).
- El 1er nodo aparece al empezar el beat: si la idea tarda en decirse, empieza el beat más tarde.
- `hub` con 1 satélite deja un hueco a la derecha; ok. `versus` necesita 2 nodos iguales de peso visual.
