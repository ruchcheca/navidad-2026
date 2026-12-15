# Lote de Navidad

Web temporal para que cada persona del equipo elija su lote de Navidad y se lo enviemos a casa.

Proyecto personal: no va a ningún repositorio de Belender ni pasa por PR. Se publica con GitHub Pages desde un repositorio personal **público**, así que aquí no hay claves, datos personales ni precios.

## Cómo funciona

```
Navegador (GitHub Pages) ──POST──▶ Apps Script (Code.gs) ──MailApp──▶ tu correo
```

1. Animación «Felices fiestas y feliz año nuevo 2027» (se puede saltar).
2. Mensaje del equipo y elección de país: Argentina, España, Uruguay o Venezuela.
3. Tienda: cada lote con su foto, nombre y «Qué contiene». Se elige uno y se pulsa «Continuar».
4. Formulario: nombre y apellidos, dirección completa, ciudad y país (se rellena con el país elegido).
5. Apps Script valida los datos y te envía un email con el pedido y el enlace de compra del lote. El empleado ve la pantalla de agradecimiento.

El email sale de tu cuenta de Google con el permiso que das al implementar el script: no hace falta ninguna clave ni webhook.

## Probar en local

Requiere Node 22 o superior. No tiene dependencias ni necesita ningún secreto.

```powershell
npm run dev
```

Abre http://127.0.0.1:5190. El servidor local ejecuta `apps-script/Code.gs` con el correo simulado: el email se escribe en la consola y **no se envía**.

```powershell
npm test
```

Los tests ejecutan `Code.gs` y comprueban que sus límites y países coinciden con los de la web.

## Qué editar

| Qué | Dónde |
|---|---|
| Lotes de cada país | `public/catalogo.js` |
| Fotos de los lotes, de las fichas de cada tienda (se muestran enteras sobre blanco, hueco 4:3) | `public/img/` |
| Textos de las pantallas | `public/index.html` |
| Animación de la intro | `public/efectos.js` y `public/styles.css` |
| URL del Apps Script | `public/config.js` |

Si cambias un lote, cambia también su enlace de compra en `ENLACES_COMPRA` de `apps-script/Code.gs`: el script solo acepta lotes que tengan enlace, y ese enlace es el que llega en el email. También hay que tocar `Code.gs` si cambian los países o los límites del formulario. Los tests avisan de cualquier desajuste.

Los precios de cada lote están en `COMPRAS.local.md`, que no se sube al repositorio.

## Puesta en marcha

### 1. Apps Script

1. En https://script.google.com, con la cuenta de Belender: *Nuevo proyecto* → llámalo «Lote de Navidad».
2. Sustituye el contenido de `Código.gs` por el de `apps-script/Code.gs`.
3. *Implementar* → *Nueva implementación* → tipo *Aplicación web*:
   - Ejecutar como: **Yo** (*Me*). Los emails salen de tu cuenta y te llegan a ti.
   - Quién tiene acceso: **Cualquier usuario** (*Anyone*). Sin esto, la web no puede enviar el formulario. Si la opción no aparece, la ha bloqueado el administrador de Google Workspace.
4. Autoriza los permisos que pide (enviar correo en tu nombre y ver tu dirección) y copia la URL que termina en `/exec`.
5. Abre esa URL en el navegador: debe responder `{"ok":true,"servicio":"lote-navidad"}`.
6. Pega la URL en `APPS_SCRIPT_URL` dentro de `public/config.js`.

Opcional: para que los pedidos lleguen a otra dirección, *Configuración del proyecto* (rueda dentada) → propiedades del script → añade `EMAIL_DESTINO`. Google limita el envío diario de Apps Script (en cuentas de Google Workspace, 1.500 destinatarios al día), de sobra para esto.

Si más adelante cambias `Code.gs`: *Implementar* → *Gestionar implementaciones* → editar → *Nueva versión*. Así la URL `/exec` no cambia.

### 2. GitHub Pages

1. Repositorio público en tu cuenta personal (con el plan gratuito, Pages solo publica desde repositorios públicos). El `.gitignore` deja fuera `.env`, `.claude/` y `*.local.md`.
2. Los commits usan el email anónimo de GitHub (`…@users.noreply.github.com`), configurado solo en este repositorio.
3. La web se sirve desde la rama `gh-pages`, que contiene solo la carpeta `public/`. *Settings* → *Pages* → *Source*: **Deploy from a branch** → `gh-pages` → `/ (root)`.
4. Para publicar un cambio: haz commit en `main` y ejecuta `npm run publicar`. Pasa los tests y, si van bien, sube `public/` a `gh-pages`. GitHub tarda un par de minutos en actualizar la web.

`public/.nojekyll` evita que GitHub procese la web con Jekyll.

### 3. Prueba final

Entra en la URL de GitHub Pages y envía un pedido con datos ficticios. Debe llegarte el email, con las tildes, la ñ y el enlace de compra bien.

## Datos personales

- Las direcciones viajan del navegador a Apps Script y de ahí a tu correo. Apps Script no las guarda: solo quedan en los emails (y en *Enviados* de la misma cuenta).
- En pruebas, usa siempre datos ficticios.
- Cuando se hayan enviado los lotes: archiva la implementación de Apps Script (*Gestionar implementaciones*) y borra los emails cuando ya no los necesites.
