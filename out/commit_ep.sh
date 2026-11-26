#!/bin/bash
# commit_ep.sh <slug> <num>: compila ya hecho; fuerza fotos/clips usados, library, episodio y active.txt
set -e
slug=$1; num=$2; dir=episodes/$slug
node scripts/verify.mjs $dir > /dev/null 2>&1 || { echo "GATE FALLA en $dir: no se sube"; exit 1; }  # SIEMPRE con la carpeta explícita (sin argumento verifica episodes/active.txt)
node -e "
const a=JSON.parse(require('fs').readFileSync('$dir/assets.json','utf8'));
const s=JSON.parse(require('fs').readFileSync('$dir/scenes.json','utf8'));
const used=new Set(s.elements.map(e=>e.src).filter(Boolean));
const out=[];for(const [k,v] of Object.entries(a)){ if(v.file && used.has(v.file) && (v.kind==='cutout'||v.kind==='clip')) out.push('public/'+v.file) }
console.log(out.join('\n'))" > out/media_$num.txt
xargs -a out/media_$num.txt git add -f
[ -n "$NOACTIVE" ] || echo "$dir" > episodes/active.txt
git add episodes/active.txt $dir public/assets/library scripts src
git commit -q -m "$num: reescrito con el motor de escenas de diagrama" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
git pull -q --rebase --autostash 2>&1 | tail -1 || true
git push -q 2>&1 | tail -1 || true
git log --oneline | head -1
