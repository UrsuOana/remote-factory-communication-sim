FROM python:3.9-slim

# Instalăm dependențele
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# Copiem codul
COPY factory_sim.py .

# Copiem fișierul base64 al imaginii
COPY cat.b64 .

# Expunem portul pentru Flask/WebSockets
EXPOSE 5000

CMD ["python", "factory_sim.py"]
