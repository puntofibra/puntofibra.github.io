# LUCASDOKU
Puzle de lógica de FuturMovil con Lucas: https://puntofibra.github.io/lucasdoku/
- `motor.js`: reglas y deducciones (pistas) · `niveles.js`: 1000 niveles y 366 retos (se crean con `herramientas/genera.js` y `herramientas/amplia.js`, se revisan con `herramientas/comprueba.js`) · `fx.js`: partículas y sonido · `juego.js`: pantallas y partida.
- `skins.js`: catálogo de skins. Una nueva = carpeta `skins/<id>/` con las 5 poses (y sus `_p` de 190 px de alto), `skin.css` y su ficha en `skins.js`.
- `peques.js`: Modo Peques: 60 niveles (`peques-niveles.js`, generados con `herramientas/peques.js`), un bicho por nivel (`bichos.js`, dibujos en `bichos/`, separados con `herramientas/bichos.py`) y la voz de Lucas en `voz/<frase>.mp3` (lista `AUDIOS`).
- `voz.js`: hablar en el multijugador cuando son dos, si ambos encienden el altavoz.
- `enlace.js`: conexión del multijugador, directa o por relé cifrado (brokers MQTT públicos de HiveMQ y EMQX).
- `dobles.js`: multijugador de 2 a 4, a la vez o por turnos (con tiempo por turno), con partidas ganadas. Apps Script solo los empareja.
- `cuenta.js` y `Code.gs`: cuentas, progreso, logros y ranking. `Code.gs` vive dentro de la hoja «lucasdoku» de Drive (APLICACIONES › lucasdoku); tras cambiarlo hay que publicar versión nueva allí.
- Al publicar un cambio, subir a la vez `VER` (juego.js), los `?v=` de index.html y sw.js, `version.json` y el nombre de caché de `sw.js`.
