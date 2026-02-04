# PRD: Aplikace pro vedení dokumentace vozidel

## 1. Přehled projektu

### 1.1 Účel
Webová aplikace pro správu dokumentace a servisních záznamů různých vozidel a strojů (auta, traktory, sekačky, zahradní technika). Aplikace běží v lokální síti bez nutnosti přihlašování.

### 1.2 Cílový uživatel
Vlastník/správce vozového parku, který potřebuje centrální místo pro uchovávání servisních záznamů, dokumentace a fotografií svých vozidel.

### 1.3 Klíčové požadavky
- Jednoduchý, intuitivní UX
- Přístup z více zařízení (hlavně mobilní telefony) v lokální síti
- Perzistence dat mezi zařízeními
- Snadné nasazení přes Docker Compose
- Žádné přihlašování ani autentifikace

## 2. Funkční požadavky

### 2.1 Správa vozidel

#### 2.1.1 Základní informace o vozidle
Každé vozidlo obsahuje:
- **Název** (povinné, unikátní identifikátor)
- **Fotografie** (možnost nahrát více fotografií vozidla)
- **Poznámky** (volný text pro jakékoliv dodatečné informace, parametry, specifikace)
- **Dokumenty** (možnost nahrát PDF soubory, manuály, návody)

#### 2.1.2 Operace s vozidly
- Vytvoření nového vozidla
- Editace existujícího vozidla
- Zobrazení detailu vozidla
- Smazání vozidla
- Vyhledávání vozidla podle názvu

### 2.2 Servisní záznamy

#### 2.2.1 Struktura servisního záznamu
Každý záznam obsahuje:
- **Datum** (kdy byl servis proveden)
- **Stav tachometru/motohodin** (číslo v km nebo mth)
- **Fotografie** (možnost nahrát více fotek stavu stroje)
- **Poznámka** (volný text s popisem práce, problémů, zjištění)
- **Seznam použitých dílů/materiálů** (strukturovaný seznam položek)

#### 2.2.2 Seznam použitých dílů
Každá položka v seznamu obsahuje:
- Název dílu/materiálu
- Množství (volitelné)
- Poznámka k položce (volitelné)

#### 2.2.3 Operace se servisními záznamy
- Vytvoření nového záznamu pro vozidlo
- Editace existujícího záznamu
- Zobrazení detailu záznamu
- Smazání záznamu
- Zobrazení historie všech záznamů pro vozidlo (řazeno od nejnovějších)

### 2.3 Správa souborů

#### 2.3.1 Podporované typy souborů
- **Obrázky**: JPEG, PNG, WebP
- **Dokumenty**: PDF

#### 2.3.2 Funkce
- Nahrání více souborů najednou (drag & drop nebo výběr)
- Zobrazení náhledů obrázků
- Zobrazení/stažení PDF dokumentů
- Smazání souboru

## 3. Nefunkční požadavky

### 3.1 Uživatelské rozhraní
- **Responzivní design**: Primárně optimalizováno pro mobilní zařízení, funkční i na desktopu
- **Moderní a čistý vzhled**: Minimalistický design bez zbytečných prvků
- **Intuitivní navigace**: Uživatel by měl najít jakoukoliv funkci do 3 kliknutí
- **Rychlé načítání**: Optimalizované obrázky, lazy loading

### 3.2 Technologie

#### 3.2.1 Frontend
- **Framework**: Next.js (React)
- **Styling**: TailwindCSS
- **Ikony**: Lucide React
- **Státní management**: React hooks (useState, useContext)

#### 3.2.2 Backend
- **Runtime**: Node.js
- **API**: Next.js API routes
- **Databáze**: SQLite s better-sqlite3
- **File storage**: Lokální souborový systém

#### 3.2.3 Nasazení
- **Kontejnerizace**: Docker
- **Orchestrace**: Docker Compose
- **Perzistence dat**: Docker volumes pro databázi a nahrané soubory

### 3.3 Výkon a škálovatelnost
- Podpora až 50 vozidel
- Podpora až 500 servisních záznamů celkem
- Velikost nahraných souborů: max 10 MB na soubor
- Souběžný přístup: 5 zařízení současně

### 3.4 Bezpečnost
- **Síťový přístup**: Pouze lokální síť (bez externí expozice)
- **Autentifikace**: Není požadována
- **Validace vstupů**: Základní validace na straně serveru i klienta
- **File upload**: Validace typů a velikostí souborů

## 4. Struktura dat

### 4.1 Databázové schéma

```sql
-- Tabulka vozidel
CREATE TABLE vehicles (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL UNIQUE,
  notes TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Tabulka servisních záznamů
CREATE TABLE service_records (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  vehicle_id INTEGER NOT NULL,
  date DATE NOT NULL,
  odometer INTEGER, -- km nebo motohodiny
  notes TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (vehicle_id) REFERENCES vehicles(id) ON DELETE CASCADE
);

-- Tabulka použitých dílů v servisním záznamu
CREATE TABLE service_parts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  service_record_id INTEGER NOT NULL,
  name TEXT NOT NULL,
  quantity TEXT,
  notes TEXT,
  FOREIGN KEY (service_record_id) REFERENCES service_records(id) ON DELETE CASCADE
);

-- Tabulka souborů (fotky + PDF)
CREATE TABLE files (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  filename TEXT NOT NULL,
  original_name TEXT NOT NULL,
  mime_type TEXT NOT NULL,
  size INTEGER NOT NULL,
  entity_type TEXT NOT NULL, -- 'vehicle' nebo 'service_record'
  entity_id INTEGER NOT NULL,
  file_category TEXT, -- 'photo', 'document'
  uploaded_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_files_entity ON files(entity_type, entity_id);
```

## 5. Uživatelská rozhraní (wireframes/popis)

### 5.1 Hlavní stránka (Seznam vozidel)
- **Header**: Logo/název aplikace + tlačítko "Přidat vozidlo"
- **Vyhledávání**: Input pole pro filtrování vozidel podle názvu
- **Seznam vozidel**: Grid/list karet s:
  - Hlavní fotkou vozidla (nebo placeholder)
  - Názvem vozidla
  - Počtem servisních záznamů
  - Kliknutím na kartu → Detail vozidla

### 5.2 Detail vozidla
- **Header**: Název vozidla + tlačítka "Upravit", "Smazat", "Zpět"
- **Sekce: Základní informace**
  - Galerie fotografií (horizontální scroll)
  - Poznámky (zobrazení/editace)
- **Sekce: Dokumenty**
  - Seznam PDF dokumentů ke stažení/zobrazení
  - Tlačítko "Nahrát dokumenty"
- **Sekce: Servisní záznamy**
  - Tlačítko "Přidat servisní záznam"
  - Timeline/seznam záznamů (od nejnovějšího):
    - Datum
    - Stav tachometru
    - Krátký náhled poznámky
    - Počet fotografií a dílů
    - Kliknutím → Detail záznamu

### 5.3 Formulář vozidla (Přidat/Upravit)
- Pole pro název (povinné)
- Upload fotografií (drag & drop nebo tlačítko)
- Textarea pro poznámky
- Upload dokumentů PDF
- Tlačítka "Uložit" a "Zrušit"

### 5.4 Detail servisního záznamu
- **Header**: Datum + tlačítka "Upravit", "Smazat", "Zpět"
- **Informace**:
  - Datum
  - Stav tachometru/motohodin
  - Poznámky
- **Galerie fotografií** (grid, možnost zvětšení)
- **Seznam použitých dílů** (tabulka):
  - Název dílu
  - Množství
  - Poznámka

### 5.5 Formulář servisního záznamu (Přidat/Upravit)
- Datepicker pro datum
- Input pro stav tachometru
- Textarea pro poznámky
- Upload fotografií
- **Dynamický seznam dílů**:
  - Možnost přidat řádek
  - Pole: název, množství, poznámka
  - Tlačítko "Odstranit řádek"
- Tlačítka "Uložit" a "Zrušit"

## 6. API Endpoints

### 6.1 Vozidla
- `GET /api/vehicles` - Seznam všech vozidel
- `GET /api/vehicles/:id` - Detail vozidla
- `POST /api/vehicles` - Vytvoření vozidla
- `PUT /api/vehicles/:id` - Aktualizace vozidla
- `DELETE /api/vehicles/:id` - Smazání vozidla

### 6.2 Servisní záznamy
- `GET /api/vehicles/:vehicleId/service-records` - Seznam záznamů pro vozidlo
- `GET /api/service-records/:id` - Detail záznamu
- `POST /api/vehicles/:vehicleId/service-records` - Vytvoření záznamu
- `PUT /api/service-records/:id` - Aktualizace záznamu
- `DELETE /api/service-records/:id` - Smazání záznamu

### 6.3 Soubory
- `POST /api/upload` - Nahrání souboru (multipart/form-data)
- `GET /api/files/:id` - Stažení souboru
- `DELETE /api/files/:id` - Smazání souboru

## 7. Docker nasazení

### 7.1 Struktura
```yaml
version: '3.8'

services:
  app:
    build: .
    ports:
      - "3000:3000"
    volumes:
      - ./data/db:/app/data/db          # SQLite databáze
      - ./data/uploads:/app/data/uploads # Nahrané soubory
    environment:
      - NODE_ENV=production
      - DATABASE_PATH=/app/data/db/database.sqlite
      - UPLOADS_PATH=/app/data/uploads
    restart: unless-stopped
```

### 7.2 Požadavky
- Data musí být perzistentní (volumes)
- Aplikace běží na portu 3000
- Jednoduchý příkaz: `docker-compose up -d`

## 8. Další poznámky

### 8.1 Co aplikace NEPOTŘEBUJE
- ❌ Autentifikaci a přihlašování
- ❌ Notifikace a připomínky
- ❌ Kategorizace vozidel
- ❌ Filtrování podle typu vozidla
- ❌ Více uživatelských účtů
- ❌ Vzdálený přístup mimo lokální síť

### 8.2 Nice-to-have (budoucí rozšíření)
- Export dat do CSV/PDF
- Import dat ze souboru
- Statistiky (počet servisů, náklady)
- Kalendářní zobrazení servisů
- PWA podpora (offline funkce)

### 8.3 Prioritizace
**Fáze 1 (MVP)**:
1. Správa vozidel (CRUD)
2. Servisní záznamy (CRUD)
3. Nahrávání a zobrazení fotografií
4. Základní UI pro mobil

**Fáze 2**:
1. Nahrávání PDF dokumentů
2. Seznam použitých dílů
3. Vylepšení UI
4. Docker Compose setup

## 9. Akceptační kritéria

### 9.1 Úspěšné dokončení znamená:
✅ Uživatel může přidat vozidlo s názvem a poznámkami  
✅ Uživatel může nahrát fotky vozidla  
✅ Uživatel může nahrát PDF dokumenty k vozidlu  
✅ Uživatel může vytvořit servisní záznam s datem, stavem a poznámkou  
✅ Uživatel může přidat fotky k servisnímu záznamu  
✅ Uživatel může přidat seznam použitých dílů k záznamu  
✅ Aplikace funguje na mobilním telefonu bez problémů  
✅ Data jsou sdílená mezi více zařízeními v lokální síti  
✅ Aplikace běží přes `docker-compose up -d`  
✅ Data přetrvají restart kontejneru  

---

**Verze**: 1.0  
**Datum vytvoření**: 2026-02-03  
**Připraveno pro**: Claude Code
