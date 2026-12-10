import '@fontsource-variable/archivo/wdth.css';
import '@fontsource/permanent-marker';
import '@fontsource/reenie-beanie';
import '@fontsource-variable/jetbrains-mono';
import '@fontsource-variable/eb-garamond';
import './styles.css';
import './demos.css';
import { BLOQUES, ESTADOS, MISION, PACKS, REVISADO, SKILLS, type Estado, type Pack, type Skill } from './data';
import { DEMOS, RM, pausaBucle, posicion, tieneBucle, tieneCinta } from './demos';

const $ = <T extends Element = HTMLElement>(sel: string, root: ParentNode = document) => root.querySelector(sel) as T;

function esc(s: string) {
  return s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
}

const ICONO = {
  fuera: '<svg viewBox="0 0 12 12" width="11" height="11" aria-hidden="true"><path d="M3 9 9 3M4 3h5v5" fill="none" stroke="currentColor" stroke-width="1.5"/></svg>',
  play: '<svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path d="M4 2.5v11l9-5.5z" fill="currentColor"/></svg>',
  pausa: '<svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path d="M4 2.5h3v11H4zM9 2.5h3v11H9z" fill="currentColor"/></svg>',
  estrella: '<svg class="estrella" viewBox="0 0 12 12" width="10" height="10" aria-hidden="true"><path d="m6 .8 1.6 3.4 3.7.4-2.8 2.5.8 3.7L6 8.9l-3.3 1.9.8-3.7L.7 4.6l3.7-.4z" fill="currentColor"/></svg>',
};

/** Estrellas de GitHub con su icono y sin que «111 k» se parta en dos líneas. */
const estrellas = (n: string) => `<span class="estrellas">${ICONO.estrella}<span class="sr">estrellas:</span> ${esc(n.replace(' ', ' '))}</span>`;

// Número de pista de cada skill: su posición en la cinta, de la primera a la última.
const PISTA = new Map(SKILLS.map((s, i) => [s.id, i + 1]));
const num = (id: string) => String(PISTA.get(id) ?? 0).padStart(2, '0');
const nombre = (id: string) => SKILLS.find((s) => s.id === id)?.nombre ?? id;
const skill = (id: string) => SKILLS.find((s) => s.id === id)!;

// Nombres cortos para el lomo, que solo tiene el ancho de una cinta.
// Bloques cuyas pistas comparten una sola demo.
const DEMO_BLOQUE: Record<string, string> = { slides: 'ritmo', motion: 'curvas', video: 'montaje', taller: 'taller', refs: 'referencia' };
const CORTO: Record<string, string> = { taste: 'Arte', scroll: 'Scroll', sistema: 'Sistema', pulir: 'Pulir', revisar: 'Revisar', slides: 'Slides', motion: 'Motion', video: 'Vídeo', taller: 'Taller', refs: 'Refs', agentes: 'Agentes', memoria: 'Memoria' };

function rec(texto: string, etiqueta: string, cls = '') {
  return `<button class="rec ${cls}" type="button" data-copia="${esc(texto)}"><span class="rec-piloto" aria-hidden="true"></span>${esc(etiqueta)}</button>`;
}

function dymo(e: Estado) {
  return `<span class="dymo dymo-${e}" title="${esc(ESTADOS[e].explica)}">${esc(ESTADOS[e].nombre)}</span>`;
}

function ticket(s: Skill) {
  return [s.autor && `<span>${esc(s.autor)}</span>`, s.licencia && `<span>${esc(s.licencia)}</span>`, s.estrellas && estrellas(s.estrellas)].filter(Boolean).join('');
}

// ——— Carátula: las dos caras y la cinta pirata

function cara(p: Pack, lado: string) {
  const pistas = [...p.incluye].sort((a, b) => PISTA.get(a)! - PISTA.get(b)!);
  return `<article class="cara cara-${p.id}" aria-labelledby="cara-${p.id}">
    <header class="cara-cabeza">
      <h2 id="cara-${p.id}"><span class="cara-lado">Cara ${lado}</span> ${esc(p.nombre)}</h2>
      ${rec(p.prompt, `Grabar ${p.nombre.toLowerCase()}`, 'rec-grande')}
    </header>
    <p class="cara-para">${esc(p.para)}</p>
    <details class="cara-lista" open>
      <summary>${pistas.length} pistas en esta cara</summary>
      <ol class="cara-pistas">${pistas.map((id) => `<li><a href="#s-${id}"><b>${num(id)}</b>${esc(nombre(id))}</a></li>`).join('')}</ol>
    </details>
    ${p.nota ? `<p class="cara-nota">${esc(p.nota)}</p>` : ''}
    <details class="cara-prompt"><summary>Ver lo que se graba</summary><pre>${esc(p.prompt)}</pre></details>
  </article>`;
}

function pirata(p: Pack) {
  const cinta = p.cinta ? esc(p.cinta).replace(/~~(.+?)~~/g, '<s>$1</s>') : 'fuera de los packs';
  return `<article class="pirata pirata-${p.id}" aria-labelledby="aparte-${p.id}">
    <p class="pirata-cinta" aria-hidden="true">${cinta}</p>
    <h2 id="aparte-${p.id}">${esc(p.nombre)}</h2>
    <p class="pirata-texto">${esc(p.para)} ${esc(p.nota ?? '')}</p>
    ${rec(p.prompt, p.boton ?? `Grabar ${p.nombre}`, 'rec-pirata')}
    <details class="cara-prompt"><summary>Ver lo que se graba</summary><pre>${esc(p.prompt)}</pre></details>
  </article>`;
}

function caratula() {
  const [web, backend, ...apartes] = PACKS;
  $('#caras-lista').innerHTML = cara(web, 'A') + cara(backend, 'B');
  $('#piratas').innerHTML = apartes.map(pirata).join('');
  $('#total-pistas').textContent = String(SKILLS.length);
  $('#revisado').textContent = REVISADO;
  // En el móvil, las dos caras caben en la primera pantalla con sus listas plegadas.
  if (matchMedia('(max-width: 999px)').matches) document.querySelectorAll<HTMLDetailsElement>('.cara-lista').forEach((d) => (d.open = false));
}

// ——— Lomo: navegación fija por bloques

function lomo() {
  $('#lomo-caras').innerHTML = `<li><a href="#caras">Packs</a></li>` + BLOQUES.map((b) =>
    `<li><a href="#b-${b.id}" title="${esc(b.nombre)}">${esc(CORTO[b.id] ?? b.nombre)}</a></li>`).join('') +
    `<li><a href="#notas">Notas</a></li>`;
}

// ——— Bloques: tracklist y pletina

/** El prompt de una pista que no trae uno escrito a mano: instalarla, usarla o tomarla de referencia. */
function promptDe(s: Skill) {
  if (s.tipo === 'web') return `Abre ${s.repo} y úsala como referencia para este proyecto: ${s.hace}\nDime qué ideas concretas (composición, movimiento, color) encajan con lo que estamos haciendo antes de tocar nada.`;
  if (s.tipo === 'herramienta') return `Quiero usar ${s.nombre} (${s.repo}) desde este proyecto. No es una skill: es la herramienta. Comprueba si la tengo instalada, dime qué haría falta para usarla aquí y enséñame un ejemplo mínimo antes de instalar nada.`;
  return `Instala la skill ${s.nombre} (${s.repo}) solo en este proyecto: lee su README y sigue la instalación que indique para Claude Code; si no trae instalador, copia la carpeta de la skill a .claude/skills.\nAntes dime qué instala y si necesita dependencias o servicios de pago. Después explícame cómo se usa.`;
}

function fila(s: Skill) {
  // Las pistas de un pack con comando único (Taste, UI UX Pro Max) se graban con él; el resto lleva su propio botón.
  const conPack = !s.instalar && !s.prompt && BLOQUES.some((b) => b.id === s.bloque && b.instalar);
  const acciones = [
    s.instalar && rec(s.instalar, 'Grabar comando', 'rec-pequeno'),
    s.prompt && rec(s.prompt, 'Grabar prompt', 'rec-pequeno'),
    !s.instalar && !s.prompt && !conPack && rec(promptDe(s), 'Grabar prompt', 'rec-pequeno'),
    conPack && `<a class="enlace" href="#b-${s.bloque}">Se graba con el pack del bloque</a>`,
    `<a class="enlace" href="${s.repo}" target="_blank" rel="noopener noreferrer">${s.tipo === 'web' ? 'Web' : 'Repo'} ${ICONO.fuera}</a>`,
  ].filter(Boolean).join('');
  return `<li class="pista" id="s-${s.id}" data-id="${s.id}" data-estado="${s.estado}" data-busca="${esc([s.nombre, s.autor, s.hace, s.cuando, ESTADOS[s.estado].nombre].join(' ').toLowerCase())}">
    <button class="pista-boton" type="button" aria-expanded="false" aria-controls="d-${s.id}">
      <span class="pista-num">${num(s.id)}</span>
      <span class="pista-nombre">${esc(s.nombre)}</span>
      <span class="pista-ticket">${ticket(s)}</span>
      ${dymo(s.estado)}
    </button>
    <div class="pista-detalle" id="d-${s.id}" hidden>
      <p class="pista-hace">${esc(s.hace)}</p>
      ${s.cuando ? `<p class="pista-cuando"><b>Cuándo</b> ${esc(s.cuando)}</p>` : ''}
      ${s.ojo ? `<p class="pista-ojo"><b>Ojo</b> ${esc(s.ojo)}</p>` : ''}
      <div class="pista-acciones">${acciones}</div>
    </div>
  </li>`;
}

function bloques() {
  $('#bloques').innerHTML = BLOQUES.map((b) => {
    const pistas = SKILLS.filter((s) => s.bloque === b.id);
    const pack = b.repo
      ? `<p class="bloque-pack"><a href="${b.repo.url}" target="_blank" rel="noopener noreferrer">${b.repo.url.replace('https://github.com/', '')} ${ICONO.fuera}</a>
          <span>${b.repo.licencia ? `${esc(b.repo.licencia)} · ` : ''}${estrellas(b.repo.estrellas)}</span>
          ${b.instalar ? rec(b.instalar, 'Grabar el pack entero', 'rec-pequeno') : ''}</p>`
      : b.prompt
        ? `<p class="bloque-pack">${rec(b.prompt, 'Grabar el bloque entero', 'rec-pequeno')}</p>`
        : '';
    return `<section class="bloque" id="b-${b.id}" data-bloque="${b.id}" aria-labelledby="t-${b.id}">
      <header class="bloque-cabeza">
        <h2 id="t-${b.id}">${esc(b.nombre)}</h2>
        <p class="bloque-lema">${esc(b.lema)}</p>
        ${pack}
      </header>
      <div class="bloque-cuerpo${pistas.length === 1 ? ' bloque-solo' : ''}">
        <ol class="pistas">${pistas.map(fila).join('')}</ol>
        <section class="pletina" aria-label="Pletina de ${esc(b.nombre)}">
          <p class="pletina-etiqueta"><span class="pletina-num"></span><span class="pletina-nombre"></span></p>
          <div class="pletina-escenas"></div>
          <div class="pletina-mandos">
            <button class="pletina-play" type="button" aria-label="Reproducir">${ICONO.play}</button>
            <input class="pletina-cinta" type="range" min="0" max="1000" value="0" aria-label="Posición de la cinta de ${esc(b.nombre)}" aria-valuetext="0 %" />
            <span class="pletina-pista"></span>
          </div>
        </section>
      </div>
    </section>`;
  }).join('');
}

type Bloque = HTMLElement & { abre?: (li: HTMLElement, mover?: boolean, instantaneo?: boolean) => void; enciende?: () => void; repasa?: () => void };

// Mientras saltamos a una pista o a un bloque, no montamos las demos de paso:
// evita saltos de altura durante el scroll y no gasta las animaciones de bloques intermedios.
let saltando = false;
let finSalto = 0;
let limpiaSalto: (() => void) | null = null;
const revisores = new Set<() => void>();

function terminaSalto() {
  limpiaSalto?.();
  limpiaSalto = null;
  clearTimeout(finSalto);
  if (!saltando) return;
  saltando = false;
  for (const revisa of [...revisores]) revisa();
}

function saltaA(destino: HTMLElement, block: ScrollLogicalPosition = 'start', instantaneo = false) {
  limpiaSalto?.();
  clearTimeout(finSalto);
  saltando = true;
  const rapido = RM || instantaneo;
  destino.scrollIntoView({ behavior: rapido ? 'instant' : 'smooth', block });
  if (rapido) return terminaSalto();
  const aplaza = () => {
    clearTimeout(finSalto);
    finSalto = window.setTimeout(terminaSalto, 250);
  };
  addEventListener('scroll', aplaza, { passive: true });
  addEventListener('scrollend', terminaSalto, { once: true });
  limpiaSalto = () => {
    removeEventListener('scroll', aplaza);
    removeEventListener('scrollend', terminaSalto);
  };
  aplaza();
}

/** Cada bloque tiene una pletina: pone la demo de la pista elegida y la reproduce como una cinta. */
function pletina(bloque: Bloque) {
  const deck = $('.pletina', bloque);
  const escenas = $('.pletina-escenas', deck);
  const play = $<HTMLButtonElement>('.pletina-play', deck);
  const cinta = $<HTMLInputElement>('.pletina-cinta', deck);
  const pie = $('.pletina-pista', deck);
  const montadas = new Map<string, HTMLElement>();
  let actual: HTMLElement | null = null;
  let encendida = false;
  let modo: 'cinta' | 'bucle' | 'nada' = 'nada';
  let p = 0;
  let sonando = false;
  let raf = 0;
  let t0 = 0;
  let icono = '';
  const DURACION = 6000;

  const pinta = () => {
    cinta.value = String(Math.round(p * 1000));
    cinta.setAttribute('aria-valuetext', `${Math.round(p * 100)} %`);
    cinta.style.setProperty('--p', `${(p * 100).toFixed(1)}%`);
    const ahora = sonando ? 'pausa' : 'play';
    if (ahora !== icono) {
      icono = ahora;
      play.innerHTML = sonando ? ICONO.pausa : ICONO.play;
      play.setAttribute('aria-label', modo === 'bucle' ? (sonando ? 'Pausar la animación' : 'Reanudar la animación') : sonando ? 'Pausar' : 'Reproducir');
      deck.classList.toggle('sonando', sonando);
    }
  };
  const para = () => {
    sonando = false;
    cancelAnimationFrame(raf);
    if (modo === 'bucle' && actual) pausaBucle(actual, true);
    pinta();
  };
  const avanza = (t: number) => {
    p = Math.min(1, (t - t0) / DURACION);
    if (actual) posicion(actual, p);
    if (p >= 1) return para();
    pinta();
    raf = requestAnimationFrame(avanza);
  };
  const suena = () => {
    if (!actual) return;
    cancelAnimationFrame(raf);
    sonando = true;
    if (modo === 'bucle') {
      pausaBucle(actual, false);
    } else if (modo === 'cinta') {
      if (p >= 1) p = 0;
      t0 = performance.now() - p * DURACION;
      raf = requestAnimationFrame(avanza);
    }
    pinta();
  };

  play.addEventListener('click', () => (sonando ? para() : suena()));
  cinta.addEventListener('input', () => {
    // Se lee antes de parar: `para` repinta la cinta con la posición vieja.
    const nueva = +cinta.value / 1000;
    para();
    p = nueva;
    if (actual) posicion(actual, p);
    pinta();
  });

  const prepara = () => {
    modo = !actual ? 'nada' : tieneCinta(actual) ? 'cinta' : tieneBucle(actual) ? 'bucle' : 'nada';
    deck.dataset.modo = modo;
    pie.textContent = modo === 'cinta' ? 'Arrastra la cinta o dale al play' : actual ? 'Demo en vivo: tócala' : '';
    icono = '';
    p = RM ? 1 : 0;
    if (actual && modo === 'cinta') posicion(actual, p);
    if (modo === 'bucle') sonando = !RM;
    pinta();
    if (modo === 'cinta' && !RM) suena();
  };

  const elige = (s: Skill) => {
    para();
    if (actual && modo === 'bucle') pausaBucle(actual, false);
    const demo = DEMO_BLOQUE[s.bloque] ?? (s.compacta ? '' : s.id);
    $('.pletina-num', deck).textContent = num(s.id);
    $('.pletina-nombre', deck).textContent = s.nombre;
    escenas.querySelectorAll<HTMLElement>('.escena').forEach((e) => (e.hidden = true));
    if (!demo) {
      actual = null;
      let vacia = montadas.get('');
      if (!vacia) {
        vacia = document.createElement('div');
        vacia.className = 'escena escena-vacia';
        vacia.innerHTML = '<p>Esta pista no tiene demo propia: es una nota en la carátula.</p>';
        escenas.append(vacia);
        montadas.set('', vacia);
      }
      vacia.hidden = false;
    } else {
      let e = montadas.get(demo);
      if (!e) {
        const nueva = document.createElement('div');
        nueva.className = `escena escena-${demo}`;
        nueva.setAttribute('role', 'group');
        escenas.append(nueva);
        montadas.set(demo, nueva);
        // Algunas demos cargan su librería antes de tener cinta: la pletina se prepara cuando terminan.
        const montada = DEMOS[demo]?.(nueva);
        if (montada instanceof Promise) {
          montada
            .then(() => { if (actual === nueva) prepara(); })
            .catch(() => {
              montadas.delete(demo);
              nueva.innerHTML = '<p class="escena-fallo">No se pudo cargar esta demo. Recarga la página para volver a intentarlo.</p>';
            });
        }
        e = nueva;
      }
      e.setAttribute('aria-label', `Demo de ${s.nombre}`);
      e.hidden = false;
      actual = e;
    }
    prepara();
  };

  const marca = (li: HTMLElement) => {
    bloque.querySelectorAll<HTMLElement>('.pista').forEach((x) => {
      const on = x === li;
      x.classList.toggle('activa', on);
      $('.pista-boton', x).setAttribute('aria-expanded', String(on));
      $('.pista-detalle', x).hidden = !on;
    });
    const s = skill(li.dataset.id!);
    $('.pletina-num', deck).textContent = num(s.id);
    $('.pletina-nombre', deck).textContent = s.nombre;
  };

  const primeraVisible = () => {
    const visibles = [...bloque.querySelectorAll<HTMLElement>('.pista:not([hidden])')];
    return visibles.find((x) => !skill(x.dataset.id!).compacta) ?? visibles[0];
  };

  const enciende = () => {
    if (encendida) return;
    const li = bloque.querySelector<HTMLElement>('.pista.activa:not([hidden])') ?? primeraVisible();
    if (!li) return;
    encendida = true;
    io.disconnect();
    revisores.delete(revisa);
    if (!li.classList.contains('activa')) marca(li);
    elige(skill(li.dataset.id!));
  };

  const abre = (li: HTMLElement, mover = false, instantaneo = false) => {
    encendida = true;
    io.disconnect();
    revisores.delete(revisa);
    marca(li);
    elige(skill(li.dataset.id!));
    if (mover) {
      saltaA(li, 'center', instantaneo);
      $<HTMLButtonElement>('.pista-boton', li).focus({ preventScroll: true });
    }
  };

  const revisa = () => {
    if (encendida || saltando || bloque.hidden) return;
    const r = bloque.getBoundingClientRect();
    if (r.bottom <= 0 || r.top >= innerHeight) return;
    const ancla = r.top < 0 ? ((bloque.nextElementSibling as HTMLElement | null) ?? $('#notas')) : null;
    const top0 = ancla?.getBoundingClientRect().top ?? 0;
    enciende();
    if (ancla) {
      const dt = ancla.getBoundingClientRect().top - top0;
      if (dt) scrollBy(0, dt);
    }
  };

  bloque.addEventListener('click', (ev) => {
    const b = (ev.target as HTMLElement).closest<HTMLButtonElement>('.pista-boton');
    if (b) abre(b.closest<HTMLElement>('.pista')!);
  });
  bloque.abre = abre;
  bloque.enciende = enciende;
  // Si un filtro esconde la pista que suena, la pletina pasa a la primera que sigue a la vista.
  bloque.repasa = () => {
    const activa = bloque.querySelector<HTMLElement>('.pista.activa');
    if (!activa || !activa.hidden) return;
    const otra = primeraVisible();
    if (!otra) return para();
    if (encendida) abre(otra);
    else marca(otra);
  };

  // Marcamos la primera pista desde el inicio para que el documento ya tenga su altura real
  // y ningún enlace se desvíe al bajar; la demo sigue montándose bajo demanda al asomar.
  const inicial = primeraVisible();
  if (inicial) marca(inicial);

  const io = new IntersectionObserver((entries) => {
    if (entries.some((en) => en.isIntersecting)) revisa();
  });
  io.observe(bloque);
  revisores.add(revisa);
}

/** Abre la pista `#s-…` en la pletina de su bloque, quitando los filtros si la tapaban. */
function abrePista(hash: string, instantaneo = false) {
  const li = document.getElementById(hash.slice(1));
  const bloque = li?.closest<Bloque>('.bloque');
  if (!li || !bloque?.abre) return false;
  if (li.hidden) limpiaFiltros();
  bloque.abre(li, true, instantaneo);
  return true;
}

/** Salta a un bloque (`#b-…`) o a `#notas` sin que las demos intermedias desplacen la página. */
function saltaASeccion(hash: string, instantaneo = false) {
  const destino = document.getElementById(hash.slice(1));
  if (!destino) return false;
  const bloque = destino.closest<Bloque>('.bloque');
  if (bloque) {
    if (bloque.hidden) limpiaFiltros();
    bloque.enciende?.();
  }
  saltaA(destino, 'start', instantaneo);
  return true;
}

// Un enlace a una pista (desde las caras) la abre en la pletina; un enlace compartido también.
function enlacesAPistas() {
  const veAHash = (instantaneo = false) => {
    if (location.hash.startsWith('#s-')) abrePista(location.hash, instantaneo);
    else if (location.hash.startsWith('#b-') || location.hash === '#notas') saltaASeccion(location.hash, instantaneo);
  };
  document.addEventListener('click', (ev) => {
    const a = (ev.target as HTMLElement).closest<HTMLAnchorElement>('a[href^="#"]');
    if (!a) return;
    if (a.hash.startsWith('#s-')) {
      if (!abrePista(a.hash)) return;
      ev.preventDefault();
      history.replaceState(null, '', a.hash);
    } else if (a.hash.startsWith('#b-') || a.hash === '#notas') {
      if (!saltaASeccion(a.hash)) return;
      ev.preventDefault();
      history.replaceState(null, '', a.hash);
    }
  });
  addEventListener('hashchange', () => veAHash());
  if (location.hash.startsWith('#s-') || location.hash.startsWith('#b-') || location.hash === '#notas') {
    Promise.resolve(document.fonts?.ready).then(() => requestAnimationFrame(() => veAHash(true)));
  }
}

// ——— Buscador y filtros

let limpiaFiltros = () => {};

function filtros() {
  const q = $<HTMLInputElement>('#buscar');
  const estados = Object.keys(ESTADOS) as Estado[];
  $('#filtros').innerHTML = `<button class="dymo-filtro dymo-todas" aria-pressed="true" data-estado="" type="button">Todas <span>${SKILLS.length}</span></button>` + estados
    .map((e) => `<button class="dymo-filtro dymo-${e}" aria-pressed="false" data-estado="${e}" title="${esc(ESTADOS[e].explica)}" type="button">${ESTADOS[e].nombre} <span>${SKILLS.filter((s) => s.estado === e).length}</span></button>`)
    .join('');
  let estado = '';
  const aplica = () => {
    const t = q.value.trim().toLowerCase();
    let vistas = 0;
    document.querySelectorAll<HTMLElement>('.pista').forEach((el) => {
      const ok = (!estado || el.dataset.estado === estado) && (!t || el.dataset.busca!.includes(t));
      el.hidden = !ok;
      if (ok) vistas++;
    });
    document.querySelectorAll<Bloque>('.bloque').forEach((b) => {
      b.hidden = !b.querySelector('.pista:not([hidden])');
      if (!b.hidden) b.repasa?.();
    });
    $('#mostrando').textContent = vistas === SKILLS.length ? '' : vistas ? `${vistas} de ${SKILLS.length} pistas` : `Ninguna pista con «${q.value.trim()}». Prueba con otra palabra o quita el filtro.`;
  };
  limpiaFiltros = () => {
    q.value = '';
    estado = '';
    document.querySelectorAll('.dymo-filtro').forEach((c) => c.setAttribute('aria-pressed', String(!(c as HTMLElement).dataset.estado)));
    aplica();
  };
  q.addEventListener('input', aplica);
  $('#filtros').addEventListener('click', (e) => {
    const b = (e.target as HTMLElement).closest<HTMLButtonElement>('.dymo-filtro');
    if (!b) return;
    estado = b.dataset.estado!;
    document.querySelectorAll('.dymo-filtro').forEach((c) => c.setAttribute('aria-pressed', String(c === b)));
    aplica();
  });
}

// ——— Grabar: copiar al portapapeles, con el piloto, las bobinas y el lomo

async function copia(texto: string) {
  if (navigator.clipboard?.writeText && window.isSecureContext) {
    try {
      await navigator.clipboard.writeText(texto);
      return true;
    } catch {
      // Sin permiso para la API: se intenta el método clásico.
    }
  }
  const ta = Object.assign(document.createElement('textarea'), { value: texto, readOnly: true });
  ta.style.cssText = 'position:fixed;opacity:0;pointer-events:none';
  document.body.append(ta);
  try {
    ta.select();
    return document.execCommand('copy');
  } catch {
    return false;
  } finally {
    ta.remove();
  }
}

function grabar() {
  const aviso = $('#aviso');
  const marcas = [$('.casete'), $('.lomo')];
  let t = 0;
  document.addEventListener('click', async (e) => {
    const b = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-copia], #mision-copiar');
    if (!b) return;
    const texto = b.id === 'mision-copiar' ? $('#mision-texto').innerText : b.dataset.copia!;
    document.querySelectorAll('.grabando').forEach((x) => x.classList.remove('grabando'));
    void b.offsetWidth;
    b.classList.add('grabando');
    marcas.forEach((m) => m.classList.add('grabando'));
    let ok = false;
    try {
      ok = await copia(texto);
    } finally {
      b.focus({ preventScroll: true });
      // Se vacía y se vuelve a escribir para que el lector de pantalla lo anuncie aunque se repita.
      aviso.textContent = '';
      aviso.classList.toggle('error', !ok);
      aviso.classList.add('visible');
      requestAnimationFrame(() => {
        aviso.textContent = ok ? 'Grabado. Pégalo en Claude Code.' : 'No se pudo grabar: abre «Ver lo que se graba» y cópialo a mano.';
      });
      clearTimeout(t);
      t = window.setTimeout(() => {
        aviso.classList.remove('visible');
        aviso.textContent = '';
        document.querySelectorAll('.grabando').forEach((x) => x.classList.remove('grabando'));
      }, 1600);
    }
  });
}

// ——— La cinta avanza con el scroll: bobinas de la carátula y contador del lomo

function transporte() {
  const contador = $('#contador');
  const casete = $('.casete');
  let pendiente = false;
  const mide = () => {
    pendiente = false;
    const max = document.documentElement.scrollHeight - innerHeight;
    const p = max > 0 ? scrollY / max : 0;
    contador.textContent = String(Math.round(p * 999)).padStart(3, '0');
    if (!RM) casete.style.setProperty('--giro', `${(scrollY * 0.4).toFixed(1)}deg`);
  };
  addEventListener('scroll', () => { if (!pendiente) { pendiente = true; requestAnimationFrame(mide); } }, { passive: true });
  mide();
}

caratula();
lomo();
bloques();
document.querySelectorAll<Bloque>('.bloque').forEach(pletina);
enlacesAPistas();
filtros();
grabar();
transporte();
$('#mision-texto').innerHTML = esc(MISION).replace(/\[([^\]]+)\]/g, (_, hueco: string) =>
  `<span class="hueco" contenteditable="plaintext-only" role="textbox" aria-label="Hueco: ${esc(hueco)}" spellcheck="false">[${esc(hueco)}]</span>`);
