// Servidor SOLO para probar en local: sirve public/ y responde a POST /api/pedido
// ejecutando apps-script/Code.gs con el correo simulado. Nunca envía ningún email.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { cargarAppsScript } from './lib/pedido.mjs';

const RAIZ = fileURLToPath(new URL('.', import.meta.url));
const PUBLICO = resolve(RAIZ, 'public');

try {
  process.loadEnvFile(join(RAIZ, '.env'));
} catch {
  // Sin fichero .env: se usan los valores por defecto.
}

const PUERTO = Number(process.env.PORT) || 5190;
const HOST = process.env.HOST || '127.0.0.1';
const MAX_CUERPO = 16 * 1024;

const TIPOS = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
};

const CABECERAS = {
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'no-referrer',
  'Content-Security-Policy':
    "default-src 'self'; img-src 'self' data:; media-src 'self'; style-src 'self'; script-src 'self'; " +
    "connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'",
};

const servidor = createServer(async (req, res) => {
  try {
    const { pathname } = new URL(req.url ?? '/', 'http://localhost');
    if (pathname === '/api/pedido') return await atenderPedido(req, res);
    if (req.method !== 'GET' && req.method !== 'HEAD') return responderTexto(res, 405, 'Método no permitido');
    return await servirFichero(pathname, req, res);
  } catch (error) {
    console.error(`Error inesperado: ${error.message}`);
    if (!res.headersSent) responderJson(res, 500, { ok: false, error: 'Error inesperado.' });
  }
});

servidor.listen(PUERTO, HOST, () => {
  console.log(`Lote de Navidad (local) en http://${HOST}:${PUERTO}`);
  console.log('Los pedidos pasan por apps-script/Code.gs con el correo simulado: no se envía ningún email.');
});

// Como Apps Script, siempre responde 200 y el resultado va en el JSON ({ ok, error, errores }).
async function atenderPedido(req, res) {
  if (req.method !== 'POST') return responderJson(res, 405, { ok: false, error: 'Método no permitido.' });
  let cuerpo;
  try {
    cuerpo = await leerCuerpo(req, MAX_CUERPO);
  } catch {
    return responderJson(res, 413, { ok: false, error: 'Petición no válida.' });
  }
  const appsScript = cargarAppsScript({ propietario: 'tu-cuenta@ejemplo.test', enviarCorreo: mostrarEnConsola });
  return responderJson(res, 200, appsScript.enviar(cuerpo));
}

function mostrarEnConsola(correo) {
  console.log(`[local] Email que se enviaría (no se envía):\nPara: ${correo.to}\nAsunto: ${correo.subject}\n\n${correo.body}\n`);
}

async function servirFichero(ruta, req, res) {
  let relativa;
  try {
    relativa = decodeURIComponent(ruta);
  } catch {
    return responderTexto(res, 400, 'Ruta no válida');
  }
  if (relativa.endsWith('/')) relativa += 'index.html';
  const fichero = resolve(PUBLICO, `.${relativa}`);
  if (!fichero.startsWith(PUBLICO + sep)) return responderTexto(res, 404, 'No encontrado');

  let contenido;
  try {
    contenido = await readFile(fichero);
  } catch {
    return responderTexto(res, 404, 'No encontrado');
  }
  res.writeHead(200, {
    ...CABECERAS,
    'Content-Type': TIPOS[extname(fichero).toLowerCase()] ?? 'application/octet-stream',
    'Cache-Control': 'no-cache',
  });
  res.end(req.method === 'HEAD' ? undefined : contenido);
}

function leerCuerpo(req, limite) {
  return new Promise((resolver, rechazar) => {
    const trozos = [];
    let total = 0;
    let excedido = false;
    req.on('data', (trozo) => {
      if (excedido) return;
      total += trozo.length;
      if (total > limite) {
        excedido = true;
        rechazar(new Error('Cuerpo demasiado grande'));
        return;
      }
      trozos.push(trozo);
    });
    req.on('end', () => {
      if (!excedido) resolver(Buffer.concat(trozos).toString('utf8'));
    });
    req.on('error', rechazar);
  });
}

function responderJson(res, status, cuerpo) {
  res.writeHead(status, { ...CABECERAS, 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(cuerpo));
}

function responderTexto(res, status, texto) {
  res.writeHead(status, { ...CABECERAS, 'Content-Type': 'text/plain; charset=utf-8' });
  res.end(texto);
}
