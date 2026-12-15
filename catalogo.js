/**
 * Catálogo de lotes de Navidad por país.
 *
 * - `id` se envía al servidor y debe ser único dentro de cada país (minúsculas, números y guiones).
 * - `contenido` es la lista «Qué contiene» que se ve en la tarjeta, un artículo por línea,
 *   tal como lo describe la ficha de la tienda (los enlaces de compra están en apps-script/Code.gs).
 * - `imagen` es una ruta relativa a la carpeta public/ (jpg, png, webp o svg). Se muestra entera
 *   sobre fondo blanco en un hueco 4:3, así que valen fotos de producto con fondo blanco.
 * - `descripcion` es opcional: si existe, se muestra bajo el nombre.
 */
const LOTES_ESPANA = [
  {
    id: 'cesta-12',
    nombre: 'Cesta de Navidad Nº\u00a012',
    contenido: [
      'Paleta Bodega Gran Reserva Guillén de Guijuelo, pieza de 4,5 kg aprox.',
      'Chorizo 100% ibérico Jabuguitos Sánchez Romero Carvajal 250 g',
      'Loncheado de cabecero ibérico Ayna 100 g',
      'Botella de vino Mucho Más Tinto Blend 75 cl',
      'Lata de paté ibérico al Pedro Ximénez Indalitos 70 g',
      'Lata de crema de rulo con fruta del dragón Esencia y Sabor 70 g',
      'Tarro de mousse de mejillones con bonito Mui 115 g',
      'Caja decorada para su transporte',
    ],
    imagen: 'img/es-cesta-12.webp',
  },
  {
    id: 'cesta-29',
    nombre: 'Cesta de Navidad Nº\u00a029',
    contenido: [
      'Loncheado de paleta de cebo ibérica 50% raza ibérica Ibéricos Benito 80 g',
      'Loncheado de lomo de cebo ibérico 50% raza ibérica Ibéricos Benito 100 g',
      'Chorizo ibérico de bellota de Salamanca Dehesa de Yeltes, pieza de 200 g aprox.',
      'Salchichón ibérico de bellota de Salamanca Dehesa de Yeltes, pieza de 200 g aprox.',
      'Botella de cava Prima Vides Codorníu Brut 75 cl',
      'Botella de vino D.O.Ca. Rioja Glorioso Tinto Selección Especial 75 cl',
      'Botella de vino D.O. Ribera del Duero Altos de Tamarón Tinto Roble 75 cl',
      'Botella de aceite de oliva virgen extra Esencia del Sur 250 ml',
      'Frasco de lomos de bonito en aceite de oliva Bahía Azul 120 g',
      'Frasco de espárragos blancos Vda. de Garoz 205 g',
      'Frasco de aceitunas aliñadas con tomate seco Serpis 220 g',
      'Tarro de crema floral de queso Esencia y Sabor 100 g',
      'Lata de crema de morcilla tipo Burgos Esencia y Sabor 130 g',
      'Grissini con sésamo Barbero 125 g',
      'Bandeja de mimbre forrada de tela',
      'Caja decorada para su transporte',
    ],
    imagen: 'img/es-cesta-29.webp',
  },
  {
    id: 'cesta-27',
    nombre: 'Cesta de Navidad Nº\u00a027',
    contenido: [
      'Loncheado de paleta de cebo ibérica 50% raza ibérica Benito 80 g',
      'Cabecero ibérico Ayna 100 g',
      'Chorizo ibérico de bellota Guillén, pieza de 250 g aprox.',
      'Salchichón ibérico de bellota Guillén, pieza de 250 g aprox.',
      'Queso curado Albéniz, cuña de 200 g aprox.',
      'Botella de cava Vintage Codorníu Brut Organic 75 cl',
      'Botella de vino D.O.Ca. Rioja Cune Tinto Crianza 75 cl',
      'Porciones de turrón de Jijona y Alicante 1880 Suprema 125 g',
      'Mini hojaldres 1880 100 g',
      'Bombones de chocolate con leche La Confitería Delaviuda 100 g',
      'Lata de paté de campagne con pimiento de Espelette Zubia 135 g',
      'Caja de madera decorada con tapa',
    ],
    imagen: 'img/es-cesta-27.webp',
  },
];

const LOTES_ARGENTINA = [
  {
    id: 'torre-florecimiento',
    nombre: 'Torre del Florecimiento',
    contenido: [
      '4 cajas de chocolates gourmet: 225 g, 200 g, 150 g y 125 g',
      'Empaque de regalo en forma de torre',
      'Envoltura de regalo',
      'Tarjeta de felicitación',
    ],
    imagen: 'img/ar-torre-florecimiento.webp',
  },
  {
    id: 'navidad-chocolate',
    nombre: 'Navidad con Sabor a Chocolate',
    contenido: [
      'Botella de vino blanco seco importado 750 ml',
      'Caja de chocolates Ferrero Rocher 150 g',
      'Caja de chocolates surtidos 200 g',
      'Barra de chocolate con leche gourmet 100 g',
      'Barra de chocolate oscuro gourmet 100 g',
      'Caja de bizcochos de chocolate europeos 150 g',
      'Canasta',
      'Envoltura de regalo',
      'Tarjeta de felicitación',
    ],
    imagen: 'img/ar-navidad-chocolate.webp',
  },
  {
    id: 'delicias-dulces-saladas',
    nombre: 'Delicias dulces y saladas de Navidad',
    contenido: [
      'Surtido de embutidos estilo gourmet 250 g',
      'Salami 175 g',
      'Queso gourmet 200 g',
      'Aceitunas 300 g',
      'Mostaza 250 g',
      'Cacahuetes salados 320 g',
      'Tableta de chocolate negro 100 g',
      'Caja de galletas gourmet 125 g',
      'Envoltorio de regalo',
      'Tarjeta de felicitación',
    ],
    imagen: 'img/ar-delicias-dulces-saladas.webp',
  },
];

const LOTES_URUGUAY = [
  {
    id: 'sabores-unicos',
    nombre: 'Sabores Únicos',
    contenido: [
      'Caja de chocolates importados 180 g',
      'Caja de galletas con chispas de chocolate 100 g',
      'Barra de chocolate con leche 100 g',
      'Barra de chocolate oscuro 100 g',
      'Caja de regalo',
      'Envoltorio de regalo',
      'Tarjeta de felicitación',
    ],
    imagen: 'img/uy-sabores-unicos.jpg',
  },
  {
    id: 'alegoria-brindis',
    nombre: 'Alegoría del brindis',
    contenido: [
      'Botella de vino tinto seco importado 750 ml',
      'Galletas con nueces',
      'Pasas o nueces cubiertas de chocolate',
      'Pistachos',
      'Caja de bombones de leche',
      'Envoltorio de regalo',
      'Tarjeta de felicitación',
    ],
    imagen: 'img/uy-alegoria-brindis.png',
  },
  {
    id: 'dulces-tentaciones',
    nombre: 'Dulces Tentaciones de Oficina',
    contenido: [
      'Paquete de pretzels 120 g',
      'Caja de chocolates de leche importados 150 g',
      'Paquete de nueces mixtas 75 g',
      '3 barras de chocolate oscuro gourmet de 100 g cada una',
      'Caja de galletas gourmet europeas 150 g',
      'Caja de galletas de trigo integral 120 g',
      'Bandeja de regalo',
      'Envoltura de regalo',
      'Tarjeta de felicitación',
    ],
    imagen: 'img/uy-dulces-tentaciones.jpg',
  },
];

const LOTES_VENEZUELA = [
  {
    id: 'oro-gourmet',
    nombre: 'Oro Gourmet',
    contenido: [
      'Caja de café gourmet 250 g',
      'Caja de té negro 125 g',
      'Caja pequeña de bombones 75 g',
      'Caja de galletas gourmet con forma de fiesta 150 g',
      'Decoración navideña',
      'Envoltorio de regalo',
      'Tarjeta de felicitación',
    ],
    imagen: 'img/ve-oro-gourmet.webp',
  },
  {
    id: 'frenesi-chocolate',
    nombre: 'Frenesí de chocolate',
    contenido: [
      'Bolsa de bombones 150 g',
      '2 barras de chocolate gourmet de 100 g cada una',
      'Caja de galletas de chocolate gourmet 200 g',
      'Regalo envuelto en una canasta con decoración navideña',
      'Tarjeta de felicitación',
    ],
    imagen: 'img/ve-frenesi-chocolate.webp',
  },
  {
    id: 'gourmet-vino-tinto',
    nombre: 'Regalos Gourmet y Cesta Vino Tinto',
    contenido: [
      'Botella de vino tinto 375 ml',
      'Paquete de queso 150 g',
      'Tarro de aceitunas verdes 125 g',
      'Pack de almendras tostadas 85 g',
      'Caja de galletas crujientes 95 g',
      'Envoltorio de regalo',
      'Tarjeta de felicitación',
    ],
    imagen: 'img/ve-gourmet-vino-tinto.webp',
  },
];

export const PAISES = {
  argentina: { nombre: 'Argentina', lotes: LOTES_ARGENTINA },
  espana: { nombre: 'España', lotes: LOTES_ESPANA },
  uruguay: { nombre: 'Uruguay', lotes: LOTES_URUGUAY },
  venezuela: { nombre: 'Venezuela', lotes: LOTES_VENEZUELA },
};

export function buscarLote(pais, loteId) {
  if (typeof pais !== 'string' || !Object.hasOwn(PAISES, pais)) return null;
  return PAISES[pais].lotes.find((lote) => lote.id === loteId) ?? null;
}
