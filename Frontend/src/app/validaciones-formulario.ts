// Letras Unicode: conserva tildes, ñ y nombres de otros idiomas.
export const NOMBRE_PERSONA = /^[\p{L}\p{M}]+(?:[ '\u2019-][\p{L}\p{M}]+)*$/u;
export const NOMBRE_USUARIO = /^[a-zA-Z0-9_.-]{3,30}$/;
export const SOLO_DIGITOS = /^\d+$/;
