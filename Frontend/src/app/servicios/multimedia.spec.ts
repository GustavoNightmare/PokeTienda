import { spriteAnimado, spriteOImagen, tieneMultimedia } from './multimedia';

describe('multimedia', () => {
  it('solo los Pokémon de la semilla con su imagen original tienen sprite animado', () => {
    expect(tieneMultimedia(25, '/images/pokemon/25.png')).toBe(true);
    expect(tieneMultimedia(143)).toBe(true);
    expect(tieneMultimedia(101)).toBe(false);
    expect(tieneMultimedia(9001, '/images/pokemon/9001.png')).toBe(false);
    expect(tieneMultimedia(25, 'https://otra.com/pikachu.png')).toBe(false);
  });

  it('arma las rutas de cada variante', () => {
    expect(spriteAnimado(7)).toBe('/images/pokemon/animados/7.gif');
    expect(spriteAnimado(7, 'espalda')).toBe('/images/pokemon/animados/espalda/7.gif');
    expect(spriteAnimado(7, 'shiny')).toBe('/images/pokemon/animados/shiny/7.gif');
    expect(spriteOImagen(9001, '/x.png')).toBe('/x.png');
  });
});
