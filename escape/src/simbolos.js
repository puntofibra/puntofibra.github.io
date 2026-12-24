// Símbolos grabados: se usan igual en los objetos 3D (Path2D) y en los paneles (SVG)
export const SIMBOLOS = {
  luna:{art:'la Luna',d:'M62 10A42 42 0 1 0 90 66A34 34 0 1 1 62 10Z',color:'#8fb8e8'},
  sol:{art:'el Sol',d:'M50 30A20 20 0 1 0 50 70A20 20 0 1 0 50 30ZM46 6H54V22H46ZM46 78H54V94H46ZM6 46H22V54H6ZM78 46H94V54H78ZM18 24L24 18L35 29L29 35ZM76 18L82 24L71 35L65 29ZM18 76L29 65L35 71L24 82ZM71 65L82 76L76 82L65 71Z',color:'#f0b43c'},
  ojo:{art:'el Ojo',d:'M4 50Q50 8 96 50Q50 92 4 50ZM50 32A18 18 0 1 0 50 68A18 18 0 1 0 50 32ZM50 42A8 8 0 1 0 50 58A8 8 0 1 0 50 42Z',color:'#7fc98a'},
  llave:{art:'la Llave',d:'M28 30A20 20 0 1 0 28 70A20 20 0 0 0 46 56H74V70H84V56H94V44H46A20 20 0 0 0 28 30ZM28 42A8 8 0 1 1 28 58A8 8 0 1 1 28 42Z',color:'#d98a5b'},
  corona:{art:'la Corona',d:'M12 78L8 28L32 50L50 16L68 50L92 28L88 78Z',color:'#d86a86'},
  estrella:{art:'la Estrella',d:'M50 6L61 38L95 38L68 58L78 92L50 71L22 92L32 58L5 38L39 38Z',color:'#c9a0e8'},
};
export const svg=(id,color='currentColor',tam=40)=>`<svg viewBox="0 0 100 100" width="${tam}" height="${tam}" aria-hidden="true"><path fill="${color}" fill-rule="evenodd" d="${SIMBOLOS[id].d}"/></svg>`;
