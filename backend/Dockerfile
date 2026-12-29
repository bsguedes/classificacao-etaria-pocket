FROM python:3.12-slim

WORKDIR /app

ENV SERVE_FRONTEND=0 \
    ALLOWED_ORIGINS=* \
    PYTHONUNBUFFERED=1

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY app ./app
COPY data ./data

EXPOSE 8000

CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]
