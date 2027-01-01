# JAQUEBOT
Ajedrez de FuturMovil con Lucas: https://puntofibra.github.io/jaquebot/
- `motor.js`: reglas completas e IA propia de 15 niveles (se comprueba con `herramientas/prueba.js`) · `ia.js`: la IA en un worker · `misiones.js`: misiones en las que solo mueve el jugador.
- `tablero.js`: tablero 3D con Three.js. Tras cambiarlo hay que ejecutar `herramientas/empaqueta.sh`, que crea `tablero.min.js`.
- `datos.js`: retos, 100 niveles de aventura y 34 lecciones de peques. Lo crean `herramientas/retos.js` (busca mates) y `herramientas/aventura.js` (lo monta y lo comprueba).
- `juego.js`: pantallas y partida · `modos.js`: aventura, rivales, dos jugadores, peques, desafíos y colección · `sonido.js`: efectos, música y voz · `fx.js`: confeti y fuego de Lucas.
- `online.js`, `enlace.js`, `voz.js`: partidas online, directas o por relé cifrado. Apps Script solo empareja.
- `cuenta.js` y `Code.gs`: cuentas, progreso y ranking. `Code.gs` vive en la hoja «jaquebot» de Drive (APLICACIONES › jaquebot); tras cambiarlo hay que publicar versión nueva allí.
- Al publicar un cambio, subir a la vez `VER` (juego.js), los `?v=` de index.html y sw.js, `version.json` y el nombre de caché de `sw.js`.
