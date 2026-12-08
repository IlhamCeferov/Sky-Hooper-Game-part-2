"""Мінімальний Flask-API для карти: віддає аеропорти з MariaDB і саму сторінку.

Запуск:  python -m pip install flask
         python api.py   ->  http://localhost:5000
Структура:  <корінь проєкту>/api.py  +  <корінь>/web/{index.html,style.css,script.js,land-mask.js}
"""
from flask import Flask, jsonify, request

from database.connection import connect
app = Flask(__name__, static_folder=".", static_url_path="")

# Для карти беремо лише великі/середні аеропорти, інакше в БД їх десятки тисяч.
DEFAULT_TYPES = ("large_airport",)
ALLOWED_TYPES = {"large_airport", "medium_airport", "small_airport"}


@app.get("/")
def index():
    return app.send_static_file("index.html")


@app.get("/api/airports")
def airports():
    types = [t for t in request.args.get("types", "").split(",") if t in ALLOWED_TYPES] or list(DEFAULT_TYPES)
    placeholders = ", ".join(["%s"] * len(types))
    sql = (
        "SELECT ident, name, municipality, iso_country, latitude_deg, longitude_deg "
        f"FROM airport WHERE type IN ({placeholders}) "
        "AND latitude_deg IS NOT NULL AND longitude_deg IS NOT NULL"
    )
    conn = connect()
    try:
        with conn.cursor() as cur:
            cur.execute(sql, types)
            rows = cur.fetchall()
    finally:
        conn.close()
    return jsonify(rows)


if __name__ == "__main__":
    app.run(debug=True)