FROM python:3.13-slim

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PIP_NO_CACHE_DIR=1

WORKDIR /app

COPY requirements.txt requirements-dev.txt ./
RUN pip install -r requirements-dev.txt

COPY app ./app
COPY alembic.ini ./
COPY alembic ./alembic
# Scripts SQL de los datos iniciales (los carga la migración 0002).
COPY db ./db
COPY tests ./tests
COPY pytest.ini ./

RUN useradd --create-home --uid 1000 poketienda \
    && mkdir -p /app/media && chown poketienda /app/media
USER poketienda

EXPOSE 8000
# Primero aplica las migraciones pendientes (alembic upgrade head) y luego arranca la API.
CMD ["sh", "-c", "python -m app.migrar && exec uvicorn app.main:app --host 0.0.0.0 --port 8000"]
