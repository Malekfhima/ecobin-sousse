FROM python:3.13-slim
WORKDIR /srv
# libgomp : calcul parallele de XGBoost et scikit-learn
RUN apt-get update && apt-get install -y --no-install-recommends libgomp1 && rm -rf /var/lib/apt/lists/*
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY app ./app
RUN useradd --no-create-home ai && mkdir /models && chown ai /models
ENV MODELS_DIR=/models PYTHONUNBUFFERED=1
USER ai
EXPOSE 8100
HEALTHCHECK --interval=30s --start-period=20s CMD ["python", "-c", "import urllib.request as u; u.urlopen('http://localhost:8100/health', timeout=3)"]
CMD ["uvicorn", "--factory", "app.main:create_app", "--host", "0.0.0.0", "--port", "8100"]
