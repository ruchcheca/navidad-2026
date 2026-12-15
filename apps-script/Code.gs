/**
 * Lote de Navidad: recibe el formulario de la web y te lo envía por email.
 *
 * Puesta en marcha (detalle en el README):
 *   1. Implementar → Nueva implementación → Aplicación web.
 *      Ejecutar como: «Yo». Quién tiene acceso: «Cualquier usuario».
 *   2. Autorizar el permiso para enviar correo en tu nombre.
 *   3. Copiar la URL que termina en /exec en public/config.js.
 *
 * Los pedidos llegan al correo de la cuenta que implementa el script. Para enviarlos a otra dirección:
 * Configuración del proyecto → Propiedades del script → EMAIL_DESTINO.
 *
 * En local, `npm run dev` y `npm test` ejecutan este mismo fichero con los servicios de Google simulados.
 * Sintaxis conservadora a propósito (sin ?. ni ??) para que se comporte igual en Apps Script.
 */

const PAISES = { argentina: 'Argentina', espana: 'España', uruguay: 'Uruguay', venezuela: 'Venezuela' };

// Deben coincidir con public/validacion.js (los tests lo comprueban).
const CAMPOS = {
  nombre: { min: 3, max: 120, multilinea: false, mensaje: 'Indica tu nombre y apellidos.' },
  direccion: { min: 5, max: 300, multilinea: true, mensaje: 'Indica la dirección completa.' },
  ciudad: { min: 2, max: 100, multilinea: false, mensaje: 'Indica la ciudad.' },
  paisEnvio: { min: 2, max: 60, multilinea: false, mensaje: 'Indica el país.' },
};

// Ficha de compra de cada lote, por país: es lo que identifica sin dudas el lote en el email.
// Las claves deben coincidir con los `id` de public/catalogo.js (los tests lo comprueban).
// Van aquí y no en la web porque public/ se publica.
const ENLACES_COMPRA = {
  argentina: {
    'torre-florecimiento':
      'https://www.canastasderegalointernacionales.com/regalos/Torre_Florecimiento-para-argentina.htm',
    'navidad-chocolate':
      'https://www.canastasderegalointernacionales.com/regalos/Navidad_con_Sabor_a_Chocolate-para-argentina.htm',
    'delicias-dulces-saladas':
      'https://www.canastasderegalointernacionales.com/regalos/Sweet_and_Savoury_Christmas_Delights-para-argentina.htm',
  },
  espana: {
    'cesta-12': 'https://www.carrefour.es/supermercado/cesta-de-navidad-n-12/R-VC4AECOMM-448362/p',
    'cesta-29': 'https://www.carrefour.es/supermercado/cesta-de-navidad-n29/R-VC4AECOMM-659525/p',
    'cesta-27': 'https://www.carrefour.es/supermercado/cesta-de-navidad-n27/R-VC4AECOMM-505849/p',
  },
  uruguay: {
    'sabores-unicos': 'https://www.canastasderegalointernacionales.com/regalos/Sabores_Unicos-para-uruguay.htm',
    'alegoria-brindis': 'https://www.canastasderegalointernacionales.com/regalos/Alegoria_del_brindis-para-uruguay.htm',
    'dulces-tentaciones':
      'https://www.canastasderegalointernacionales.com/regalos/Dulces_Tentaciones_de_Oficina-para-uruguay.htm',
  },
  venezuela: {
    'oro-gourmet': 'https://www.canastasderegalointernacionales.com/regalos/Gourmet_Gold-para-venezuela.htm',
    'frenesi-chocolate': 'https://www.canastasderegalointernacionales.com/regalos/Chocolate_Frenzy-para-venezuela.htm',
    'gourmet-vino-tinto':
      'https://www.canastasderegalointernacionales.com/regalos/Gourmet_Gifts_and_Red_Wine_Hamper-para-venezuela.htm',
  },
};

const MAX_NOMBRE_LOTE = 100;
const MAX_PEDIDOS_POR_HORA = 200;
const ERROR_ENVIO = 'No hemos podido registrar tu elección. Inténtalo de nuevo en unos minutos.';

// Abrir la URL /exec en el navegador sirve para comprobar que la implementación responde.
function doGet() {
  return responder({ ok: true, servicio: 'lote-navidad' });
}

function doPost(e) {
  let datos;
  try {
    datos = JSON.parse(e && e.postData ? e.postData.contents : '');
  } catch (error) {
    return responder({ ok: false, error: 'Petición no válida.' });
  }
  try {
    return responder(procesarPedido(datos));
  } catch (error) {
    console.error('Error inesperado: ' + error.message);
    return responder({ ok: false, error: ERROR_ENVIO });
  }
}

function procesarPedido(datos) {
  const validacion = validarPedido(datos);
  if (validacion.errores) {
    return { ok: false, error: 'Revisa los datos del formulario.', errores: validacion.errores };
  }

  const destino = PropertiesService.getScriptProperties().getProperty('EMAIL_DESTINO') || Session.getEffectiveUser().getEmail();
  if (!destino) {
    console.error('No se sabe a qué dirección enviar: define la propiedad del script EMAIL_DESTINO.');
    return { ok: false, error: ERROR_ENVIO };
  }
  if (MailApp.getRemainingDailyQuota() < 1) {
    console.error('Se ha agotado la cuota diaria de correo de Apps Script.');
    return { ok: false, error: ERROR_ENVIO };
  }

  if (!reservarCupo()) {
    return { ok: false, error: 'Hay demasiados envíos en este momento. Inténtalo de nuevo en un rato.' };
  }

  // Si el envío falla, MailApp lanza una excepción y doPost responde con ERROR_ENVIO.
  const correo = crearCorreo(validacion.pedido);
  correo.to = destino;
  MailApp.sendEmail(correo);
  return { ok: true };
}

function validarPedido(datos) {
  const entrada = datos && typeof datos === 'object' && !Array.isArray(datos) ? datos : {};
  const errores = {};
  const pedido = {};

  Object.keys(CAMPOS).forEach(function (campo) {
    const regla = CAMPOS[campo];
    const valor = limpiarTexto(entrada[campo], regla.multilinea);
    pedido[campo] = valor;
    if (valor.length < regla.min) errores[campo] = regla.mensaje;
    else if (valor.length > regla.max) errores[campo] = 'Máximo ' + regla.max + ' caracteres.';
  });

  const pais =
    typeof entrada.pais === 'string' && Object.prototype.hasOwnProperty.call(PAISES, entrada.pais) ? entrada.pais : '';
  if (!pais) errores.pais = 'País no válido.';

  // Solo se aceptan lotes del catálogo de ese país: los que tienen ficha de compra.
  const loteNombre = limpiarTexto(entrada.loteNombre, false);
  const enlace = pais ? buscarEnlaceCompra(pais, entrada.lote) : '';
  if (!enlace || loteNombre.length < 2 || loteNombre.length > MAX_NOMBRE_LOTE) errores.lote = 'Lote no válido.';

  if (Object.keys(errores).length > 0) return { errores: errores };

  pedido.pais = pais;
  pedido.paisNombre = PAISES[pais];
  pedido.lote = entrada.lote;
  pedido.loteNombre = loteNombre;
  pedido.enlaceCompra = enlace;
  return { pedido: pedido };
}

function buscarEnlaceCompra(pais, lote) {
  const lotes = Object.prototype.hasOwnProperty.call(ENLACES_COMPRA, pais) ? ENLACES_COMPRA[pais] : {};
  return typeof lote === 'string' && Object.prototype.hasOwnProperty.call(lotes, lote) ? lotes[lote] : '';
}

// Igual que limpiarTexto en public/validacion.js.
function limpiarTexto(valor, multilinea) {
  if (typeof valor !== 'string') return '';
  let texto = valor
    .normalize('NFC')
    .replace(/\r\n?/g, '\n')
    .replace(/[\u0000-\u0009\u000B-\u001F\u007F​-‏‪-‮⁦-⁩]/g, ' ');
  if (!multilinea) texto = texto.replace(/\n/g, ' ');
  return texto
    .split('\n')
    .map(function (linea) {
      return linea.replace(/ {2,}/g, ' ').trim();
    })
    .filter(Boolean)
    .join('\n');
}

// Evita que el texto del empleado se interprete como HTML en el email.
function escaparHtml(texto) {
  return String(texto)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

// El enlace de compra sale de ENLACES_COMPRA, nunca del formulario.
function crearCorreo(pedido) {
  const h = escaparHtml;
  const lote = pedido.loteNombre + ' (catálogo ' + pedido.paisNombre + ')';
  const filas = [
    ['Nombre', h(pedido.nombre)],
    ['Lote elegido', h(lote)],
    ['Comprar aquí', '<a href="' + h(pedido.enlaceCompra) + '">' + h(pedido.enlaceCompra) + '</a>'],
    ['Dirección de envío', h(pedido.direccion).replace(/\n/g, '<br>') + '<br>' + h(pedido.ciudad + ', ' + pedido.paisEnvio)],
  ];
  const celda = 'padding:8px 12px;border-bottom:1px solid #e5e7eb;vertical-align:top;';
  return {
    subject: '🎁 Lote de Navidad: ' + pedido.nombre + ' · ' + lote,
    name: 'Lote de Navidad',
    body: [
      'Nuevo lote de Navidad',
      '',
      'Nombre: ' + pedido.nombre,
      'Lote elegido: ' + lote,
      'Comprar aquí: ' + pedido.enlaceCompra,
      '',
      'Dirección de envío:',
      pedido.direccion,
      pedido.ciudad + ', ' + pedido.paisEnvio,
    ].join('\n'),
    htmlBody:
      '<div style="font-family:Arial,sans-serif;font-size:14px;color:#0B1120">' +
      '<h2 style="margin:0 0 12px;font-size:18px">🎁 Nuevo lote de Navidad</h2>' +
      '<table style="border-collapse:collapse">' +
      filas
        .map(function (fila) {
          return '<tr><th align="left" style="' + celda + 'color:#5e8f4a;white-space:nowrap">' + fila[0] + '</th>' +
            '<td style="' + celda + '">' + fila[1] + '</td></tr>';
        })
        .join('') +
      '</table></div>',
  };
}

// Freno ante envíos masivos: como mucho MAX_PEDIDOS_POR_HORA emails por hora.
function reservarCupo() {
  const candado = LockService.getScriptLock();
  candado.waitLock(5000);
  try {
    const cache = CacheService.getScriptCache();
    const clave = 'pedidos-' + Math.floor(Date.now() / 3600000);
    const usados = Number(cache.get(clave) || 0);
    if (usados >= MAX_PEDIDOS_POR_HORA) return false;
    cache.put(clave, String(usados + 1), 3700);
    return true;
  } finally {
    candado.releaseLock();
  }
}

function responder(cuerpo) {
  return ContentService.createTextOutput(JSON.stringify(cuerpo)).setMimeType(ContentService.MimeType.JSON);
}
