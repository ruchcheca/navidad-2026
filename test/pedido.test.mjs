import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cargarAppsScript } from '../lib/pedido.mjs';
import { PAISES } from '../public/catalogo.js';
import { CAMPOS, limpiarTexto } from '../public/validacion.js';

// Datos ficticios: nunca usar datos reales de empleados en las pruebas.
const valido = {
  pais: 'espana',
  lote: 'cesta-12',
  loteNombre: 'Cesta de Navidad Nº 12',
  nombre: '  Ana   Prueba Ejemplo ',
  direccion: 'Calle Falsa 123, 2º B\r\n08000',
  ciudad: 'Ciudad Ejemplo',
  paisEnvio: 'España',
};

const PROPIETARIO = 'propietario@ejemplo.test';
const ENLACE_CESTA_12 = 'https://www.carrefour.es/supermercado/cesta-de-navidad-n-12/R-VC4AECOMM-448362/p';
const silencioso = { log() {}, error() {} };

function relé({ cuota = 100, propietario = PROPIETARIO, propiedades = {}, fallo = null } = {}) {
  const enviados = [];
  const enviarCorreo = (correo) => {
    if (fallo) throw new Error(fallo);
    enviados.push(correo);
  };
  return { appsScript: cargarAppsScript({ enviarCorreo, cuota, propietario, propiedades, registro: silencioso }), enviados };
}

test('envía un pedido válido por email con los datos limpios y el enlace de compra', () => {
  const { appsScript, enviados } = relé();
  const respuesta = appsScript.enviar(JSON.stringify(valido));
  assert.deepEqual(respuesta, { ok: true });
  assert.equal(enviados.length, 1);
  const [correo] = enviados;
  assert.equal(correo.to, PROPIETARIO);
  assert.equal(correo.subject, '🎁 Lote de Navidad: Ana Prueba Ejemplo · Cesta de Navidad Nº 12 (catálogo España)');
  assert.ok(correo.body.includes('Comprar aquí: ' + ENLACE_CESTA_12));
  assert.ok(correo.body.includes('Calle Falsa 123, 2º B\n08000\nCiudad Ejemplo, España'));
  assert.ok(correo.htmlBody.includes(`<a href="${ENLACE_CESTA_12}">`));
  assert.ok(correo.htmlBody.includes('Calle Falsa 123, 2º B<br>08000<br>Ciudad Ejemplo, España'));
});

test('EMAIL_DESTINO cambia el destinatario', () => {
  const { appsScript, enviados } = relé({ propiedades: { EMAIL_DESTINO: 'otra@ejemplo.test' } });
  assert.equal(appsScript.enviar(JSON.stringify(valido)).ok, true);
  assert.equal(enviados[0].to, 'otra@ejemplo.test');
});

test('rechaza países y lotes no válidos sin enviar nada', () => {
  const { appsScript, enviados } = relé();
  assert.ok(appsScript.enviar(JSON.stringify({ ...valido, pais: '__proto__' })).errores.pais);
  assert.ok(appsScript.enviar(JSON.stringify({ ...valido, pais: 'francia' })).errores.pais);
  assert.ok(appsScript.enviar(JSON.stringify({ ...valido, lote: '<script>' })).errores.lote);
  assert.ok(appsScript.enviar(JSON.stringify({ ...valido, lote: 'gourmet' })).errores.lote, 'lote que no está en el catálogo');
  assert.ok(appsScript.enviar(JSON.stringify({ ...valido, lote: 'oro-gourmet' })).errores.lote, 'lote de otro país');
  assert.ok(appsScript.enviar(JSON.stringify({ ...valido, lote: 'hasOwnProperty' })).errores.lote);
  assert.ok(appsScript.enviar(JSON.stringify({ ...valido, loteNombre: '' })).errores.lote);
  assert.equal(enviados.length, 0);
});

test('exige todos los campos y respeta los límites', () => {
  const { appsScript } = relé();
  const r = appsScript.enviar(JSON.stringify({ ...valido, nombre: 'A', direccion: '', ciudad: 'x'.repeat(101), paisEnvio: undefined }));
  assert.equal(r.ok, false);
  assert.deepEqual(Object.keys(r.errores).sort(), ['ciudad', 'direccion', 'nombre', 'paisEnvio']);
});

test('escapa el HTML que escriba el empleado', () => {
  const { appsScript, enviados } = relé();
  appsScript.enviar(JSON.stringify({ ...valido, nombre: '<b onclick="x">Ana</b> & Cía', direccion: '<img src=x> 1' }));
  const { htmlBody } = enviados[0];
  assert.ok(!htmlBody.includes('<b onclick') && !htmlBody.includes('<img'));
  assert.ok(htmlBody.includes('&lt;b onclick=&quot;x&quot;&gt;Ana&lt;/b&gt; &amp; Cía'));
});

test('responde error si el cuerpo no es JSON', () => {
  const { appsScript, enviados } = relé();
  assert.equal(appsScript.enviar('esto no es json').ok, false);
  assert.equal(enviados.length, 0);
});

test('sin destinatario o sin cuota de correo responde error y no envía nada', () => {
  for (const opciones of [{ propietario: '' }, { cuota: 0 }]) {
    const { appsScript, enviados } = relé(opciones);
    assert.equal(appsScript.enviar(JSON.stringify(valido)).ok, false, JSON.stringify(opciones));
    assert.equal(enviados.length, 0);
  }
});

test('si el envío del email falla, el empleado ve un error', () => {
  const r = relé({ fallo: 'Service invoked too many times' }).appsScript.enviar(JSON.stringify(valido));
  assert.equal(r.ok, false);
  assert.equal(r.error, 'No hemos podido registrar tu elección. Inténtalo de nuevo en unos minutos.');
});

test('corta tras el máximo de pedidos por hora', () => {
  const { appsScript, enviados } = relé();
  const maximo = appsScript.evaluar('MAX_PEDIDOS_POR_HORA');
  for (let i = 0; i < maximo; i++) assert.equal(appsScript.enviar(JSON.stringify(valido)).ok, true);
  assert.equal(appsScript.enviar(JSON.stringify(valido)).ok, false);
  assert.equal(enviados.length, maximo);
});

test('Code.gs y la web usan los mismos límites, países y limpieza de texto', () => {
  const { appsScript } = relé();
  assert.deepEqual(appsScript.evaluar('CAMPOS'), JSON.parse(JSON.stringify(CAMPOS)));
  const paisesWeb = Object.fromEntries(Object.entries(PAISES).map(([id, pais]) => [id, pais.nombre]));
  assert.deepEqual(appsScript.evaluar('PAISES'), paisesWeb);
  const muestras = ['  a  b ', 'x\r\ny\n\n z ', 'tab\tdentro', 'oculto​aquí', 'é'.normalize('NFD')];
  for (const muestra of muestras) {
    for (const multilinea of [true, false]) {
      assert.equal(appsScript.evaluar(`limpiarTexto(${JSON.stringify(muestra)}, ${multilinea})`), limpiarTexto(muestra, multilinea));
    }
  }
});

test('todos los lotes del catálogo pasan la validación de Code.gs', () => {
  const { appsScript } = relé();
  for (const [pais, { lotes }] of Object.entries(PAISES)) {
    for (const lote of lotes) {
      const r = appsScript.enviar(JSON.stringify({ ...valido, pais, lote: lote.id, loteNombre: lote.nombre }));
      assert.equal(r.ok, true, `${pais}/${lote.id}`);
    }
  }
});

test('cada lote del catálogo tiene su enlace de compra en Code.gs, y ninguno sobra', () => {
  const { appsScript } = relé();
  const enlaces = appsScript.evaluar('ENLACES_COMPRA');
  assert.deepEqual(Object.keys(enlaces).sort(), Object.keys(PAISES).sort());
  for (const [pais, { lotes }] of Object.entries(PAISES)) {
    assert.deepEqual(Object.keys(enlaces[pais]).sort(), lotes.map((lote) => lote.id).sort(), pais);
    for (const url of Object.values(enlaces[pais])) assert.match(url, /^https:\/\/[^\s<>"']+$/);
  }
});
