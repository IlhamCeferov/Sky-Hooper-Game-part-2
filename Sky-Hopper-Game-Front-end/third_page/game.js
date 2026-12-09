const gameRoot = document.getElementById('game-app');
const GAME_SAVE_KEY = 'skyhooperActiveSave';
const FUEL_PRICES = { standard: 2, biofuel: 3 };
let launchMode = new URLSearchParams(window.location.search).get('mode');

let airports = [];
let saves = [];
let campaign = null;
let returnToCampaign = null;
let saveName = '';
let screen = 'status';
let notice = '';
let noticeType = 'error';
let selectedMapAirport = '';
let pendingFlight = null;
let lastMapLocation = '';

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, character => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  })[character]);
}

function money(value) {
  return new Intl.NumberFormat(undefined, {
    style: 'currency',
    currency: 'EUR',
    maximumFractionDigits: 2,
  }).format(value);
}

function showNotice(message, type = 'error') {
  notice = message;
  noticeType = type;
  render();
}

function noticeMarkup() {
  if (!notice) return '';
  return `<p class="game-alert ${noticeType === 'success' ? 'game-alert-success' : ''}" role="status">${escapeHtml(notice)}</p>`;
}

async function requestApi(path, options = {}) {
  const response = await fetch(path, {
    ...options,
    headers: {
      ...(options.body ? { 'Content-Type': 'application/json' } : {}),
      ...options.headers,
    },
  });
  const text = await response.text();
  let result;
  try {
    result = text ? JSON.parse(text) : {};
  } catch {
    throw new Error(`Game server returned an invalid response (HTTP ${response.status}).`);
  }
  if (!response.ok) {
    throw new Error(result.error || `Game request failed (HTTP ${response.status}).`);
  }
  return result;
}

function sendJson(path, data) {
  return requestApi(path, { method: 'POST', body: JSON.stringify(data) });
}

function closeGameWindow() {
  window.close();
  if (!window.closed) {
    window.location.replace('/first_page/?quit=1');
  }
}

function airportLabel(airport) {
  return `${airport.ident} — ${airport.name || airport.ident}`;
}

function renderWelcome() {
  const showContinue = launchMode !== 'new';
  const showNewCampaign = launchMode !== 'continue';
  const saveOptions = saves.map(save =>
    `<option value="${escapeHtml(save.save_name)}">${escapeHtml(save.save_name)}${save.location ? ` — ${escapeHtml(save.location)}` : ''}</option>`
  ).join('');
  const airportOptions = airports.map(airport =>
    `<option value="${escapeHtml(airport.ident)}">${escapeHtml(airportLabel(airport))}</option>`
  ).join('');

  gameRoot.innerHTML = `
    <header>
      <span class="game-brand">Sky Hooper</span>
      <h1>Flight management</h1>
      <p class="game-subtitle">Start a campaign or continue a saved game.</p>
    </header>
    ${returnToCampaign ? '<button class="game-button" type="button" data-action="back-to-game">Back to game</button>' : ''}
    ${noticeMarkup()}
    ${showContinue ? `
      <section class="game-section">
        <h2>Continue campaign</h2>
        ${saves.length ? `
          <form class="game-form" data-form="load">
            <label for="save-select">Saved campaign</label>
            <select id="save-select" name="save_name" required>${saveOptions}</select>
            <button class="game-button game-button-primary" type="submit">Continue</button>
          </form>
        ` : '<p class="game-muted">No saved campaigns yet.</p>'}
      </section>
    ` : ''}
    ${showNewCampaign ? `
      <section class="game-section">
        <h2>New campaign</h2>
        <form class="game-form" data-form="start">
          <label for="new-save-name">Campaign name</label>
          <input id="new-save-name" name="save_name" maxlength="40" autocomplete="off" required>
          <label for="start-airport">Starting airport</label>
          <select id="start-airport" name="airport_ident" required>${airportOptions}</select>
          <button class="game-button game-button-primary" type="submit" ${airports.length ? '' : 'disabled'}>Start game</button>
        </form>
      </section>
    ` : ''}`;
}

function stateStats() {
  const state = campaign.state;
  const level = campaign.level;
  return `
    <div class="game-stats">
      <div class="game-stat"><span>Balance</span><strong>${money(state.money)}</strong></div>
      <div class="game-stat"><span>Current airport</span><strong>${escapeHtml(state.current_airport)}</strong></div>
      <div class="game-stat"><span>Reputation</span><strong>${state.reputation} / 100</strong></div>
      <div class="game-stat"><span>Eco-score</span><strong>${state.eco_score} / 100</strong></div>
    </div>
    <section class="game-section">
      <h3>Level ${state.level}: ${escapeHtml(level.name)}</h3>
      <p class="game-muted">${money(state.level_profit)} / ${money(level.profit_target)} profit · ${state.flights_in_level} / ${level.flight_limit} flights</p>
      <p class="game-muted">Aircraft: ${escapeHtml(state.aircraft_type)} · CO₂: ${Number(state.total_co2_kg).toFixed(1)} / ${Number(state.co2_budget_kg).toFixed(0)} kg</p>
      <p class="game-muted">Fuel: ${Number(state.fuel_stock.standard || 0).toFixed(1)} L standard${campaign.unlocks.biofuel ? ` · ${Number(state.fuel_stock.biofuel || 0).toFixed(1)} L biofuel` : ''}</p>
    </section>`;
}

function renderStatus() {
  const history = campaign.state.flight_history.slice(-5).reverse();
  const result = campaign.state.campaign_complete
    ? `<section class="game-section"><h3>${campaign.state.campaign_won ? 'Championship complete' : 'Campaign ended'}</h3>
        <p>${campaign.state.campaign_won ? 'You won the SKYHOOPER championship.' : 'The level goal was not reached within its flight limit.'}</p>
        <p class="game-muted">Total profit: ${money(campaign.state.total_profit)} · Flights: ${campaign.state.total_flights}</p>
        <p class="game-muted">Final reputation: ${campaign.state.reputation} · Eco-score: ${campaign.state.eco_score} · CO₂: ${Number(campaign.state.total_co2_kg).toFixed(1)} kg</p>
      </section>`
    : '';
  return `${result}${stateStats()}
    <section class="game-section">
      <h3>Recent flights</h3>
      ${history.length ? `<ol class="game-history">${history.map(flight =>
        `<li>${escapeHtml(flight.from)} → ${escapeHtml(flight.to)} · ${money(flight.profit)}</li>`
      ).join('')}</ol>` : '<p class="game-muted">Your flight history will appear here.</p>'}
    </section>`;
}

function renderFlight(quote = null, values = {}) {
  const fuelOptions = campaign.unlocks.biofuel
    ? '<option value="standard">Standard (€2/L)</option><option value="biofuel">Biofuel (€3/L)</option>'
    : '<option value="standard">Standard (€2/L)</option>';
  const selectedDestination = values.destination || selectedMapAirport;
  const destinationOptions = (campaign.destinations || []).map(destination =>
    `<option value="${escapeHtml(destination.ident)}" ${destination.ident === selectedDestination ? 'selected' : ''}>${escapeHtml(destination.ident)} — ${escapeHtml(destination.name || destination.ident)} (${Math.round(destination.distance_km).toLocaleString()} km)</option>`
  ).join('');
  const estimate = quote && quote.estimate;
  const canFly = quote && quote.can_fly;
  const estimateMarkup = estimate ? `
    <section class="game-section">
      <h3>Flight estimate · ${escapeHtml(estimate.weather)}</h3>
      <p class="game-muted">${escapeHtml(quote.destination.ident)} · ${Math.round(estimate.distance_km).toLocaleString()} km · ${estimate.passengers} passengers · ${Number(estimate.cargo_kg).toFixed(0)} kg cargo</p>
      <ul class="game-estimate">
        <li>Fuel: ${Number(estimate.fuel_litres).toFixed(1)} L (${money(estimate.fuel_cost)})</li>
        <li>Revenue: ${money(estimate.revenue)}</li>
        <li>Carbon tax: ${money(estimate.carbon_tax)}</li>
        <li>Estimated profit: <strong>${money(estimate.profit)}</strong></li>
        <li>Emissions: ${Number(estimate.emissions_kg).toFixed(1)} kg CO₂</li>
      </ul>
      ${canFly
        ? '<button class="game-button game-button-primary" type="button" data-action="confirm-flight">Confirm flight</button>'
        : `<p class="game-alert">Not enough ${escapeHtml(estimate.fuel_type)} fuel in stock. Available: ${Number(quote.fuel_available_litres).toFixed(1)} L. Buy fuel, then calculate the estimate again.</p>`}
    </section>` : '';

  return `
    ${stateStats()}
    <section class="game-section">
      <h3>Plan flight</h3>
      <form class="game-form" data-form="estimate">
        <label for="flight-destination">Destination</label>
        <select id="flight-destination" name="destination" required>${destinationOptions}</select>
        <label for="flight-passengers">Passengers (0–20)</label>
        <input id="flight-passengers" name="passengers" type="number" min="0" max="20" step="1" value="${escapeHtml(values.passengers ?? 20)}" required>
        <label for="flight-cargo">Cargo (0–500 kg)</label>
        <input id="flight-cargo" name="cargo_kg" type="number" min="0" max="500" step="1" value="${escapeHtml(values.cargo_kg ?? 0)}" required>
        <label for="flight-fuel">Fuel type</label>
        <select id="flight-fuel" name="fuel_type">${fuelOptions}</select>
        <button class="game-button game-button-primary" type="submit">Calculate estimate</button>
      </form>
    </section>${estimateMarkup}`;
}

function renderFuel() {
  const fuelOptions = campaign.unlocks.biofuel
    ? '<option value="standard">Standard (€2/L)</option><option value="biofuel">Biofuel (€3/L)</option>'
    : '<option value="standard">Standard (€2/L)</option>';
  return `${stateStats()}
    <section class="game-section">
      <h3>Buy fuel</h3>
      <form class="game-form" data-form="fuel">
        <label for="fuel-type">Fuel type</label>
        <select id="fuel-type" name="fuel_type">${fuelOptions}</select>
        <label for="fuel-litres">Litres to buy</label>
        <input id="fuel-litres" name="litres" type="number" min="1" step="1" value="100" required>
        <p class="game-muted" id="fuel-price">Maximum affordable: ${Math.floor(campaign.state.money / FUEL_PRICES.standard).toLocaleString()} L</p>
        <button class="game-button game-button-primary" type="submit">Buy fuel</button>
      </form>
    </section>`;
}

function renderUpgrade() {
  const aircraft = Object.entries(campaign.aircraft);
  const options = aircraft.map(([name, details]) =>
    `<option value="${escapeHtml(name)}" ${details.installed ? 'selected' : ''} ${details.installed || details.cost > campaign.state.money ? 'disabled' : ''}>${escapeHtml(name)} — ${money(details.cost)}${details.installed ? ' (installed)' : ''}</option>`
  ).join('');
  return `${stateStats()}
    <section class="game-section">
      <h3>Upgrade aircraft</h3>
      ${campaign.unlocks.upgrades ? `
        <form class="game-form" data-form="upgrade">
          <label for="aircraft-type">Aircraft</label>
          <select id="aircraft-type" name="aircraft_type" required>${options}</select>
          <button class="game-button game-button-primary" type="submit">Install upgrade</button>
        </form>
      ` : '<p class="game-muted">Aircraft upgrades unlock at level 5.</p>'}
    </section>`;
}

function render() {
  if (!campaign) {
    renderWelcome();
    return;
  }

  const pages = {
    status: renderStatus,
    fly: () => renderFlight(
      pendingFlight && pendingFlight.quote,
      pendingFlight ? pendingFlight.values : {},
    ),
    fuel: renderFuel,
    upgrade: renderUpgrade,
  };
  const content = (pages[screen] || renderStatus)();
  const completed = campaign.state.campaign_complete;
  gameRoot.innerHTML = `
    <header class="game-toolbar">
      <div><span class="game-brand">Sky Hooper</span><h1>${escapeHtml(saveName)}</h1></div>
      <button class="game-button" type="button" data-action="campaigns">Campaigns</button>
    </header>
    ${noticeMarkup()}
    <nav class="game-nav" aria-label="Game actions">
      <button class="game-button ${screen === 'fly' ? 'game-button-primary' : ''}" type="button" data-action="fly" ${completed ? 'disabled' : ''}>Fly</button>
      <button class="game-button ${screen === 'fuel' ? 'game-button-primary' : ''}" type="button" data-action="fuel" ${completed ? 'disabled' : ''}>Buy fuel</button>
      <button class="game-button ${screen === 'status' ? 'game-button-primary' : ''}" type="button" data-action="status">Status</button>
      <button class="game-button ${screen === 'upgrade' ? 'game-button-primary' : ''}" type="button" data-action="upgrade" ${completed ? 'disabled' : ''}>Upgrade aircraft</button>
      <button class="game-button" type="button" data-action="save-quit">Save &amp; quit</button>
    </nav>
    <main>${content}</main>`;
}

function updateCampaign(result) {
  campaign = result;
  const mapLocation = `${campaign.state.game_id}:${campaign.state.current_airport}`;
  if (mapLocation !== lastMapLocation) {
    lastMapLocation = mapLocation;
    document.dispatchEvent(new CustomEvent('game:location', {
      detail: { airport: campaign.state.current_airport },
    }));
  }
  if (!campaign.state.campaign_complete) {
    localStorage.setItem(GAME_SAVE_KEY, saveName);
  }
}

async function refreshSaves() {
  saves = await requestApi('/api/game/saves');
  return saves;
}

async function openCampaign(name) {
  const result = await sendJson('/api/game/load', { save_name: name });
  returnToCampaign = null;
  saveName = name;
  updateCampaign(result);
  screen = 'status';
  pendingFlight = null;
  notice = '';
  render();
}

async function startCampaign(values) {
  const result = await sendJson('/api/game/start', values);
  returnToCampaign = null;
  saveName = values.save_name.trim();
  updateCampaign(result);
  screen = 'status';
  await refreshSaves();
  notice = 'Campaign started and saved.';
  noticeType = 'success';
  render();
}

function flightFormValues(form) {
  return {
    destination: form.elements.destination.value,
    passengers: Number(form.elements.passengers.value),
    cargo_kg: Number(form.elements.cargo_kg.value),
    fuel_type: form.elements.fuel_type.value,
  };
}

gameRoot.addEventListener('submit', async event => {
  const form = event.target.closest('form[data-form]');
  if (!form) return;
  event.preventDefault();
  notice = '';
  try {
    if (form.dataset.form === 'start') {
      await startCampaign(Object.fromEntries(new FormData(form)));
    } else if (form.dataset.form === 'load') {
      await openCampaign(form.elements.save_name.value);
    } else if (form.dataset.form === 'estimate') {
      const values = flightFormValues(form);
      const quote = await sendJson(`/api/game/${encodeURIComponent(saveName)}/estimate`, values);
      pendingFlight = { values, quote };
      notice = '';
      render();
    } else if (form.dataset.form === 'fuel') {
      const values = {
        fuel_type: form.elements.fuel_type.value,
        litres: Number(form.elements.litres.value),
      };
      const result = await sendJson(`/api/game/${encodeURIComponent(saveName)}/fuel`, values);
      updateCampaign(result);
      screen = 'status';
      notice = `Bought ${values.litres} L of ${values.fuel_type} for ${money(result.purchase.cost)}.`;
      noticeType = 'success';
      render();
    } else if (form.dataset.form === 'upgrade') {
      const values = { aircraft_type: form.elements.aircraft_type.value };
      const result = await sendJson(`/api/game/${encodeURIComponent(saveName)}/upgrade`, values);
      updateCampaign(result);
      screen = 'status';
      notice = `Installed ${values.aircraft_type} for ${money(result.upgrade.cost)}.`;
      noticeType = 'success';
      render();
    }
  } catch (error) {
    showNotice(error.message);
  }
});

gameRoot.addEventListener('click', async event => {
  const button = event.target.closest('button[data-action]');
  if (!button) return;
  const action = button.dataset.action;
  notice = '';
  try {
    if (action === 'campaigns') {
      await refreshSaves();
      returnToCampaign = { campaign, saveName, screen };
      campaign = null;
      saveName = '';
      noticeType = 'error';
      render();
    } else if (action === 'back-to-game' && returnToCampaign) {
      campaign = returnToCampaign.campaign;
      saveName = returnToCampaign.saveName;
      screen = returnToCampaign.screen;
      returnToCampaign = null;
      notice = '';
      render();
    } else if (action === 'status' || action === 'fuel' || action === 'upgrade') {
      screen = action;
      pendingFlight = null;
      if (action === 'fuel') noticeType = 'error';
      render();
    } else if (action === 'fly') {
      campaign.destinations = await requestApi(`/api/game/${encodeURIComponent(saveName)}/destinations`);
      screen = 'fly';
      pendingFlight = null;
      render();
    } else if (action === 'confirm-flight') {
      const form = gameRoot.querySelector('form[data-form="estimate"]');
      if (!pendingFlight || !form) throw new Error('Calculate the flight estimate again before confirming.');
      const values = flightFormValues(form);
      if (JSON.stringify(values) !== JSON.stringify(pendingFlight.values)) {
        throw new Error('Flight details changed. Calculate a new estimate before confirming.');
      }
      const result = await sendJson(`/api/game/${encodeURIComponent(saveName)}/flight`, {
        ...pendingFlight.values,
        weather: pendingFlight.quote.estimate.weather,
      });
      updateCampaign(result);
      screen = 'status';
      pendingFlight = null;
      notice = result.level_result === false
        ? 'Flight completed. The level goal was not reached; this campaign is over.'
        : result.state.campaign_complete
          ? 'Championship complete — congratulations!'
          : result.level_result === true
            ? `Flight completed. Level complete; now entering level ${result.state.level}.`
            : `Flight completed to ${result.state.current_airport}.`;
      noticeType = result.level_result === false ? 'error' : 'success';
      render();
    } else if (action === 'save-quit') {
      await sendJson(`/api/game/${encodeURIComponent(saveName)}/save`, {});
      localStorage.removeItem(GAME_SAVE_KEY);
      setTimeout(closeGameWindow, 400);
    }
  } catch (error) {
    showNotice(error.message);
  }
});

gameRoot.addEventListener('change', event => {
  if (event.target.id === 'fuel-type') {
    const price = FUEL_PRICES[event.target.value];
    const max = Math.floor(campaign.state.money / price);
    const field = gameRoot.querySelector('#fuel-litres');
    const label = gameRoot.querySelector('#fuel-price');
    field.max = String(max);
    label.textContent = `Maximum affordable: ${max.toLocaleString()} L · ${money(price)} per litre`;
  }
});

document.addEventListener('airport:select', event => {
  selectedMapAirport = event.detail.ident || event.detail.iata || '';
  const destination = gameRoot.querySelector('#flight-destination');
  if (destination && Array.from(destination.options).some(option => option.value === selectedMapAirport)) {
    destination.value = selectedMapAirport;
    pendingFlight = null;
  }
});

async function initializeGamePanel() {
  try {
    [airports, saves] = await Promise.all([
      requestApi('/api/game/airports'),
      refreshSaves(),
    ]);
    const savedCampaign = localStorage.getItem(GAME_SAVE_KEY);
    if (!launchMode && savedCampaign && saves.some(save => save.save_name === savedCampaign)) {
      await openCampaign(savedCampaign);
    } else {
      render();
    }
  } catch (error) {
    showNotice(`Could not connect to the game backend: ${error.message}`);
  }
}

initializeGamePanel();
