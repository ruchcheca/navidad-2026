import { PAISES, buscarLote } from './catalogo.js';
import { CAMPOS, validarDatosEnvio } from './validacion.js';
import { crearEfectos } from './efectos.js';
import { ENDPOINT } from './config.js';

const DURACION_INTRO_MS = 6500;
const PASOS = ['mensaje', 'tienda', 'formulario', 'gracias'];

const $ = (selector, raiz = document) => raiz.querySelector(selector);
const crear = (etiqueta, clase, texto) => {
  const elemento = document.createElement(etiqueta);
  if (clase) elemento.className = clase;
  if (texto !== undefined) elemento.textContent = texto;
  return elemento;
};

const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const efectos = crearEfectos($('#fx'), { reduceMotion });
const estado = { pais: null, loteId: null, enviando: false, enviado: false };

const intro = $('#intro');
const app = $('#app');
const formulario = $('#formulario');
let paisEditadoAMano = false;

/* ---------- Intro ---------- */

partirEnLetras($('[data-letras]'));
efectos.nieve(true);
efectos.fuegos(true);
const temporizadorIntro = setTimeout(terminarIntro, reduceMotion ? 3000 : DURACION_INTRO_MS);
$('#saltar-intro').addEventListener('click', terminarIntro);

function partirEnLetras(elemento) {
  const palabras = elemento.textContent.trim().split(/\s+/);
  elemento.setAttribute('aria-label', palabras.join(' '));
  elemento.textContent = '';
  let indice = 0;
  palabras.forEach((palabra, posicion) => {
    if (posicion > 0) elemento.append(' ');
    const bloque = crear('span', 'palabra');
    bloque.setAttribute('aria-hidden', 'true');
    for (const caracter of palabra) {
      const letra = crear('span', 'letra', caracter);
      letra.style.setProperty('--i', indice++);
      bloque.append(letra);
    }
    elemento.append(bloque);
  });
}

function terminarIntro() {
  if (intro.classList.contains('intro--saliendo')) return;
  clearTimeout(temporizadorIntro);
  efectos.fuegos(false);
  intro.classList.add('intro--saliendo');
  setTimeout(() => intro.remove(), 1000);
  app.hidden = false;
  mostrarPaso('mensaje', { reemplazar: true });
}

/* ---------- Navegación entre pasos ---------- */

function pasoPermitido(paso) {
  if (estado.enviado) return 'gracias';
  if (!PASOS.includes(paso) || paso === 'gracias') return estado.loteId ? 'formulario' : estado.pais ? 'tienda' : 'mensaje';
  if (paso === 'formulario' && !estado.loteId) return estado.pais ? 'tienda' : 'mensaje';
  if (paso === 'tienda' && !estado.pais) return 'mensaje';
  return paso;
}

function mostrarPaso(pasoPedido, { reemplazar = false, desdeHistorial = false } = {}) {
  const paso = pasoPermitido(pasoPedido);
  if (paso === 'tienda') pintarTienda();
  if (paso === 'formulario') pintarResumen();
  for (const seccion of document.querySelectorAll('[data-paso]')) {
    seccion.hidden = seccion.dataset.paso !== paso;
  }
  if (!desdeHistorial || paso !== pasoPedido) {
    history[reemplazar || desdeHistorial ? 'replaceState' : 'pushState']({ paso }, '');
  }
  window.scrollTo(0, 0);
  $(`[data-paso="${paso}"] [data-foco]`)?.focus({ preventScroll: true });
}

window.addEventListener('popstate', (evento) => {
  if (app.hidden) return;
  mostrarPaso(evento.state?.paso ?? 'mensaje', { desdeHistorial: true });
});

for (const boton of document.querySelectorAll('[data-volver]')) {
  boton.addEventListener('click', () => mostrarPaso(boton.dataset.volver));
}

/* ---------- País ---------- */

for (const boton of document.querySelectorAll('[data-pais]')) {
  boton.addEventListener('click', () => {
    const pais = boton.dataset.pais;
    if (estado.pais !== pais) {
      estado.pais = pais;
      estado.loteId = null;
      paisEditadoAMano = false;
    }
    mostrarPaso('tienda');
  });
}

/* ---------- Tienda ---------- */

function pintarTienda() {
  const pais = PAISES[estado.pais];
  $('#tienda-pais').textContent = `Lotes para ${pais.nombre}`;
  $('#productos').replaceChildren(...pais.lotes.map(crearTarjeta));
  actualizarCarrito({ animar: false });
}

function crearTarjeta(lote) {
  const idRadio = `lote-${lote.id}`;
  const tarjeta = crear('div', 'producto');
  tarjeta.dataset.lote = lote.id;

  const radio = crear('input', 'producto__radio');
  Object.assign(radio, { type: 'radio', name: 'lote', id: idRadio, value: lote.id, checked: estado.loteId === lote.id });
  radio.setAttribute('aria-describedby', `${idRadio}-contenido`);
  radio.addEventListener('change', () => seleccionarLote(lote.id));

  const imagen = crear('img', 'producto__img');
  Object.assign(imagen, { src: lote.imagen, alt: '', width: 400, height: 300, loading: 'lazy', decoding: 'async' });

  const cuerpo = crear('div', 'producto__cuerpo');
  const nombre = crear('h3', 'producto__nombre');
  const etiqueta = crear('label', '', lote.nombre);
  etiqueta.htmlFor = idRadio;
  nombre.append(etiqueta);
  cuerpo.append(nombre);
  if (lote.descripcion) cuerpo.append(crear('p', 'producto__desc', lote.descripcion));

  const contenido = crear('div', 'producto__contenido');
  contenido.id = `${idRadio}-contenido`;
  const lista = crear('ul', 'producto__lista');
  lista.append(...lote.contenido.map((articulo) => crear('li', '', articulo)));
  contenido.append(crear('h4', 'producto__subtitulo', `Qué contiene «${lote.nombre}»`), lista);

  const botonVisual = crear('span', 'producto__boton', 'Seleccionar');
  botonVisual.setAttribute('aria-hidden', 'true');
  cuerpo.append(contenido, botonVisual);

  const check = crear('span', 'producto__check', '✓');
  check.setAttribute('aria-hidden', 'true');

  tarjeta.append(radio, imagen, cuerpo, check);
  tarjeta.addEventListener('click', (evento) => {
    if (evento.target.closest('label, input')) return;
    radio.checked = true;
    seleccionarLote(lote.id);
  });
  return tarjeta;
}

function seleccionarLote(loteId) {
  if (estado.loteId === loteId) return;
  estado.loteId = loteId;
  actualizarCarrito({ animar: true });
}

function actualizarCarrito({ animar }) {
  const lote = buscarLote(estado.pais, estado.loteId);
  for (const tarjeta of document.querySelectorAll('.producto')) {
    const elegido = tarjeta.dataset.lote === estado.loteId;
    tarjeta.classList.toggle('producto--elegido', elegido);
    $('.producto__boton', tarjeta).textContent = elegido ? 'Seleccionado' : 'Seleccionar';
  }
  $('#carrito-nombre').textContent = lote ? lote.nombre : 'Ningún lote seleccionado';
  $('#carrito-contador').textContent = lote ? '1' : '0';
  $('#continuar').disabled = !lote;
  if (animar && lote) {
    const icono = $('.carrito__icono');
    icono.classList.remove('carrito__icono--pulso');
    void icono.offsetWidth;
    icono.classList.add('carrito__icono--pulso');
  }
}

$('#continuar').addEventListener('click', () => mostrarPaso('formulario'));

/* ---------- Formulario ---------- */

function pintarResumen() {
  const lote = buscarLote(estado.pais, estado.loteId);
  Object.assign($('#resumen-img'), { src: lote.imagen, alt: lote.nombre });
  if (!paisEditadoAMano) formulario.elements.paisEnvio.value = PAISES[estado.pais].nombre;
}

formulario.elements.paisEnvio.addEventListener('input', () => {
  paisEditadoAMano = true;
});

formulario.addEventListener('input', (evento) => {
  const campo = evento.target.name;
  if (campo in CAMPOS && evento.target.getAttribute('aria-invalid') === 'true') {
    evento.target.setAttribute('aria-invalid', 'false');
    $(`#${campo}-error`).textContent = '';
  }
});

formulario.addEventListener('submit', async (evento) => {
  evento.preventDefault();
  if (estado.enviando) return;
  const { limpios, errores } = validarDatosEnvio(Object.fromEntries(new FormData(formulario)));
  pintarErrores(errores);
  if (Object.keys(errores).length > 0) {
    $('[aria-invalid="true"]', formulario)?.focus();
    return;
  }
  const lote = buscarLote(estado.pais, estado.loteId);
  await enviar({ pais: estado.pais, lote: lote.id, loteNombre: lote.nombre, ...limpios });
});

function pintarErrores(errores) {
  for (const campo of Object.keys(CAMPOS)) {
    const mensaje = errores[campo] ?? '';
    formulario.elements[campo].setAttribute('aria-invalid', mensaje ? 'true' : 'false');
    $(`#${campo}-error`).textContent = mensaje;
  }
}

function mostrarErrorGeneral(mensaje) {
  const caja = $('#form-error');
  caja.textContent = mensaje;
  caja.hidden = !mensaje;
}

async function enviar(pedido) {
  if (!ENDPOINT) {
    mostrarErrorGeneral('La web todavía no está lista para recibir pedidos. Inténtalo más tarde.');
    return;
  }
  const boton = $('#enviar');
  estado.enviando = true;
  boton.disabled = true;
  boton.textContent = 'Enviando…';
  mostrarErrorGeneral('');
  try {
    // text/plain evita la petición previa CORS, que Apps Script no admite. Apps Script responde
    // siempre 200: el resultado real va en cuerpo.ok.
    const respuesta = await fetch(ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(pedido),
    });
    const cuerpo = await respuesta.json().catch(() => ({}));
    if (!cuerpo.ok) {
      if (cuerpo.errores) pintarErrores(cuerpo.errores);
      throw new Error(cuerpo.error || 'No hemos podido registrar tu elección. Inténtalo de nuevo en unos minutos.');
    }
    estado.enviado = true;
    pintarGracias(pedido);
    mostrarPaso('gracias', { reemplazar: true });
    efectos.fuegos(true);
    setTimeout(() => efectos.fuegos(false), 4500);
  } catch (error) {
    mostrarErrorGeneral(
      error instanceof TypeError ? 'No hay conexión con el servidor. Inténtalo de nuevo en unos minutos.' : error.message,
    );
  } finally {
    estado.enviando = false;
    boton.disabled = false;
    boton.textContent = 'Enviar mi elección';
  }
}

function pintarGracias(pedido) {
  const lote = buscarLote(pedido.pais, pedido.lote);
  const nombrePila = pedido.nombre.split(' ')[0];
  $('#gracias-titulo').textContent = `¡Gracias, ${nombrePila}!`;
  const texto = $('#gracias-texto');
  texto.replaceChildren(
    'Hemos recibido tu elección: ',
    crear('strong', '', lote.nombre),
    `. Te lo enviaremos a ${pedido.ciudad} muy pronto.`,
  );
}
