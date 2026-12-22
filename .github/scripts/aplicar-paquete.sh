#!/usr/bin/env bash
# Aplica los paquetes de cambios (.patch) subidos a la carpeta paquetes/. Lo lanza
# .github/workflows/aplicar-paquete.yml; este archivo es igual en el repositorio de tareas y en
# el del tema.
#
# Para cada paquete:
#   - Si entra sin conflictos y es el repositorio de tareas, pasa sus pruebas y, si van bien,
#     lo guarda directamente en main.
#   - Si es el tema (lo que entra en main llega a la tienda), si choca con cambios tuyos o si las
#     pruebas fallan: lo deja en una rama paquete-<nombre> y abre una propuesta (pull request)
#     para revisarlo antes.
#   - Si no encaja en este repositorio (p. ej. el del tema subido al de tareas), no cambia nada.
# El .patch se borra de main en los dos primeros casos.
set -u
git config user.name "github-actions[bot]"
git config user.email "41898282+github-actions[bot]@users.noreply.github.com"
es_tema=false; [ -f layout/theme.liquid ] && es_tema=true
tmp="${RUNNER_TEMP:-/tmp}"
resumen="${GITHUB_STEP_SUMMARY:-/dev/stdout}"
fallos=0

subir() { # sube una rama; si main cambió mientras (p. ej. el editor de Shopify), se pone al día
  for i in 1 2 3; do
    git push -q origin "$1" && return 0
    [ "$1" = main ] && git pull -q --rebase origin main
    sleep $((i * 3))
  done
  return 1
}

for p in paquetes/*.patch; do
  [ -f "$p" ] || continue
  nombre=$(basename "$p" .patch)
  rama="paquete-$nombre"
  cp "$p" "$tmp/$nombre.patch"
  git checkout -q -B "$rama" main
  git rm -q "$p"

  if git apply --3way "$tmp/$nombre.patch" 2> "$tmp/$nombre.err"; then
    estado=limpio
  elif [ -n "$(git diff --name-only --diff-filter=U)" ]; then
    estado=conflictos
  else
    echo "::error::$p no encaja con este repositorio. ¿Es el paquete del otro repositorio (tareas/tema)? Bórralo y sube el correcto."
    cat "$tmp/$nombre.err"
    echo "❌ **$nombre**: no encaja con este repositorio (¿es el del otro?). No se ha cambiado nada." >> "$resumen"
    git checkout -q -f main
    fallos=1
    continue
  fi
  conflictos=$(git diff --name-only --diff-filter=U)
  git add -A

  pruebas=""
  if [ "$estado" = limpio ] && ! $es_tema && [ -f package.json ]; then
    if npm test --silent > "$tmp/$nombre.pruebas" 2>&1; then pruebas=ok; else pruebas=fallan; fi
  fi

  if [ "$estado" = limpio ] && [ "$pruebas" = ok ]; then
    git commit -q -m "Paquete $nombre aplicado"
    git checkout -q main
    git merge -q --ff-only "$rama"
    if subir main; then
      echo "✅ **$nombre**: aplicado y guardado (las pruebas pasan)." >> "$resumen"
    else
      echo "::error::No se ha podido guardar en main"; fallos=1
    fi
    git branch -q -D "$rama"
    continue
  fi

  # Propuesta para revisar
  git commit -q -m "Paquete $nombre (para revisar)"
  if [ "$estado" = conflictos ]; then
    cuerpo="El paquete choca con cambios tuyos en estos archivos:

$(echo "$conflictos" | sed 's/^/- `/; s/$/`/')

Para cada uno: en **Files changed**, menú **⋯ → Edit file**. Busca \`<<<<<<< ours\`. Entre esa marca y \`=======\` está **lo tuyo**; entre \`=======\` y \`>>>>>>> theirs\`, **lo del paquete**. Deja lo correcto, borra las tres marcas y guarda (**Commit changes** en esta misma rama).

Al guardar, se lanza la comprobación «Comprobar paquete / sin-marcas»: cuando no quede ninguna marca se pone en verde. No la aceptes antes."
  elif [ "$pruebas" = fallan ]; then
    cuerpo="El paquete entra sin conflictos, pero **las pruebas fallan** con él. Avísanos antes de aceptarla.

\`\`\`
$(grep -E 'not ok|Error' "$tmp/$nombre.pruebas" | head -15)
\`\`\`"
  else
    cuerpo="Entra sin conflictos."
  fi
  if $es_tema; then
    cuerpo="$cuerpo

**Antes de aceptarla, míralo en la tienda sin publicarlo:** Shopify → *Tienda online → Temas → Añadir tema → Conectar desde GitHub* → este repositorio, rama \`$rama\`. Se crea un tema sin publicar: ábrelo con **Vista previa**.

Si está bien, pulsa **Merge** aquí: el tema publicado se actualiza solo. Después borra el tema de vista previa."
  else
    cuerpo="$cuerpo

Si está bien, pulsa **Merge**."
  fi
  git push -q -f origin "$rama"
  git checkout -q main
  git rm -q "$p"
  git commit -q -m "Paquete $nombre: pasado a la propuesta $rama"
  subir main || { echo "::error::No se ha podido quitar $p de main"; fallos=1; }

  if url=$(gh pr create --base main --head "$rama" --title "Paquete $nombre" --body "$cuerpo" 2> "$tmp/$nombre.pr"); then
    echo "🔎 **$nombre**: para revisar en la propuesta $url" >> "$resumen"
  else
    cat "$tmp/$nombre.pr"
    enlace="https://github.com/${GITHUB_REPOSITORY:-}/compare/main...$rama?expand=1"
    echo "::error::No se ha podido abrir la propuesta. Activa Settings → Actions → General → «Allow GitHub Actions to create and approve pull requests», o ábrela a mano: $enlace"
    echo "⚠️ **$nombre**: está en la rama \`$rama\`, pero no se ha podido abrir la propuesta. Ábrela a mano: $enlace (y activa *Settings → Actions → General → Allow GitHub Actions to create and approve pull requests* para la próxima)." >> "$resumen"
    fallos=1
  fi
done
exit $fallos
