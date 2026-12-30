/* LUCASDOKU · catálogo de skins.
   Para añadir una: carpeta skins/<id>/ con quieto, saltando, celebrando, golpeado y serio (.webp y su versión pequeña _p.webp),
   un skin.css opcional con el estilo, y su ficha aquí. Lo demás del juego no se toca. */
const SKINS=[
 {id:'lucas',nombre:'Lucas futurista',personaje:'Lucas',plural:'los Lucas',lema:'El robot de FuturMovil y su base',fondo:'circuitos',
  /* boca de cada cañón en cada pose: x, y (de 0 a 1) e inclinación en grados; sin «can», el personaje cae sin propulsores */
  can:{quieto:[[.33,.95,14],[.483,.985,0],[.632,.95,-14]],saltando:[[.297,.95,14],[.423,.985,0],[.548,.95,-14]],celebrando:[[.373,.95,14],[.49,.985,0],[.595,.95,-14]]},
  fuego:['#ff4a12','#ff9a1f','#ffe27a','#fffdf0'],
  col:['#ff6b5e','#ffa23a','#ffe04f','#a6e34a','#1fcf8b','#3fc8f7','#5b83ff','#a677f5','#ff82c6','#dfe7ea'],
  mundos:[['Base','#0f6a63'],['Hangar','#1d5fa8'],['Fundición','#a5412c'],['Invernadero','#2e8440'],['Laboratorio','#6a45b0'],['Puerto','#137a9e'],['Mina','#94651d'],['Torre','#a43670'],['Glaciar','#3c84ab'],['Núcleo','#983131']]},
 {id:'prox1',proxima:true},{id:'prox2',proxima:true},{id:'prox3',proxima:true}];
