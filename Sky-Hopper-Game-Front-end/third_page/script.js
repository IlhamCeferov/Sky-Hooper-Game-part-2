const SVG_NS = 'http://www.w3.org/2000/svg';
const W = 1000;              
const M = LAND_MASK;
const cell = W / M.cols;
const H = cell * M.rows;
const svg = document.getElementById('map');
const tooltip = document.getElementById('tooltip');

//appearance settings 
const MAX_ZOOM = 40;                 
const START_ZOOM = 1.6;             
const START_CENTER = [20, 45];       
const AIRPORT_PX = 3.5;              

function el(name, attrs, parent = svg) {
  const e = document.createElementNS(SVG_NS, name);
  for (const k in attrs) e.setAttribute(k, attrs[k]);
  parent.appendChild(e);
  return e;
}

//equiangular projection
function project(lon, lat) {
  return [
    (lon - M.lon0) / (M.lon1 - M.lon0) * W,
    (M.latTop - lat) / (M.latTop - M.latBottom) * H,
  ];
}

const viewport = el('g', { id: 'viewport' });

//gray dot map of the world
const landGroup = el('g', { class: 'land' }, viewport);
M.data.forEach((row, r) => {
  for (let c = 0; c < row.length; c++) {
    if (row[c] === '1') el('circle', { cx: (c + .5) * cell, cy: (r + .5) * cell, r: cell * 0.36 }, landGroup);
  }
});

//airports
const airportGroup = el('g', {}, viewport);
let activeDot = null;

function drawAirports(airports) {
  airportGroup.replaceChildren();
  airports.forEach(a => {
    const [x, y] = project(a.lon, a.lat);
    const dot = el('circle', { class: 'airport', cx: x, cy: y, r: AIRPORT_PX / k, 'data-iata': a.iata }, airportGroup);

    dot.addEventListener('mouseenter', () => {
      if (drag?.moved) return;
      const d = dot.getBoundingClientRect();
      const p = svg.parentElement.getBoundingClientRect();
      tooltip.textContent = `${a.city || a.name} (${a.iata})`;
      tooltip.style.left = (d.left + d.width / 2 - p.left) + 'px';
      tooltip.style.top = (d.top + d.height / 2 - p.top) + 'px';
      tooltip.hidden = false;
    });
    dot.addEventListener('mouseleave', () => (tooltip.hidden = true));
    dot.addEventListener('click', () => selectAirport(a, dot));
  });
}

function selectAirport(airport, dot) {
  activeDot?.classList.remove('active');
  activeDot = dot;
  dot.classList.add('active');
  document.dispatchEvent(new CustomEvent('airport:select', { detail: airport }));
}

//scale and movemen
let VW = 0, VH = 0;                 
let k = 1, tx = 0, ty = 0, minK = 1; //k = px
let started = false;

function clampAxis(t, size, view) {
  const scaled = size * k;
  return scaled <= view ? (view - scaled) / 2 : Math.min(0, Math.max(view - scaled, t));
}

let dotsQueued = false;
function updateDotSize() {
  if (dotsQueued) return;
  dotsQueued = true;
  requestAnimationFrame(() => {
    dotsQueued = false;
    const r = AIRPORT_PX / k;       
    for (const d of airportGroup.children) d.setAttribute('r', r);
  });
}

function apply() {
  k = Math.min(minK * MAX_ZOOM, Math.max(minK, k));
  tx = clampAxis(tx, W, VW);
  ty = clampAxis(ty, H, VH);
  viewport.setAttribute('transform', `translate(${tx} ${ty}) scale(${k})`);
  updateDotSize();
}
function zoomAt(px, py, newK) {
  newK = Math.min(minK * MAX_ZOOM, Math.max(minK, newK));
  tx = px - (px - tx) * newK / k;
  ty = py - (py - ty) * newK / k;
  k = newK;
  tooltip.hidden = true;
  apply();
}

function resetView() {
  started = false;
  resize();
}

function resize() {
  const r = svg.getBoundingClientRect();
  if (!r.width || !r.height) return;
  VW = r.width; VH = r.height;
  svg.setAttribute('viewBox', `0 0 ${VW} ${VH}`);
  minK = VW / W;                     
  if (!started) {
    started = true;
    k = minK * START_ZOOM;
    const [cx, cy] = project(...START_CENTER);
    tx = VW / 2 - cx * k;
    ty = VH / 2 - cy * k;
  }
  apply();
}
new ResizeObserver(resize).observe(svg);

svg.addEventListener('wheel', e => {
  e.preventDefault();
  const rect = svg.getBoundingClientRect();
  const factor = Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0015));
  zoomAt(e.clientX - rect.left, e.clientY - rect.top, k * factor);
}, { passive: false });

svg.addEventListener('dblclick', e => {
  const rect = svg.getBoundingClientRect();
  zoomAt(e.clientX - rect.left, e.clientY - rect.top, k * 2);
});

let drag = null;
svg.addEventListener('pointerdown', e => {
  if (e.button !== 0) return;
  drag = { x: e.clientX, y: e.clientY, tx, ty, moved: false };
});
svg.addEventListener('pointermove', e => {
  if (!drag) return;
  const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
  if (!drag.moved) {
    if (Math.hypot(dx, dy) < 4) return;  
    drag.moved = true;
    svg.setPointerCapture(e.pointerId);
    svg.classList.add('dragging');
    tooltip.hidden = true;
  }
  tx = drag.tx + dx;
  ty = drag.ty + dy;
  apply();
});
const endDrag = () => { drag = null; svg.classList.remove('dragging'); };
svg.addEventListener('pointerup', endDrag);
svg.addEventListener('pointercancel', endDrag);

document.querySelector('.zoom-controls').addEventListener('click', e => {
  const action = e.target.dataset.zoom;
  if (!action) return;
  if (action === 'reset') return resetView();
  zoomAt(VW / 2, VH / 2, k * (action === 'in' ? 1.6 : 1 / 1.6));
});
const DEMO = [
  { iata: 'BER', city: 'Berlin', name: 'Brandenburg', lat: 52.36, lon: 13.5 },
  { iata: 'LHR', city: 'London', name: 'Heathrow', lat: 51.47, lon: -0.45 },
  { iata: 'DXB', city: 'Dubai', name: 'Dubai Intl', lat: 25.25, lon: 55.36 },
  { iata: 'GRU', city: 'São Paulo', name: 'Guarulhos', lat: -23.43, lon: -46.47 },
  { iata: 'JFK', city: 'New York', name: 'JFK', lat: 40.64, lon: -73.78 },
  { iata: 'HND', city: 'Tokyo', name: 'Haneda', lat: 35.55, lon: 139.78 },
];

function normalize(a) {
  return {
    iata: a.ident,
    name: a.name,
    city: a.municipality || a.name,
    lat: Number(a.latitude_deg),
    lon: Number(a.longitude_deg),
    country: a.iso_country,
  };
}

async function loadAirports() {
  try {
    const res = await fetch('/api/airports?types=large_airport,medium_airport');
    if (!res.ok) throw new Error(res.status);
    drawAirports((await res.json()).map(normalize));
  } catch (err) {
    console.warn('Бекенд недоступний, показую демо-дані:', err);
    drawAirports(DEMO);
  }
}
loadAirports();