# BRIEF — producir un episodio nuevo de "Cápsula Curiosa" (guion → voz → beats), hasta dejarlo listo para generar dibujos

Proyecto: C:\Users\aleja\Desktop\CANAL EXPLICATIVO YT\remotion-canal  (canal de YouTube en español, vídeos "Cada X Explicado", motor de ESCENAS DE DIAGRAMA, fondo SIEMPRE blanco).
Otros agentes trabajan EN PARALELO en otros episodios: toca SOLO `episodes/<tu-slug>/`, `out/beats_<NNN>.mjs` y ficheros temporales que empiecen por `out/_<NNN>_`. NO uses git, NO ejecutes 01-assets, 02s, verify, qa-frames ni render (los hace otro proceso). No edites scripts/ ni src/.

## 1. GUION  → `episodes/<slug>/script.md`
- Frontmatter exacto (3 campos): `title: "<título>"`, `voice: "tony"`, `contentType: <historia|ciencia>`. Escribe el fichero con saltos de línea LF (con heredoc de bash, no con Python en modo texto de Windows).
- Un solo párrafo de voz tras el frontmatter. **1.550–1.700 palabras** (la voz va a ~2,8 palabras/s: hay que superar los 8:20 = 500 s; el control de calidad rechaza vídeos de menos de 8:00). Cuenta con `wc -w`.
- Estilo (mira `episodes/029-cada-accidente-nuclear-explicado/script.md` y `episodes/023-cada-veneno-mortal/script.md`): gancho potente en la 1ª frase; "Hoy vas a ver, uno por uno, …"; promesa final ("Y te aviso, al final entenderás…"); una "idea clave" previa; 8–12 casos presentados con "El primero…", "El segundo…" (o "La primera…"); cada caso con su dato concreto (fecha, lugar, qué pasó, causa, consecuencia) y una curiosidad; transiciones naturales; una sección "¿Qué tienen en común?" y un cierre con una idea final memorable. Tono didáctico, cercano, sin sensacionalismo.
- Frases cortas y claras (es texto para TTS). Sin markdown, sin viñetas, sin paréntesis, sin emojis, sin puntos suspensivos. **Escribe TODAS las cifras y años en letras** ("mil novecientos ochenta y seis", "cuarenta y tres kilómetros") — luego se alinea con la voz automáticamente.
- RIGOR: solo hechos bien establecidos. Si hay dudas, formula con cautela ("se calcula", "según algunos historiadores", "se cree que"). No inventes cifras, nombres ni citas. Nada de culpar a países/grupos ni de lenguaje que YouTube pueda desmonetizar (sin gore, sin detalles de violencia, sin instrucciones dañinas). Temas delicados: didáctico y respetuoso.
- Cada caso debe tener algo visualizable (lugar, objeto, persona histórica, mecanismo).

## 2. VOZ
- `node scripts/01-tts.mjs episodes/<slug>` (de pago; se ejecuta UNA sola vez por episodio — nunca repitas "por probar"). Genaipro no tiene saldo: el script pasa solo a ai33.pro (misma voz Tony). Puede tardar varios minutos y puede decir "too many tasks in queue" (reintenta solo). Si falla del todo, informa; no insistas en bucle.
- Comprueba: `ffprobe -v error -show_entries format=duration -of csv=p=0 episodes/<slug>/audio.mp3` ≥ 500 s. Si el guion era corto, NO regeneres: avisa en el resumen.
- Borra `episodes/<slug>/_raw.mp3`.
- Alineado guion↔voz (OBLIGATORIO): `node scripts/align-words.mjs episodes/<slug>` (Whisper escribe cifras como dígitos y el guion en letras; este paso reescribe words.json con las palabras del guion y los tiempos de Whisper). Comprueba que `node out/sentences.mjs episodes/<slug> | head -3` empieza con la primera frase del guion (si empieza con "Title/Voice/Content type", la voz leyó el frontmatter: avisa).

## 3. BEATS (escenas)
LEE `out/GUIA_ESCENAS.md`. Ejemplos recientes con los arreglos buenos: `out/beats_029.mjs`, `out/beats_030.mjs`, `out/beats_027.mjs`. Produce `out/beats_<NNN>.mjs` (exports NEW, PHOTOS, CLIPS, B). Pasos: `node out/sentences.mjs episodes/<slug>`; escribe ≈90–110 beats contiguos y en ORDEN que cubran TODO el audio desde 0:00 (cada beat 2.5–9 s); `node out/mk.mjs episodes/<slug> out/beats_<NNN>.mjs` (si falla por falta de assets.json, créalo vacío `{}` antes); `node out/timecheck.mjs episodes/<slug>` hasta OK.

REGLAS APRENDIDAS (que el control de calidad pase):
- Máx ~4 nodos por beat salvo `list`/`grid` (las etiquetas cuentan doble; el gate falla con >7 textos simultáneos; `radial` con 5 nodos o `hub`/`radial` de 4+ nodos fallan o invaden la zona del título). Para 4 nodos usa grid/flow/zigzag/ladder/timeline. Una frase con 5 ideas = parte el beat. Nunca dos plantillas iguales seguidas; reparte las de la guía; `words` máx 1 de cada 8 beats (frases de impacto cortas); `stat` para cifras/años (4 cifras sin punto).
- CLIPS: no uses los oscuros ni de 426 px: clip-lightning, clip-neurons, clip-speaker, clip-thinking, clip-city-crowd, clip-road, clip-heartbeat, clip-radio, clip-stars, clip-planet, clip-space, clip-night*, clip-textile (se renderiza negro), cocktail, hacker, lab, phone-hand, streamer, waves, kids-class. Clips nuevos de Pexels (CLIPS) con consultas inglesas luminosas, diurnas y concretas; reutiliza los existentes luminosos (`ls public/assets/clips`). ≥30 % de los nodos deben ser foto o clip si el tema lo permite; preferible un doodle bueno antes que un clip dudoso.
- DOODLES: reutiliza ids ya existentes de otros episodios cuando el significado coincida (mira `ls public/assets/library`, assets.json de otros episodios y el helper de librería `lb-` de out/beats_029.mjs); crea NUEVOS (`NEW`, con TU prefijo) solo si hace falta; objetivo ≤ 90 nuevos. Descripción en inglés, UNA cosa dibujable, estilo doodle 2D amable, "no text". Evita en descripciones palabras que disparan el filtro de seguridad (bomb, blood, gun, corpse, weapon…): usa metáforas neutras.
- FOTOS (PHOTOS): título exacto de es.wikipedia (o `en`) verificado con la API (`curl "https://es.wikipedia.org/w/api.php?action=query&titles=T&prop=pageimages|description&piprop=thumbnail&pithumbsize=600&format=json&redirects=1"`), imagen ≥1000 px de ancho, SIN texto/números/etiquetas en la imagen, sin gente real moderna identificable ni víctimas. Valen mapas, edificios, objetos, cuadros y retratos históricos de dominio público.
- Capítulos (`chap`) uno por caso/sección (rótulo corto, p. ej. "1. Tacoma Narrows"); el icono del capítulo no puede usarse como nodo de su sección. Ids únicos en kebab-case con tu prefijo.
- Empieza cada beat (`s`) con las PRIMERAS palabras EXACTAS del tramo según script.md (palabras del guion, que ahora coinciden con words.json). Rótulos en español ≤ 36 caracteres, fieles al guion.
- Un beat empieza en la primera palabra de su primera idea (el primer NODE entra al empezar el beat).

## 4. RESPUESTA
Resumen breve: nº de palabras del guion, duración del audio, nº de beats, nº de NEW, fotos/clips declarados, plantillas usadas, avisos de mk/timecheck y cualquier problema (voz, alineado).


## 5. LECCIONES NUEVAS (episodios 032-037)
- Número mínimo de nodos por plantilla (si no, el compilador falla en silencio y la escena desaparece): zigzag ≥3, timeline ≥3, cycle ≥3, list ≥3, grid ≥4, converge ≥3, radial ≥4 (pero radial/hub de 4+ nodos fallan el gate: evítalos). Con 2 nodos usa flow, ladder o versus. Al terminar puedes pasar `python out/_fix_templates.py out/beats_<NNN>.mjs` (arregla solo las que tengan pocos nodos) y repetir mk + timecheck; mira también que mk no avise de "SCENE beat N" ni de "misma plantilla seguida".
- Algunos clips de Pexels se renderizan en NEGRO aunque el fichero esté bien (clip-snow, clip-salt-lake, clip-tree-rings, clip-old-books, clip-newspaper, clip-textile, clip-stock-graphs…). Un chequeo posterior los detecta; para reducir riesgo prefiere doodles y fotos, y usa pocos clips (≈ 15-20 por episodio, solo de escenas muy visuales y luminosas).
- No uses wc/palabras a ojo: el guion debe tener ≥1.550 palabras de cuerpo para que el audio supere los 500 s.
