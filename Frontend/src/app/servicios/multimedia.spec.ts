import { colorTexto, fondoTipos, spriteDe, spriteOImagen, tieneSprite } from './multimedia';

describe('multimedia', () => {
  const pikachu = {
    imagen: '/images/pokemon/25.png', spriteFrente: '/a/25.gif', spriteEspalda: '/a/e/25.gif', spriteShiny: null, grito: '/g/25.ogg',
  };

  it('usa los sprites guardados en el Pokémon (también los de Pokémon nuevos)', () => {
    expect(tieneSprite(pikachu)).toBe(true);
    expect(spriteDe(pikachu, 'espalda')).toBe('/a/e/25.gif');
    expect(spriteDe(pikachu, 'shiny')).toBeNull();
    expect(spriteOImagen(pikachu)).toBe('/a/25.gif');
    const nuevo = { imagen: '/api/media/x.png', spriteFrente: '/api/media/mewtwo.gif' };
    expect(spriteOImagen(nuevo)).toBe('/api/media/mewtwo.gif');
    expect(spriteOImagen({ imagen: '/x.png' })).toBe('/x.png');
  });

  it('elige texto oscuro o blanco según el color del tipo', () => {
    expect(colorTexto('#F7D02C')).toBe('#1f2a17'); // Eléctrico (amarillo)
    expect(colorTexto('#735797')).toBe('#ffffff'); // Fantasma (morado)
  });

  it('arma el fondo con los colores de los dos tipos', () => {
    const fondo = fondoTipos(['#7AC74C', '#A33EA1']);
    expect(fondo).toContain('#7AC74C');
    expect(fondo).toContain('#A33EA1');
    expect(fondoTipos(undefined)).toContain('#A8A77A');
  });
});
