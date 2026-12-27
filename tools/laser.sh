#!/bin/sh
# Genera dist/laser.js. Uso: sh tools/laser.sh <carpeta de sunengine>
# SunRing no se compila: guarda una copia del convertidor, como con la cámara.
set -e
engine=$(cd "$1" && pwd)
here=$(cd "$(dirname "$0")" && pwd)
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
cd "$work"
npm init -y >/dev/null
npm install --silent --no-audit --no-fund esbuild@0.25.12 fflate@0.8.2
mkdir -p node_modules/@magiclab-coding
cp -r "$engine" node_modules/@magiclab-coding/sunengine
cp "$here/laser.js" entrada.js
version=$(node -p "require('$engine/package.json').version")
npx esbuild entrada.js --bundle --minify --charset=utf8 --format=iife --target=es2020 --legal-comments=inline \
  --banner:js="// SunEngine $version · convertidor para láser. Generado con tools/laser.sh: no editar." \
  --outfile="$here/../dist/laser.js"
