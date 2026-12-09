"""Local web API for the map and the Skyhooper campaign game."""

import random
import sys
from dataclasses import asdict
from math import isfinite
from pathlib import Path
from typing import Any

from flask import Flask, jsonify, redirect, request, send_from_directory

BACKEND_ROOT = Path(__file__).resolve().parents[2] / "SKY-HOPPER-GAME-backend"
if str(BACKEND_ROOT) not in sys.path:
    sys.path.insert(0, str(BACKEND_ROOT))

from database.connection import connect
from database.repository import GameRepository
from services.game import GameService
from services.levels import current_level
from services.models import GameState
from services.rules import (
    AIRCRAFT_TYPES,
    FUEL_TYPES,
    WEATHER_EFFECTS,
    distance_km,
    estimate_flight,
)

THIRD_PAGE_ROOT = Path(__file__).resolve().parent
FRONTEND_ROOT = THIRD_PAGE_ROOT.parent
FIRST_PAGE_ROOT = FRONTEND_ROOT / "first_page"
SECOND_PAGE_ROOT = FRONTEND_ROOT / "second_page"
app = Flask(__name__, static_folder=str(THIRD_PAGE_ROOT), static_url_path="/third_page")

repository = GameRepository()
game_service = GameService()


def json_payload() -> dict[str, Any]:
    payload = request.get_json(silent=True)
    if not isinstance(payload, dict):
        raise ValueError("Request body must be a JSON object.")
    return payload


def required_text(payload: dict[str, Any], key: str) -> str:
    value = payload.get(key)
    if not isinstance(value, str) or not value.strip():
        raise ValueError(f"{key.replace('_', ' ').capitalize()} is required.")
    return value.strip()


def get_state(save_name: str) -> GameState:
    return repository.load_game(save_name)


def status_payload(state: GameState) -> dict[str, Any]:
    level = current_level(state)
    return {
        "state": state.to_dict(),
        "level": asdict(level),
        "unlocks": {
            "biofuel": state.level >= 4,
            "upgrades": state.level >= 5,
        },
        "aircraft": {
            name: {"cost": details["cost"], "installed": name == state.aircraft_type}
            for name, details in AIRCRAFT_TYPES.items()
        },
    }


def available_airports() -> list[dict[str, Any]]:
    return repository.get_airports()


def airport_payload(airport: dict[str, Any]) -> dict[str, Any]:
    result = dict(airport)
    for coordinate in ("latitude_deg", "longitude_deg"):
        if result.get(coordinate) is not None:
            result[coordinate] = float(result[coordinate])
    return result


def nearest_destinations(
    state: GameState,
    airports: list[dict[str, Any]],
) -> list[dict[str, Any]]:
    origin = next((airport for airport in airports if airport["ident"] == state.current_airport), None)
    if origin is None:
        raise LookupError(f"Current airport {state.current_airport} is not available.")

    destinations = []
    for airport in airports:
        if airport["ident"] == state.current_airport:
            continue
        route_distance = distance_km(
            float(origin["latitude_deg"]),
            float(origin["longitude_deg"]),
            float(airport["latitude_deg"]),
            float(airport["longitude_deg"]),
        )
        if route_distance > 0:
            destinations.append({
                **airport_payload(airport),
                "distance_km": route_distance,
            })
    return sorted(destinations, key=lambda airport: airport["distance_km"])[:12]


def flight_estimate(
    state: GameState,
    payload: dict[str, Any],
) -> tuple[dict[str, Any], Any]:
    destinations = nearest_destinations(state, available_airports())
    destination_ident = required_text(payload, "destination")
    destination = next(
        (airport for airport in destinations if airport["ident"] == destination_ident),
        None,
    )
    if destination is None:
        raise ValueError("Choose one of the listed destination airports.")

    passengers = payload.get("passengers")
    if isinstance(passengers, bool) or not isinstance(passengers, int):
        raise ValueError("Passengers must be a whole number.")

    cargo = payload.get("cargo_kg")
    if isinstance(cargo, bool) or not isinstance(cargo, (int, float)) or not isfinite(cargo):
        raise ValueError("Cargo must be a valid number.")
    cargo = float(cargo)

    fuel_type = payload.get("fuel_type", "standard")
    if not isinstance(fuel_type, str) or fuel_type not in FUEL_TYPES:
        raise ValueError("Choose a valid fuel type.")
    if fuel_type == "biofuel" and state.level < 4:
        raise ValueError("That fuel type is not available at this level.")

    if state.level >= 4:
        weather = payload.get("weather")
        if weather is None:
            weather = random.choice(list(WEATHER_EFFECTS))
        if not isinstance(weather, str) or weather not in WEATHER_EFFECTS:
            raise ValueError("Choose a valid weather condition.")
    else:
        weather = "Normal"

    remaining_budget = max(0.0, state.co2_budget_kg - state.total_co2_kg)
    estimate = estimate_flight(
        distance=destination["distance_km"],
        passengers=passengers,
        cargo_kg=cargo,
        weather=weather,
        fuel_type=fuel_type,
        aircraft_type=state.aircraft_type,
        co2_budget_remaining=remaining_budget,
    )
    return destination, estimate


@app.errorhandler(ValueError)
def invalid_request(error: ValueError):
    return jsonify({"error": str(error)}), 400


@app.errorhandler(LookupError)
def missing_game_resource(error: LookupError):
    return jsonify({"error": str(error)}), 404


@app.get("/")
def index():
    return redirect("/first_page/")


@app.get("/first_page/")
def first_page():
    return send_from_directory(FIRST_PAGE_ROOT, "intro.html")


@app.get("/first_page/<path:filename>")
def first_page_file(filename: str):
    return send_from_directory(FIRST_PAGE_ROOT, filename)


@app.get("/second_page")
def second_page_redirect():
    return redirect("/second_page/")


@app.get("/second_page/")
def second_page():
    return send_from_directory(SECOND_PAGE_ROOT, "index.html")


@app.get("/second_page/<path:filename>")
def second_page_file(filename: str):
    return send_from_directory(SECOND_PAGE_ROOT, filename)


@app.get("/css/<path:filename>")
def second_page_css(filename: str):
    return send_from_directory(SECOND_PAGE_ROOT / "css", filename)


@app.get("/js/<path:filename>")
def second_page_js(filename: str):
    return send_from_directory(SECOND_PAGE_ROOT / "js", filename)


@app.get("/assets/<path:filename>")
def second_page_asset(filename: str):
    return send_from_directory(SECOND_PAGE_ROOT / "assets", filename)


@app.get("/third_page")
def third_page_redirect():
    return redirect("/third_page/")


@app.get("/third_page/")
def third_page():
    return send_from_directory(THIRD_PAGE_ROOT, "index.html")


@app.get("/api/airports")
def airports():
    allowed_types = {"large_airport", "medium_airport", "small_airport"}
    types = [
        item
        for item in request.args.get("types", "").split(",")
        if item in allowed_types
    ] or ["large_airport"]
    placeholders = ", ".join(["%s"] * len(types))
    sql = (
        "SELECT ident, name, municipality, iso_country, latitude_deg, longitude_deg "
        f"FROM airport WHERE type IN ({placeholders}) "
        "AND latitude_deg IS NOT NULL AND longitude_deg IS NOT NULL"
    )
    connection = connect()
    try:
        with connection.cursor() as cursor:
            cursor.execute(sql, types)
            rows = cursor.fetchall()
    finally:
        connection.close()
    return jsonify([airport_payload(row) for row in rows])


@app.get("/api/game/airports")
def game_airports():
    return jsonify([airport_payload(airport) for airport in available_airports()])


@app.get("/api/game/saves")
def game_saves():
    saves = repository.list_saves()
    for save in saves:
        saved_at = save.get("saved_at")
        if hasattr(saved_at, "isoformat"):
            save["saved_at"] = saved_at.isoformat()
    return jsonify(saves)


@app.post("/api/game/start")
def start_game():
    payload = json_payload()
    save_name = required_text(payload, "save_name")
    if len(save_name) > 40:
        raise ValueError("Save name must be 40 characters or fewer.")
    try:
        save_name.encode("latin1")
    except UnicodeEncodeError as error:
        raise ValueError("Save names must use characters supported by the database.") from error

    existing_names = {save["save_name"].lower() for save in repository.list_saves()}
    if save_name.lower() in existing_names:
        raise ValueError("A campaign with that save name already exists.")

    airport_ident = required_text(payload, "airport_ident")
    airport = next(
        (item for item in available_airports() if item["ident"] == airport_ident),
        None,
    )
    if airport is None:
        raise ValueError("Choose an available starting airport.")
    state = repository.create_game(save_name, airport["ident"])
    return jsonify(status_payload(state)), 201


@app.post("/api/game/load")
def load_game():
    state = get_state(required_text(json_payload(), "save_name"))
    return jsonify(status_payload(state))


@app.get("/api/game/<save_name>/status")
def game_status(save_name: str):
    return jsonify(status_payload(get_state(save_name)))


@app.get("/api/game/<save_name>/destinations")
def game_destinations(save_name: str):
    state = get_state(save_name)
    if state.campaign_complete:
        raise ValueError("This campaign is complete.")
    return jsonify(nearest_destinations(state, available_airports()))


@app.post("/api/game/<save_name>/estimate")
def estimate_route(save_name: str):
    state = get_state(save_name)
    if state.campaign_complete:
        raise ValueError("This campaign is complete.")
    destination, estimate = flight_estimate(state, json_payload())
    return jsonify({
        "destination": destination,
        "estimate": asdict(estimate),
        "fuel_available_litres": state.fuel_stock.get(estimate.fuel_type, 0.0),
        "can_fly": state.fuel_stock.get(estimate.fuel_type, 0.0) + 1e-9 >= estimate.fuel_litres,
    })


@app.post("/api/game/<save_name>/flight")
def complete_flight(save_name: str):
    state = get_state(save_name)
    if state.campaign_complete:
        raise ValueError("This campaign is complete.")
    destination, estimate = flight_estimate(state, json_payload())
    result = game_service.complete_flight(state, destination, estimate)
    repository.save_game(state)
    return jsonify({
        **status_payload(state),
        "level_result": result,
    })


@app.post("/api/game/<save_name>/fuel")
def purchase_fuel(save_name: str):
    state = get_state(save_name)
    if state.campaign_complete:
        raise ValueError("This campaign is complete.")
    payload = json_payload()
    fuel_type = payload.get("fuel_type", "standard")
    if not isinstance(fuel_type, str) or fuel_type not in FUEL_TYPES:
        raise ValueError("Choose a valid fuel type.")
    if fuel_type == "biofuel" and state.level < 4:
        raise ValueError("That fuel type is not available at this level.")
    litres = payload.get("litres")
    if isinstance(litres, bool) or not isinstance(litres, int):
        raise ValueError("Fuel quantity must be a whole number.")
    cost = game_service.purchase_fuel(state, fuel_type, litres)
    repository.save_game(state)
    return jsonify({
        **status_payload(state),
        "purchase": {"fuel_type": fuel_type, "litres": litres, "cost": cost},
    })


@app.post("/api/game/<save_name>/upgrade")
def upgrade_aircraft(save_name: str):
    state = get_state(save_name)
    if state.campaign_complete:
        raise ValueError("This campaign is complete.")
    if state.level < 5:
        raise ValueError("Aircraft upgrades unlock at level 5.")
    aircraft_type = required_text(json_payload(), "aircraft_type")
    cost = game_service.upgrade_aircraft(state, aircraft_type)
    repository.save_game(state)
    return jsonify({
        **status_payload(state),
        "upgrade": {"aircraft_type": aircraft_type, "cost": cost},
    })


@app.post("/api/game/<save_name>/save")
def save_game(save_name: str):
    state = get_state(save_name)
    repository.save_game(state)
    return jsonify(status_payload(state))


if __name__ == "__main__":
    app.run(host="127.0.0.1", port=5000, debug=False)
