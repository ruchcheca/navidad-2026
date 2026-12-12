// Reglas del formulario de envío. Las usan tanto el navegador como el servidor.
export const CAMPOS = {
  nombre: { min: 3, max: 120, multilinea: false, mensaje: 'Indica tu nombre y apellidos.' },
  direccion: { min: 5, max: 300, multilinea: true, mensaje: 'Indica la dirección completa.' },
  ciudad: { min: 2, max: 100, multilinea: false, mensaje: 'Indica la ciudad.' },
  paisEnvio: { min: 2, max: 60, multilinea: false, mensaje: 'Indica el país.' },
};

export function limpiarTexto(valor, multilinea = false) {
  if (typeof valor !== 'string') return '';
  let texto = valor
    .normalize('NFC')
    .replace(/\r\n?/g, '\n')
    .replace(/[\u0000-\u0009\u000B-\u001F\u007F​-‏‪-‮⁦-⁩]/g, ' ');
  if (!multilinea) texto = texto.replace(/\n/g, ' ');
  return texto
    .split('\n')
    .map((linea) => linea.replace(/ {2,}/g, ' ').trim())
    .filter(Boolean)
    .join('\n');
}

export function validarDatosEnvio(datos) {
  const limpios = {};
  const errores = {};
  for (const [campo, regla] of Object.entries(CAMPOS)) {
    const valor = limpiarTexto(datos?.[campo], regla.multilinea);
    limpios[campo] = valor;
    if (valor.length < regla.min) errores[campo] = regla.mensaje;
    else if (valor.length > regla.max) errores[campo] = `Máximo ${regla.max} caracteres.`;
  }
  return { limpios, errores };
}
