
"""Flask server and REST API for Sky Hooper."""

from __future__ import annotations

from pathlib import Path

from flask import Flask, jsonify, request, send_from_directory

from database import clear_saved_flight, load_saved_flight, save_flight
from game import create_new_session, resume_session, validate_saved_flight

ROOT_DIR = Path(__file__).resolve().parent.parent

app = Flask(__name__, static_folder=None)


@app.get("/")
def serve_index():
    return send_from_directory(ROOT_DIR, "index.html")


@app.get("/css/<path:filename>")
def serve_css(filename: str):
    return send_from_directory(ROOT_DIR / "css", filename)


@app.get("/js/<path:filename>")
def serve_js(filename: str):
    return send_from_directory(ROOT_DIR / "js", filename)


@app.get("/assets/<path:filename>")
def serve_assets(filename: str):
    return send_from_directory(ROOT_DIR / "assets", filename)


@app.get("/api/health")
def health_check():
    return jsonify({"status": "ok", "service": "sky-hooper-backend"})


@app.get("/api/save")
def get_saved_flight():
    flight = load_saved_flight()
    if flight is None:
        return jsonify({"saved": False, "flight": None}), 200
    return jsonify({"saved": True, "flight": flight}), 200


@app.post("/api/save")
def post_saved_flight():
    payload = request.get_json(silent=True)
    ok, result = validate_saved_flight(payload)
    if not ok:
        return jsonify({"saved": False, "error": result}), 400

    saved = save_flight(result)  # type: ignore[arg-type]
    return jsonify({"saved": True, "flight": saved}), 200


@app.delete("/api/save")
def delete_saved_flight():
    clear_saved_flight()
    return jsonify({"cleared": True}), 200


@app.post("/api/session/start")
def start_session():
    return jsonify(create_new_session()), 200


@app.post("/api/session/continue")
def continue_session():
    return jsonify(resume_session(load_saved_flight())), 200


if __name__ == "__main__":
    app.run(host="0.0.0.0", port=5000, debug=True)
