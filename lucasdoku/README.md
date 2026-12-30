# LUCASDOKU
Puzle de lógica de FuturMovil con Lucas: https://puntofibra.github.io/lucasdoku/
- `motor.js`: reglas y deducciones (pistas) · `niveles.js`: 200 niveles y 366 retos (se crean con `herramientas/genera.js`, se revisan con `herramientas/comprueba.js`) · `fx.js`: partículas y sonido · `juego.js`: pantallas y partida.
- `skins.js`: catálogo de skins. Una nueva = carpeta `skins/<id>/` con las 5 poses (y sus `_p` de 190 px de alto), `skin.css` y su ficha en `skins.js`.
- Al publicar un cambio, subir a la vez `VER` (juego.js), los `?v=` de index.html y sw.js, `version.json` y el nombre de caché de `sw.js`.
