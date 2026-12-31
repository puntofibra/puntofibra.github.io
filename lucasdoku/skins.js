/* LUCASDOKU · catálogo de skins.
   Para añadir una: carpeta skins/<id>/ con quieto, saltando, celebrando, golpeado y serio (.webp y su versión pequeña _p.webp),
   (opcionales: hueco, estela, formas, son, vida, fondo; ver las que hay)
   un skin.css opcional con el estilo, y su ficha aquí. Lo demás del juego no se toca. */
const SKINS=[
 {id:'lucas',nombre:'Lucas futurista',personaje:'Lucas',plural:'los Lucas',lema:'El robot de FuturMovil y su base',fondo:'circuitos',vida:{una:'una batería',varias:'baterías',gasta:'una',dibujo:'bateria'},
  /* boca de cada cañón en cada pose: x, y (de 0 a 1) e inclinación en grados; sin «can», el personaje cae sin propulsores */
  can:{quieto:[[.33,.95,14],[.483,.985,0],[.632,.95,-14]],saltando:[[.297,.95,14],[.423,.985,0],[.548,.95,-14]],celebrando:[[.373,.95,14],[.49,.985,0],[.595,.95,-14]]},
  fuego:['#ff4a12','#ff9a1f','#ffe27a','#fffdf0'],
  col:['#ff6b5e','#ffa23a','#ffe04f','#a6e34a','#1fcf8b','#3fc8f7','#5b83ff','#a677f5','#ff82c6','#dfe7ea'],
  mundos:[['Base','#0f6a63'],['Hangar','#1d5fa8'],['Fundición','#a5412c'],['Invernadero','#2e8440'],['Laboratorio','#6a45b0'],['Puerto','#137a9e'],['Mina','#94651d'],['Torre','#a43670'],['Glaciar','#3c84ab'],['Núcleo','#983131']]},
 {id:'unicornio',nombre:'Unicornio mágico',personaje:'unicornio',fondo:'nubes',hueco:'redondo',estela:'arcoiris',son:{tipo:'sine',oct:1.5},
  formas:{chispa:'s',confeti:'h',brasa:'s'},vida:{una:'un corazón',varias:'corazones',gasta:'uno',dibujo:'corazon'},
  can:{quieto:[[.46,.95]],saltando:[[.53,.97]],celebrando:[[.48,.95]]},fuego:['#ff8fc4','#ffd66b','#8fe3ff','#c9a2ff'],
  col:['#ff8a9f','#ffb27a','#ffe27a','#b8ea8c','#7fe3c0','#86d6ff','#93a8ff','#cda2ff','#ff9ee0','#fff0f7'],
  mundos:[['Pradera','#b65fc9'],['Nubes','#6f7fe0'],['Arcoíris','#d65f9b'],['Bosque','#3f9f8a'],['Castillo','#8b62d6'],['Lago','#3f93cf'],['Jardín','#cf5f86'],['Estrellas','#5f5fc4'],['Luna','#7a6fb8'],['Reino','#c2559f']]},
 {id:'bloques',nombre:'Bloques',personaje:'muñeco',fondo:'placa',hueco:'boton',estela:'piezas',son:{tipo:'square',oct:1},
  formas:{chispa:'b',confeti:'b',brasa:'b'},vida:{una:'un bloque',varias:'bloques',gasta:'uno',dibujo:'bloque'},
  can:{quieto:[[.3,.95],[.7,.95]],saltando:[[.29,.95],[.47,.97]],celebrando:[[.35,.95],[.65,.95]]},fuego:['#e3342f','#ffd21f','#2f7de1','#2fae4e'],
  col:['#e8413a','#ff8a1f','#ffd21f','#8fce2f','#24a148','#35b8f0','#2f6fe0','#8a4fd0','#ff7fb8','#e9e4d8'],
  mundos:[['Ciudad','#2b7a3f'],['Puerto','#1f6fb5'],['Volcán','#b5402c'],['Selva','#3f8a2f'],['Castillo','#6b6f7a'],['Polo','#3f8fb5'],['Mina','#8f6a2f'],['Circo','#b5357a'],['Desierto','#b57f2f'],['Planeta','#4f3f9f']]},
 {id:'gatito',nombre:'Gatito Squishy',personaje:'gatito',fondo:'mantel',hueco:'redondo',estela:'piezas',blando:1,son:{tipo:'sine',oct:1.12},
  formas:{chispa:'f',confeti:'f',brasa:'f'},vida:{una:'una fresa',varias:'fresas',gasta:'una',dibujo:'fresa'},
  can:{quieto:[[.33,.95],[.67,.95]],saltando:[[.38,.96],[.54,.97]],celebrando:[[.33,.95],[.67,.95]]},fuego:['#ff5d73','#ff8e9c','#fff3dc','#5fcdbb'],
  col:['#ff8595','#ffb27d','#ffe07a','#b5dc7f','#6fd3bb','#86cbf2','#8a9bea','#c096e8','#ffaedb','#fff3dc'],
  mundos:[['Fresas','#ffb8c1'],['Menta','#a5e6d6'],['Vainilla','#ffe3a0'],['Arándano','#b9c4f7'],['Melocotón','#ffc9a3'],['Pistacho','#cbe6a2'],['Algodón','#f7c0e6'],['Limón','#fbee95'],['Cielo','#aedcf7'],['Pastelería','#e6c4f5']]},
 {id:'prox1',proxima:true}];
