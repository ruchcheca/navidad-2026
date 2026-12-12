// Nieve y fuegos artificiales dibujados en un <canvas> a pantalla completa.
const COLORES = ['#ffd98a', '#ff7a6b', '#9cc77d', '#ffffff', '#ffb3c7', '#8fd0ff'];
const GRAVEDAD_COHETE = 520;
const GRAVEDAD_CHISPA = 90;

const elegir = (lista) => lista[Math.floor(Math.random() * lista.length)];

function rgba(hex, alfa) {
  const n = Number.parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${alfa})`;
}

export function crearEfectos(canvas, { reduceMotion = false } = {}) {
  const ctx = canvas.getContext('2d');
  const copos = [];
  const cohetes = [];
  const chispas = [];
  const destellos = [];
  let ancho = 0;
  let alto = 0;
  let conNieve = false;
  let conFuegos = false;
  let siguienteCohete = 0;
  let animando = false;
  let ultimoTiempo = 0;

  function redimensionar() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    ancho = window.innerWidth;
    alto = window.innerHeight;
    canvas.width = Math.round(ancho * dpr);
    canvas.height = Math.round(alto * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ajustarCopos();
  }

  function ajustarCopos() {
    const objetivo = conNieve ? Math.round(Math.min(170, (ancho * alto) / 8500)) : 0;
    while (copos.length < objetivo) copos.push(nuevoCopo(true));
    copos.length = Math.min(copos.length, objetivo);
  }

  function nuevoCopo(enCualquierAltura) {
    const r = 0.8 + Math.random() * 2.4;
    return {
      x: Math.random() * ancho,
      y: enCualquierAltura ? Math.random() * alto : -6,
      r,
      vy: 14 + r * 12 + Math.random() * 12,
      fase: Math.random() * Math.PI * 2,
      oscila: 0.4 + Math.random() * 0.8,
      alfa: 0.35 + Math.random() * 0.5,
    };
  }

  function lanzarCohete() {
    const cima = alto * (0.1 + Math.random() * 0.32);
    cohetes.push({
      x: ancho * (0.12 + Math.random() * 0.76),
      y: alto + 4,
      vx: (Math.random() - 0.5) * 40,
      vy: -Math.sqrt(2 * GRAVEDAD_COHETE * (alto - cima)),
      color: elegir(COLORES),
    });
  }

  function explotar(cohete) {
    const escala = Math.min(1.3, Math.max(0.6, Math.min(ancho, alto) / 700));
    const fuerza = (110 + Math.random() * 120) * escala;
    const segundoColor = Math.random() < 0.4 ? elegir(COLORES) : cohete.color;
    const n = 60 + Math.floor(Math.random() * 40);
    for (let i = 0; i < n; i++) {
      const angulo = (i / n) * Math.PI * 2 + Math.random() * 0.2;
      const velocidad = fuerza * (0.55 + Math.random() * 0.45);
      chispas.push({
        x: cohete.x,
        y: cohete.y,
        vx: Math.cos(angulo) * velocidad,
        vy: Math.sin(angulo) * velocidad,
        vida: 1,
        duracion: 1.1 + Math.random() * 0.8,
        color: i % 3 === 0 ? segundoColor : cohete.color,
        parpadeo: Math.random() < 0.3,
      });
    }
    destellos.push({ x: cohete.x, y: cohete.y, vida: 1, radio: fuerza * 0.9, color: cohete.color });
  }

  function fotograma(t) {
    const dt = Math.min(0.05, Math.max(0, (t - ultimoTiempo) / 1000));
    ultimoTiempo = t;
    ctx.clearRect(0, 0, ancho, alto);

    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = '#ffffff';
    for (const copo of copos) {
      copo.y += copo.vy * dt;
      copo.fase += copo.oscila * dt;
      copo.x += Math.sin(copo.fase) * 12 * dt;
      if (copo.y > alto + 6) Object.assign(copo, nuevoCopo(false));
      ctx.globalAlpha = copo.alfa;
      ctx.beginPath();
      ctx.arc(copo.x, copo.y, copo.r, 0, Math.PI * 2);
      ctx.fill();
    }

    if (conFuegos && t >= siguienteCohete) {
      lanzarCohete();
      siguienteCohete = t + 350 + Math.random() * 650;
    }

    ctx.globalCompositeOperation = 'lighter';
    ctx.lineCap = 'round';
    ctx.lineWidth = 2;

    for (let i = cohetes.length - 1; i >= 0; i--) {
      const c = cohetes[i];
      c.vy += GRAVEDAD_COHETE * dt;
      c.x += c.vx * dt;
      c.y += c.vy * dt;
      ctx.globalAlpha = 1;
      ctx.strokeStyle = c.color;
      ctx.beginPath();
      ctx.moveTo(c.x, c.y);
      ctx.lineTo(c.x - c.vx * 0.04, c.y - c.vy * 0.04);
      ctx.stroke();
      if (c.vy >= -30) {
        explotar(c);
        cohetes.splice(i, 1);
      }
    }

    for (let i = destellos.length - 1; i >= 0; i--) {
      const d = destellos[i];
      d.vida -= dt * 3;
      if (d.vida <= 0) {
        destellos.splice(i, 1);
        continue;
      }
      const degradado = ctx.createRadialGradient(d.x, d.y, 0, d.x, d.y, d.radio);
      degradado.addColorStop(0, rgba(d.color, 0.35 * d.vida));
      degradado.addColorStop(1, rgba(d.color, 0));
      ctx.globalAlpha = 1;
      ctx.fillStyle = degradado;
      ctx.fillRect(d.x - d.radio, d.y - d.radio, d.radio * 2, d.radio * 2);
    }

    const friccion = Math.pow(0.28, dt);
    for (let i = chispas.length - 1; i >= 0; i--) {
      const s = chispas[i];
      s.vida -= dt / s.duracion;
      if (s.vida <= 0) {
        chispas.splice(i, 1);
        continue;
      }
      s.vx *= friccion;
      s.vy = s.vy * friccion + GRAVEDAD_CHISPA * dt;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      ctx.globalAlpha = s.vida * (s.parpadeo && Math.random() < 0.3 ? 0.3 : 1);
      ctx.strokeStyle = s.color;
      ctx.beginPath();
      ctx.moveTo(s.x, s.y);
      ctx.lineTo(s.x - s.vx * 0.05, s.y - s.vy * 0.05);
      ctx.stroke();
    }

    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';

    if (conFuegos || copos.length || cohetes.length || chispas.length || destellos.length) {
      requestAnimationFrame(fotograma);
    } else {
      animando = false;
      ctx.clearRect(0, 0, ancho, alto);
    }
  }

  function arrancar() {
    if (animando) return;
    animando = true;
    ultimoTiempo = performance.now();
    requestAnimationFrame(fotograma);
  }

  window.addEventListener('resize', redimensionar);
  redimensionar();

  return {
    nieve(activa) {
      if (reduceMotion) return;
      conNieve = activa;
      ajustarCopos();
      arrancar();
    },
    fuegos(activos) {
      if (reduceMotion) return;
      conFuegos = activos;
      if (activos) {
        siguienteCohete = 0;
        arrancar();
      }
    },
  };
}
