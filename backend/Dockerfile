# Build from repository root:
#   docker build -f backend/Dockerfile -t ce-pocket-api .
FROM python:3.12-slim

WORKDIR /workspace

ENV SERVE_FRONTEND=0 \
    ALLOWED_ORIGINS=* \
    PYTHONUNBUFFERED=1 \
    PYTHONPATH=/workspace/engine:/workspace/backend

COPY engine/requirements.txt ./engine/requirements.txt
COPY backend/requirements.txt ./backend/requirements.txt
RUN pip install --no-cache-dir -r engine/requirements.txt -r backend/requirements.txt

COPY engine/ce_engine ./engine/ce_engine
COPY engine/data ./engine/data
COPY backend/app ./backend/app

EXPOSE 8000

CMD ["uvicorn", "app.main:app", "--app-dir", "backend", "--host", "0.0.0.0", "--port", "8000"]
