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

Data jsou uložena v `./data/` (SQLite databáze, nahrané soubory, zálohy). Tento adresář **zálohuj** před každou aktualizací.

## Aktualizace

```bash
docker-compose pull
docker-compose up -d
```

## Logy

```bash
docker-compose logs -f app
```

---

## Zálohy

### Jak zálohy fungují

Aplikace automaticky zálohuje data do ZIP archivů v `./data/backups/` na serveru:

- **Při každém startu kontejneru** — pokud od poslední zálohy proběhly změny (nová vozidla, servisní záznamy, fotky), záloha se vytvoří ihned.
- **Automaticky 1. dne v měsíci ve 2:00** — opět jen pokud jsou novější data.
- Uchovává se posledních **6 záloh**, starší se automaticky mažou.

Zálohy jsou uloženy přímo na hostiteli (Docker volume `./data/backups/`), takže jsou dostupné i bez přístupu do kontejneru.

### Ruční záloha (dump) — stažení ZIP na lokální počítač

Zálohovací endpoint je z bezpečnostních důvodů přístupný **pouze z localhost** — musí se volat přes `docker exec`:

```bash
# 1. Zjisti název kontejneru
docker ps

# 2. Vytvoř zálohu a ulož ji do kontejneru
docker exec <název-kontejneru> wget -q -O /tmp/backup.zip http://localhost:3000/api/backup/dump

# 3. Zkopíruj zálohu z kontejneru na hostitelský počítač
docker cp <název-kontejneru>:/tmp/backup.zip ./backup.zip
```

Výsledkem je soubor `backup.zip` ve tvém aktuálním adresáři. Obsahuje:
```
backup_2026-02-25_143022.zip
├── database.sqlite       ← celá databáze
└── uploads/
    ├── abc123.webp       ← nahrané fotky
    └── def456.pdf        ← nahrané dokumenty
```

> **Tip:** Místo `<název-kontejneru>` lze použít i ID kontejneru z výpisu `docker ps`.
> Typický název je `vehicle-service-book-app-1`.

### Obnovení ze zálohy (restore)

> **Pozor:** Restore **přepíše veškerá aktuální data** v aplikaci. Ujisti se, že nahráváš správný soubor.

```bash
# 1. Zkopíruj záložní ZIP do kontejneru
docker cp ./backup.zip <název-kontejneru>:/tmp/backup.zip

# 2. Spusť obnovení (wget neumí multipart POST, proto se použije node)
docker exec <název-kontejneru> node -e "
  const http=require('http'),fs=require('fs');
  const b='FormBoundary7MA4YWxk';
  const data=fs.readFileSync('/tmp/backup.zip');
  const body=Buffer.concat([
    Buffer.from('--'+b+'\r\nContent-Disposition: form-data; name=\"file\"; filename=\"backup.zip\"\r\nContent-Type: application/zip\r\n\r\n'),
    data,
    Buffer.from('\r\n--'+b+'--\r\n')
  ]);
  const req=http.request({hostname:'localhost',port:3000,path:'/api/backup/restore',method:'POST',
    headers:{'Content-Type':'multipart/form-data; boundary='+b,'Content-Length':body.length}},
    res=>{let out='';res.on('data',c=>out+=c);res.on('end',()=>console.log(out))});
  req.write(body);req.end();
"
```

Při úspěchu dostaneš odpověď:
```json
{"success": true, "message": "Záloha obnovena"}
```

Po obnovení **není potřeba restartovat kontejner** — aplikace se sama znovu připojí k databázi.

### Migrace na jiný server

Postup pro přesun aplikace na nový server:

```bash
# === STARÝ SERVER ===

# 1. Stáhni zálohu
docker exec vehicle-service-book-app-1 wget -q -O /tmp/backup.zip http://localhost:3000/api/backup/dump
docker cp vehicle-service-book-app-1:/tmp/backup.zip ./backup.zip

# 2. Přesuň backup.zip na nový server (scp, USB, ...)
scp ./backup.zip user@novy-server:/home/user/


# === NOVÝ SERVER ===

# 3. Nastav aplikaci (docker-compose.yml, spusť)
docker-compose pull
docker-compose up -d

# 4. Nahraj zálohu
docker cp ./backup.zip vehicle-service-book-app-1:/tmp/backup.zip
docker exec vehicle-service-book-app-1 node -e "
  const http=require('http'),fs=require('fs');
  const b='FormBoundary7MA4YWxk';
  const data=fs.readFileSync('/tmp/backup.zip');
  const body=Buffer.concat([
    Buffer.from('--'+b+'\r\nContent-Disposition: form-data; name=\"file\"; filename=\"backup.zip\"\r\nContent-Type: application/zip\r\n\r\n'),
    data,
    Buffer.from('\r\n--'+b+'--\r\n')
  ]);
  const req=http.request({hostname:'localhost',port:3000,path:'/api/backup/restore',method:'POST',
    headers:{'Content-Type':'multipart/form-data; boundary='+b,'Content-Length':body.length}},
    res=>{let out='';res.on('data',c=>out+=c);res.on('end',()=>console.log(out))});
  req.write(body);req.end();
"
```

### Záloha přímo z filesystému (alternativa)

Pokud máš přímý přístup k adresáři `./data/` na hostiteli, můžeš zálohovat i ručně:

```bash
# Záloha
cp -r ./data ./data_backup_$(date +%Y%m%d)

# Obnovení (aplikace musí být zastavena!)
docker-compose down
rm -rf ./data
cp -r ./data_backup_20260225 ./data
docker-compose up -d
```

> Při tomto postupu je nutné aplikaci **zastavit** (`docker-compose down`) před kopírováním databáze, aby nedošlo k poškození SQLite souboru.
