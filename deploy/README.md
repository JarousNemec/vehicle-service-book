# Vehicle Service Book — nasazení

## Předpoklady

- Docker Engine 20.10+
- Docker Compose v2

Git ani zdrojový kód nejsou potřeba.

## Spuštění

```bash
# Stáhni image a spusť kontejner
docker-compose pull
docker-compose up -d
```

Aplikace poběží na `http://<server-ip>:3000`.

Data jsou uložena v `./data/` (SQLite databáze a nahrané soubory). Tento adresář **zálohuj** před každou aktualizací.

## Aktualizace

```bash
docker-compose pull
docker-compose up -d
```

## Logy

```bash
docker-compose logs -f app
```
