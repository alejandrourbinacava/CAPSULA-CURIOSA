# BRIEF — guion + plan visual de un vídeo con el FORMATO NUEVO (dic-2026) de Cápsula Curiosa

Proyecto: `C:\Users\aleja\Desktop\CANAL EXPLICATIVO YT\remotion-canal`. Canal de YouTube en español sobre el cuerpo humano.
**Lee antes** `C:\Users\aleja\Desktop\CANAL EXPLICATIVO YT\05_CAMBIO_FORMATO_DIC-2026.md` (apartados 3, 4 y 5) y mira la prueba ya hecha: `episodes/041-prueba-sin-comer/script.md` (tono y arranque).
Otros agentes trabajan en paralelo en otros vídeos: toca SOLO `episodes/<tu-slug>/`. NO generes voz, imágenes ni render; NO uses git; no edites scripts/ ni src/.

## Entregas (3 ficheros en `episodes/<tu-slug>/`)

### 1) `script.md` — el guion
- Frontmatter exacto: `title: "<título>"`, `voice: "tony"`, `contentType: ciencia`. Escribe con saltos LF y UTF-8 (usa la herramienta Write, no la consola de Windows).
- Un solo párrafo de voz. **2.700–3.000 palabras** (la voz va a ~190 palabras/min → 14–16 min). Cuenta con `wc -w`.
- **Sin introducción**: la primera frase ya es el punto 1 (p. ej. «Cuatro horas sin comer. Tu cuerpo todavía no lo nota, pero…»). **10 puntos** (los de la cuadrícula). Cada punto EMPIEZA con su etiqueta dicha tal cual (p. ej. «Ocho horas.», «Veinticuatro horas.»).
- Cada punto: qué pasa (una frase), por qué pasa, un dato que sorprenda y qué significa para ti. Habla de «tú». Frases cortas, ritmo vivo, alguna pregunta retórica. Sin markdown, viñetas, paréntesis ni emojis. **Cifras y años en letras.** Ortografía y tildes impecables (revisa: estómago, azúcar, hígado, glucógeno, energía, vacío, corazón, cerebro…).
- Cierre (tras el punto 10): una frase de seguridad tipo «esto es lo que describe la ciencia, no un reto para probar en casa; si tienes dudas, habla con un médico» y «Si te ha gustado, suscríbete: en el próximo vídeo…» adelantando otro tema del cuerpo sin decirlo entero.
- **SALUD Y RIGOR (obligatorio):** solo datos respaldados por fuentes fiables: NIH/NCBI (StatPearls, Bookshelf), MedlinePlus, OMS, Mayo Clinic, Cleveland Clinic, sociedades médicas, revisiones en PubMed. Cuando un dato varía entre personas, dilo («en muchas personas», «de media», «según algunos estudios»). Nada de recomendar ayunos, dietas, retos ni tratamientos. Nada de cifras inventadas. Nada morboso ni gráfico. Cada dato numérico o llamativo debe poder citarse.

### 2) `fuentes.md` — fuentes para la descripción
Lista de 6–12 fuentes reales usadas (título, organismo, URL). Comprueba que cada URL existe con la herramienta de búsqueda web o con `curl -sI <url>` (código 200/301). Solo fuentes del tipo indicado arriba.

### 3) `f2.json` — plan visual (JSON válido, UTF-8)
```json
{
  "titulo": "<título del vídeo>",
  "mini": { "negro": "SIN COMER", "rojo": "HORA A HORA" },
  "puntos": [
    {
      "etiqueta": "4 horas",                         // 1–3 palabras, va bajo el círculo de la miniatura
      "titulo_rojo": "4 HORAS", "titulo_negro": "SIN COMER",   // título del punto en pantalla (rojo = palabra clave), MAYÚSCULAS, ≤ 24 caracteres en total
      "circulo": "<escena EN INGLÉS para el círculo: el hombre viviendo esa etapa, con 1–3 objetos>",
      "escenas": [
        { "s": "Cuatro horas sin comer",            // primeras 3–5 palabras EXACTAS del tramo, tal como están en script.md, en orden
          "img": "<escena EN INGLÉS: el hombre HACIENDO algo con 1–3 objetos (interactúa con ellos)>",
          "obj": "<OPCIONAL: un objeto suelto EN INGLÉS que entra a mitad de la escena (órgano, icono, gráfico simple)>",
          "frase": "Aún no lo notas",                // 3–5 palabras en español, sin faltas, lo esencial de lo que se dice
          "rojo": false }                            // true = frase en rojo (datos clave, 1 de cada 3 aprox.)
      ]
    }
  ],
  "cierre": [ { "s": "...", "img": "...", "frase": "...", "rojo": false } ]
}
```
- **El hombre** es siempre el mismo personaje: adulto de unos 30 años, camiseta roja (no lo describas físicamente: el sistema ya lo dibuja igual). En `img` y `circulo` di solo lo que hace y con qué objetos. Escenas amables, estilo dibujo, sin sangre, sin agujas clavadas, sin cuerpos demacrados, nada que dé miedo o asco. Si la escena es solo un objeto (sin persona), escribe `"img": "OBJ: <objeto>"`.
- **Una escena cada 7–9 segundos de voz** (≈ 25 palabras): con ~2.850 palabras salen **≈ 100–115 escenas** en total (9–12 por punto). `obj` en ~1 de cada 3 escenas para que entre algo nuevo a mitad.
- Las `s` deben estar en orden y ser únicas a partir de la escena anterior (si la frase se repite en el guion, elige otras palabras).
- Los 10 `circulo` son las escenas de la miniatura y del icono de la esquina: que cada uno se entienda sin leer (situación clara).

## Respuesta final
Breve: título, nº de palabras del guion, nº de escenas, lista de las 10 etiquetas y las fuentes principales. Señala cualquier dato médico del que tengas dudas.
