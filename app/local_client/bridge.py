import os
import json
import time
import threading
import paho.mqtt.client as mqtt
from flask import Flask, request, jsonify
from flask_cors import CORS
import websocket
from dotenv import load_dotenv

# --------------------------
# LOAD ENV
# --------------------------
load_dotenv()  # loads .env from current working dir

# --------------------------
# CONFIG
# --------------------------
EC2_IP = os.getenv("MQTT_BROKER_IP", "127.0.0.1")
MQTT_PORT = int(os.getenv("MQTT_PORT", "1883"))
WS_PORT = int(os.getenv("API_PORT", "5000"))

# --------------------------
# FLASK SETUP
# --------------------------
app = Flask(__name__)
CORS(app)

# --------------------------
# MQTT SETUP
# --------------------------
mqtt_client = mqtt.Client()
latest_telemetry = {"temp": None, "status": None}


def on_telemetry(client, userdata, msg):
    global latest_telemetry
    try:
        payload = json.loads(msg.payload.decode())
        latest_telemetry = payload
        print(f"[MQTT] Telemetry: {payload}")
    except Exception as e:
        print(f"[MQTT] Failed parsing telemetry: {e}")


def connect_mqtt():
    while True:
        try:
            mqtt_client.connect(EC2_IP, MQTT_PORT)
            mqtt_client.loop_start()
            mqtt_client.subscribe("fabrica/date")
            mqtt_client.on_message = on_telemetry
            print(f"[MQTT] Connected to {EC2_IP}:{MQTT_PORT}")
            break
        except Exception as e:
            print(f"[MQTT] Connection failed, retrying: {e}")
            time.sleep(2)


connect_mqtt()

# --------------------------
# WEBSOCKET SETUP
# --------------------------
latest_image = None


def ws_listener():
    global latest_image
    while True:
        try:
            ws = websocket.WebSocket()
            ws.connect(f"ws://{EC2_IP}:{WS_PORT}/ws-image")
            print(f"[WS] Connected to ws://{EC2_IP}:{WS_PORT}/ws-image")
            while True:
                msg = ws.recv()
                data = json.loads(msg)
                latest_image = data["image"]
                print(f"[WS] Image received, status: {data['status']}")
        except Exception as e:
            print(f"[WS] Connection failed, retrying in 3s: {e}")
            time.sleep(3)


threading.Thread(target=ws_listener, daemon=True).start()


# --------------------------
# FLASK ROUTES
# --------------------------
@app.route("/control", methods=["POST"])
def trimite_comanda():
    data = request.json
    cmd = data.get("comanda")
    if not cmd:
        return jsonify({"status": "error", "message": "Missing 'comanda'"}), 400
    try:
        mqtt_client.publish("fabrica/control", cmd)
        print(f"[MQTT] Published command: {cmd}")
        return jsonify({"status": "sent", "command": cmd})
    except Exception as e:
        return jsonify({"status": "error", "message": str(e)}), 500


@app.route("/telemetry", methods=["GET"])
def get_telemetry():
    return jsonify(latest_telemetry)


@app.route("/latest-image", methods=["GET"])
def get_image():
    return jsonify({"image": latest_image})


@app.route("/image", methods=["GET"])
def alias_image():
    return jsonify({"image": latest_image})


@app.route("/health", methods=["GET"])
def health():
    return jsonify({"status": "ok"}), 200


# --------------------------
# MAIN
# --------------------------
if __name__ == "__main__":
    print("[INFO] Starting local factory PoC...")
    app.run(host="0.0.0.0", port=4000)
