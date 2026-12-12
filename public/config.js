// URL de la aplicación web de Apps Script (la que termina en /exec). Se rellena tras implementarla.
// No es un secreto: es la dirección pública del formulario y solo acepta pedidos con su formato.
const APPS_SCRIPT_URL = 'https://script.google.com/macros/s/AKfycbz0nW6TQE0RWNW9VYmthuoPCeL8JAKTT8Jep8kpM1FaDNxNJ7Yv14uD-mHG47e1Zzawwg/exec';

const EN_LOCAL = ['127.0.0.1', 'localhost', '[::1]'].includes(window.location.hostname);

// En local se usa el servidor de pruebas (npm run dev), que ejecuta apps-script/Code.gs sin enviar ningún email.
export const ENDPOINT = EN_LOCAL ? 'api/pedido' : APPS_SCRIPT_URL;
