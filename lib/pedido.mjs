// Ejecuta apps-script/Code.gs en Node con los servicios de Google simulados.
// Lo usan el servidor local (npm run dev) y los tests, para probar exactamente el código que se despliega.
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const RUTA_CODIGO = new URL('../apps-script/Code.gs', import.meta.url);

/**
 * @param {object} opciones
 * @param {(correo: object) => void} [opciones.enviarCorreo] Recibe lo que Code.gs pasa a MailApp.sendEmail.
 * @param {number} [opciones.cuota] Lo que devuelve MailApp.getRemainingDailyQuota().
 * @param {string} [opciones.propietario] Correo de la cuenta que ejecuta el script (Session.getEffectiveUser).
 * @param {Record<string, string>} [opciones.propiedades] Propiedades del script (p. ej. EMAIL_DESTINO).
 */
export function cargarAppsScript({
  enviarCorreo = () => {},
  cuota = 100,
  propietario = 'propietario@ejemplo.test',
  propiedades = {},
  registro = console,
} = {}) {
  const cache = new Map();
  const contexto = vm.createContext({
    console: registro,
    PropertiesService: {
      getScriptProperties: () => ({
        getProperty: (clave) => (Object.hasOwn(propiedades, clave) ? propiedades[clave] : null),
      }),
    },
    Session: { getEffectiveUser: () => ({ getEmail: () => propietario }) },
    MailApp: {
      getRemainingDailyQuota: () => cuota,
      sendEmail: (correo) => enviarCorreo(JSON.parse(JSON.stringify(correo))),
    },
    ContentService: {
      MimeType: { JSON: 'JSON' },
      createTextOutput: (texto) => ({
        texto,
        setMimeType() {
          return this;
        },
      }),
    },
    CacheService: {
      getScriptCache: () => ({
        get: (clave) => (cache.has(clave) ? cache.get(clave) : null),
        put: (clave, valor) => {
          cache.set(clave, valor);
        },
      }),
    },
    LockService: { getScriptLock: () => ({ waitLock() {}, releaseLock() {} }) },
  });
  vm.runInContext(readFileSync(RUTA_CODIGO, 'utf8'), contexto, { filename: 'apps-script/Code.gs' });

  return {
    // Simula una petición POST como la que hace el navegador y devuelve el JSON de respuesta.
    enviar(cuerpo) {
      return JSON.parse(contexto.doPost({ postData: { contents: cuerpo, type: 'text/plain' } }).texto);
    },
    // Lee una constante o llama a una función de Code.gs (convertida a datos de este contexto).
    evaluar(expresion) {
      return JSON.parse(JSON.stringify(vm.runInContext(expresion, contexto)));
    },
  };
}
