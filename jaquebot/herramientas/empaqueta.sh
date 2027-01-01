#!/bin/sh
# une tablero.js con Three.js en tablero.min.js. Necesita: npm i three@0.180 esbuild (en la carpeta LAB)
cd "$(dirname "$0")/.."; NODE_PATH="$LAB/node_modules" "$LAB/node_modules/.bin/esbuild" tablero.js --bundle --minify --format=iife --global-name=Tablero3D --outfile=tablero.min.js
