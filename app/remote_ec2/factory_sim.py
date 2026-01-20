import time, json, base64, paho.mqtt.client as mqtt
from flask import Flask, jsonify
from flask_sock import Sock
import threading
import os

app = Flask(__name__)
sock = Sock(app)
status_fabrica = "FUNCTIONAL"

# --- Citeste imaginea din fisier ---
image_file_path = os.path.join(os.path.dirname(__file__), "cat.b64")
if os.path.exists(image_file_path):
    with open(image_file_path, "r") as f:
        initial_image_b64 = f.read().strip()
else:
    # fallback imagine neagra
    initial_image_b64 = "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII="


# --- Configurare MQTT ---
def on_message(client, userdata, msg):
    global status_fabrica
    comanda = msg.payload.decode()
    print(f"Comanda primita de la centru: {comanda}")
    status_fabrica = comanda


mqtt_client = mqtt.Client()
mqtt_client.on_message = on_message
mqtt_client.connect("mqtt", 1883, 60)  # docker-compose service name mqtt
mqtt_client.subscribe("fabrica/control")
mqtt_client.loop_start()


# --- WebSocket pentru imagine ---
@sock.route("/ws-image")
def stream_image(ws):
    while True:
        ws.send(json.dumps({"image": initial_image_b64, "status": status_fabrica}))
        time.sleep(3)


# --- Endpoint HTTP pentru imagine ---
@app.route("/image")
def get_image():
    return jsonify({"image": initial_image_b64, "status": status_fabrica})


# --- Endpoint HTTP pentru telemetrie ---
telemetry_data = {"temp": 20, "status": status_fabrica}


@app.route("/telemetry")
def get_telemetry():
    return jsonify({"temperatura": telemetry_data["temp"], "status": telemetry_data["status"]})


# --- Thread pentru telemetrie si MQTT ---
def telemetrie():
    temp = 20
    while True:
        if status_fabrica != "STOP":
            temp = (temp + 1) % 50
        telemetry_data["temp"] = temp
        telemetry_data["status"] = status_fabrica
        mqtt_client.publish("fabrica/date", json.dumps({"temp": temp, "status": status_fabrica}))
        time.sleep(2)


if __name__ == "__main__":
    threading.Thread(target=telemetrie, daemon=True).start()
    app.run(host="0.0.0.0", port=5000)
