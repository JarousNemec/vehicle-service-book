# Deployment Guide — Vehicle Service Book

Tento průvodce je rozdělen do dvou částí:

- **Část A — Operátor**: nasazení hotového image z Docker Hub (bez Gitu a zdrojového kódu)
- **Část B — Developer**: build image a push na Docker Hub

---

## Část A — Operátor (nasazení z Docker Hub)

### Předpoklady

- Docker Engine 20.10+
- Docker Compose v2 (`docker compose` nebo `docker-compose`)

Git ani zdrojový kód nejsou potřeba.

### 1. Získej konfiguraci

Zkopíruj složku `deploy/` ze zdrojového repozitáře na server (nebo si ji vyžádej od developera). Obsahuje jediný soubor `docker-compose.yml`.

Alternativně stáhni jen ten soubor přímo:

```bash
mkdir vehicle-service-book && cd vehicle-service-book
# zkopíruj nebo vytvoř docker-compose.yml dle obsahu deploy/docker-compose.yml
```

### 2. Uprav image name

Otevři `docker-compose.yml` a nahraď placeholder skutečným image name, který ti poskytl developer:

```yaml
image: your-dockerhub-username/vehicle-service-book:latest
```

### 3. Spusť aplikaci

```bash
docker-compose pull
docker-compose up -d
```

První spuštění stáhne image. Databáze se inicializuje automaticky při startu.

### 4. Přístup

```
http://<server-ip>:3000
```

Aplikace nemá autentizaci — je určena pro lokální síť.

### 5. Perzistence dat

Veškerá data jsou v bind-mounted adresářích, které se vytvoří automaticky:

| Host path | Container path | Obsah |
|-----------|---------------|-------|
| `./data/db/` | `/app/data/db/` | SQLite databáze (`database.sqlite`) |
| `./data/uploads/` | `/app/data/uploads/` | Fotografie a PDF dokumenty |

**Zálohuj `./data/` před každou aktualizací.**

### 6. Aktualizace

```bash
docker-compose pull
docker-compose up -d
```

`up -d` nahradí běžící kontejner novou verzí image. Data v `./data/` zůstávají nedotčena.

### 7. Logy a troubleshooting

**Sledování logů:**

```bash
docker-compose logs -f app
```

**Restart aplikace:**

```bash
docker-compose restart app
```

**Zastavení:**

```bash
docker-compose down
```

> `docker-compose down` **nesmaže** `./data/`. Data jsou v bezpečí.

**Časté problémy:**

| Příznak | Pravděpodobná příčina | Řešení |
|---------|----------------------|--------|
| Kontejner se okamžitě zastaví | Port 3000 je obsazený | Zkontroluj `docker-compose logs app`; uvolni port |
| `EACCES` na `./data/` | Práva na host adresáři | `chmod -R 777 ./data` nebo slaď UID s 1000 |
| Chyby databáze při startu | Poškozený SQLite soubor | Zastav app, smaž `./data/db/database.sqlite`, restartuj |
| Nahrané soubory se nezachovají | Volume není namountovaný | Ověř, že `./data/uploads/` existuje a je zapisovatelný |

---

## Část B — Developer (build + push)

### Předpoklady

- Docker Engine 20.10+
- Git
- Účet na Docker Hub

### 1. Naklonuj repozitář

```bash
git clone <repository-url> vehicle-service-book
cd vehicle-service-book
```

### 2. Nastav Docker Hub username

Na dvou místech nahraď placeholder `your-dockerhub-username` svým skutečným Docker Hub username:

- `scripts/build-push.sh` — proměnná `IMAGE`
- `deploy/docker-compose.yml` — klíč `image`

### 3. Build a push

```bash
chmod +x scripts/build-push.sh
./scripts/build-push.sh
```

Script buildí image a pushne ho jako `:latest` na Docker Hub. Alternativně lze předat image name přes env proměnnou:

```bash
IMAGE=mujusername/vehicle-service-book ./scripts/build-push.sh
```

### 4. Ruční alternativa (bez scriptu)

```bash
docker build -t your-dockerhub-username/vehicle-service-book:latest .
docker push your-dockerhub-username/vehicle-service-book:latest
```

### 5. Po pushnuti

Operátor na serveru spustí:

```bash
docker-compose pull
docker-compose up -d
```

A tím nasadí novou verzi.
