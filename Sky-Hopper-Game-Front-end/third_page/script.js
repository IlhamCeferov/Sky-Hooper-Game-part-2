const mapElement = document.getElementById('map');
const mapStatus = document.getElementById('map-status');
const INITIAL_VIEW = { center: [20, 0], zoom: 2 };

if (!window.L) {
  mapStatus.textContent = 'The map library did not load. Check your internet connection and reload.';
  mapStatus.hidden = false;
  document.querySelectorAll('.zoom-controls button').forEach(button => {
    button.disabled = true;
  });
} else {
  const map = L.map(mapElement, {
    minZoom: 2,
    maxZoom: 18,
    zoomControl: false,
    worldCopyJump: true,
  }).setView(INITIAL_VIEW.center, INITIAL_VIEW.zoom);

  const tileLayer = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19,
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
  }).addTo(map);
  const airportLayer = L.layerGroup().addTo(map);
  const currentAirportLayer = L.layerGroup().addTo(map);
  const airportsByIdent = new Map();
  let selectedMarker = null;
  let pendingCurrentAirport = '';

  function setMapStatus(message) {
    mapStatus.textContent = message;
    mapStatus.hidden = !message;
  }

  function mapLabel(text) {
    const label = document.createElement('span');
    label.textContent = text;
    return label;
  }

  function normalizeAirport(airport) {
    return {
      ident: airport.ident,
      iata: airport.ident,
      name: airport.name || airport.ident,
      city: airport.municipality || airport.name || airport.ident,
      country: airport.iso_country || '',
      lat: Number(airport.latitude_deg),
      lon: Number(airport.longitude_deg),
    };
  }

  function selectAirport(airport, marker) {
    if (selectedMarker) {
      selectedMarker.setStyle({ color: '#18334a', fillColor: '#f5a623', radius: 4 });
    }
    selectedMarker = marker;
    marker.setStyle({ color: '#8b1e2d', fillColor: '#e5484d', radius: 7 });
    document.dispatchEvent(new CustomEvent('airport:select', { detail: airport }));
  }

  function drawAirports(airports) {
    airportLayer.clearLayers();
    airportsByIdent.clear();

    for (const airport of airports) {
      if (!Number.isFinite(airport.lat) || !Number.isFinite(airport.lon)) continue;
      airportsByIdent.set(airport.ident, airport);

      const marker = L.circleMarker([airport.lat, airport.lon], {
        radius: 4,
        color: '#18334a',
        weight: 1,
        fillColor: '#f5a623',
        fillOpacity: 0.9,
      });
      marker.bindTooltip(mapLabel(`${airport.city} (${airport.iata})`));
      marker.on('click', () => selectAirport(airport, marker));
      marker.addTo(airportLayer);
    }

    if (pendingCurrentAirport) focusCurrentAirport(pendingCurrentAirport);
  }

  function focusCurrentAirport(ident) {
    pendingCurrentAirport = ident;
    const airport = airportsByIdent.get(ident);
    if (!airport) return;

    pendingCurrentAirport = '';
    currentAirportLayer.clearLayers();
    const marker = L.circleMarker([airport.lat, airport.lon], {
      radius: 10,
      color: '#fff',
      weight: 3,
      fillColor: '#16845b',
      fillOpacity: 1,
    }).addTo(currentAirportLayer);
    const locationLabel = airport.country
      ? `${airport.city}, ${airport.country} (${airport.iata})`
      : `${airport.city} (${airport.iata})`;
    marker.bindTooltip(mapLabel(locationLabel), {
      permanent: true,
      direction: 'top',
      className: 'current-airport-label',
      offset: [0, -8],
    }).openTooltip();

    setMapStatus('');
    map.flyTo([airport.lat, airport.lon], 8, { duration: 1.4 });
  }

  document.addEventListener('game:location', event => {
    const ident = event.detail && event.detail.airport;
    if (ident) focusCurrentAirport(ident);
  });

  tileLayer.on('tileerror', () => {
    setMapStatus('Map tiles could not load. Check your internet connection.');
  });

  document.querySelector('.zoom-controls').addEventListener('click', event => {
    const button = event.target.closest('button[data-zoom]');
    if (!button) return;
    if (button.dataset.zoom === 'in') map.zoomIn();
    else if (button.dataset.zoom === 'out') map.zoomOut();
    else if (button.dataset.zoom === 'reset') map.setView(INITIAL_VIEW.center, INITIAL_VIEW.zoom);
  });

  async function loadAirports() {
    try {
      const response = await fetch('/api/game/airports');
      if (!response.ok) throw new Error(`Airport request failed (${response.status}).`);
      const rows = await response.json();
      drawAirports(rows.map(normalizeAirport));
    } catch (error) {
      setMapStatus(`Airport data could not load: ${error.message}`);
      console.error('Could not load airports for the map:', error);
    }
  }

  loadAirports();
}
