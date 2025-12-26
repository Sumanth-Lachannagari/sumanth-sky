from flask import Flask, jsonify, request
from flask_cors import CORS
import requests

app = Flask(__name__)
CORS(app)

# -------- COMMON INDIA + GLOBAL ALIASES (LIMITED) --------
ALIASES = {
    "banglore": "Bangalore",
    "bengaluru": "Bangalore",
    "vizag": "Visakhapatnam",
    "secunderabad": "Hyderabad",
    "mysore": "Mysuru",
    "trivandrum": "Thiruvananthapuram",
    "calicut": "Kozhikode",
    "cochin": "Kochi",
    "baroda": "Vadodara",
    "cuddapah": "Kadapa",
    "rajahmundry": "Rajamahendravaram",
    "rajmundry": "Rajamahendravaram",
    "trichy": "Tiruchirappalli",
    "bellary": "Ballari",
    "hubli": "Hubballi"
}

def normalize_city(city):
    c = city.lower().strip()
    return ALIASES.get(c, city)

@app.route("/weather")
def weather():
    raw_city = request.args.get("city", "").strip()
    if not raw_city:
        return jsonify({"error": "City required"})

    # Only city name if user typed commas
    city_only = raw_city.split(",")[0].strip()
    city = normalize_city(city_only)

    # ---------- GEO SEARCH (WIDE & SAFE) ----------
    geo = requests.get(
        "https://geocoding-api.open-meteo.com/v1/search",
        params={
            "name": city,
            "count": 30,          # 🔥 wide coverage for India
            "language": "en"
        },
        timeout=6
    ).json()

    if "results" not in geo or len(geo["results"]) == 0:
        return jsonify({"error": "City not found"})

    results = geo["results"]

    place = None

    # 1️⃣ Andhra Pradesh priority
    for r in results:
        if r.get("country") == "India" and r.get("admin1") == "Andhra Pradesh":
            place = r
            break

    # 2️⃣ Any India city
    if not place:
        for r in results:
            if r.get("country") == "India":
                place = r
                break

    # 3️⃣ Fallback – first available result
    if not place:
        place = results[0]

    lat = place["latitude"]
    lon = place["longitude"]
    name = place["name"]
    state = place.get("admin1", "")
    country = place.get("country", "")

    # ---------- WEATHER ----------
    w = requests.get(
        "https://api.open-meteo.com/v1/forecast",
        params={
            "latitude": lat,
            "longitude": lon,
            "current_weather": True,
            "hourly": "temperature_2m",
            "daily": "temperature_2m_max,temperature_2m_min,precipitation_sum,sunrise,sunset",
            "timezone": "auto"
        },
        timeout=6
    ).json()

    return jsonify({
        "city": f"{name}, {state}, {country}".strip(", "),
        "current": w["current_weather"],
        "hourly": w["hourly"]["temperature_2m"][:24],
        "daily": w["daily"]
    })

if __name__ == "__main__":
    app.run(debug=True)
