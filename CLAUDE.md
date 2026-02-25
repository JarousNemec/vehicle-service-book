# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

Vehicle Service Book (Kniha vozidel) - A **complete and fully functional** web application for managing vehicle documentation and service records. Built for local network access without authentication. Users can manage multiple vehicles (cars, tractors, mowers, garden equipment), track service records with photos and parts lists, and upload documentation.

**Status:** ✅ **Production Ready** - All features implemented and tested.

**Tech Stack:**
- Frontend: Next.js 16 (React) with SCSS Modules and Lucide React icons
- Backend: Next.js API routes with SQLite (better-sqlite3)
- File Storage: Local filesystem
- Deployment: Docker Compose with persistent volumes
- Styling: SCSS with BEM naming convention

**Language:** Czech UI (all labels, messages, and content in Czech)

## Development Commands

**DŮLEŽITÉ: Aplikaci vždy spouštěj přes dev Docker Compose (`docker-compose.yml` v kořeni projektu), ne přes `npm run dev`.**

**Spuštění pro vývoj (dev Docker Compose):**
```bash
# Kořen projektu
docker-compose up -d           # Spustit (builduje lokálně ze zdrojů)
docker-compose logs -f app     # Sledovat logy
docker-compose down            # Zastavit
docker-compose up -d --build   # Rebuild a spustit po změnách
```

**Build a push image na Docker Hub:**
```bash
bash scripts/build-push.sh     # Build + push jardathedev/vehicle-service-book:latest
```

**Deploy (produkční Docker Compose z Docker Hub image):**
```bash
# Adresář deploy/
cd deploy
docker-compose up -d
docker-compose logs -f app
docker-compose down
```

**Dva Docker Compose soubory:**
- `docker-compose.yml` (kořen) — **DEV**: builduje image lokálně ze zdrojového kódu
- `deploy/docker-compose.yml` — **PROD**: stahuje hotový image `jardathedev/vehicle-service-book:latest` z Docker Hub

**Database & Storage:**
The SQLite database and uploaded files are persisted in Docker volumes:
- Database: `./data/db/database.sqlite`
- Uploads: `./data/uploads/`
- Backups: `./data/backups/` (auto-generated ZIP archives)

These directories are automatically created and persisted across container restarts. The database is automatically initialized on first run.

## Architecture

### Core Entities

**Vehicles** (`vehicles` table)
- Basic info: name (unique), notes, odometer_type ('km' | 'mth'), cover_photo_id (nullable FK to files)
- Has many: service records, photos, PDF documents

**Service Records** (`service_records` table)
- Belongs to: one vehicle
- Fields: date, odometer (km or motor hours), notes
- Has many: photos, service parts

**Service Parts** (`service_parts` table)
- Belongs to: one service record
- Fields: name, quantity, notes

**Backup System**
- Automatic monthly backups on the 1st of each month at 02:00 (node-cron)
- On startup: immediately checks if DB has changes newer than last backup; if yes, creates backup
- Backups stored in `data/backups/` as ZIP archives (`backup_YYYY-MM-DD_HHMMSS.zip`)
- Last backup timestamp tracked in `data/backups/.last_backup`
- Max 6 backups kept; older ones are auto-deleted (`cleanOldBackups(6)`)
- Backup ZIP contains: `database.sqlite` + `uploads/` directory contents
- Dump/restore endpoints accessible only from `127.0.0.1`/`::1` (must use `docker exec wget`)

**Odometer Readings** (`odometer_readings` table)
- Belongs to: one vehicle
- Fields: date, value (integer), notes (nullable)
- Purpose: standalone odometer snapshots separate from service records
- Used together with service record odometer values to build the tachometer chart

**Files** (`files` table)
- Polymorphic: linked to vehicles or service records via `entity_type` and `entity_id`
- Categories: 'photo' (JPEG, PNG, WebP) or 'document' (PDF)
- Stored with unique filename on filesystem

### Key Design Decisions

**No Authentication**: Application runs on local network with no login required.

**Cascade Deletes**: Database uses ON DELETE CASCADE. When a vehicle is deleted, all related service records, parts, and file references are automatically removed. Files on filesystem are also cleaned up by API.

**File Naming**: Uploaded files get UUID-based unique filenames to prevent conflicts. Original names are stored in database for display.

**Mobile-First UI**: Primary use case is mobile phones on local network. Desktop is secondary.

## Database Schema

Tables are automatically created by initialization script (`lib/db/init.ts`).

**Tables:**

1. **vehicles**
   - id (PK), name (UNIQUE), notes, odometer_type ('km' | 'mth', default 'km'), cover_photo_id INTEGER (nullable, soft FK to files.id), created_at, updated_at

2. **service_records**
   - id (PK), vehicle_id (FK), date, odometer, notes, created_at, updated_at

3. **service_parts**
   - id (PK), service_record_id (FK), name, quantity, notes

4. **files**
   - id (PK), filename, original_name, mime_type, size
   - entity_type ('vehicle' | 'service_record'), entity_id
   - file_category ('photo' | 'document'), uploaded_at

**Key relationships:**
- `service_records.vehicle_id` → `vehicles.id` (ON DELETE CASCADE)
- `service_parts.service_record_id` → `service_records.id` (ON DELETE CASCADE)
- `files.entity_type` + `files.entity_id` → polymorphic link

**Indexes:** `idx_files_entity` on `files(entity_type, entity_id)`

**Triggers:** `update_vehicles_timestamp`, `update_service_records_timestamp` — auto-update `updated_at`

**Migrations:**
- `lib/db/migrations/001_add_odometer_type.ts` — adds `odometer_type`, runs automatically on startup, idempotent
- `lib/db/migrations/002_add_cover_photo_id.ts` — adds `cover_photo_id`, runs automatically on startup, idempotent
- `lib/db/migrations/003_add_odometer_readings.ts` — creates `odometer_readings` table, runs automatically on startup, idempotent

## API Routes Structure

**Vehicles:**
- `GET /api/vehicles` - List all vehicles with counts and `cover_photo` (resolved: manual pick or latest photo)
- `GET /api/vehicles/:id` - Get one with photos, documents, and service records
- `POST /api/vehicles` - Create (body: name, notes, odometer_type)
- `PUT /api/vehicles/:id` - Update
- `DELETE /api/vehicles/:id` - Delete with cascade
- `PUT /api/vehicles/:id/cover-photo` - Set/clear cover photo (body: `{ file_id: number | null }`); validates file belongs to vehicle and is a photo

**Service Records:**
- `GET /api/vehicles/:vehicleId/service-records` - List for vehicle
- `GET /api/service-records/:id` - Get one with parts, photos, and vehicle
- `POST /api/vehicles/:vehicleId/service-records` - Create
- `PUT /api/service-records/:id` - Update
- `DELETE /api/service-records/:id` - Delete with cascade (includes parts)

**Service Parts:**
- `POST /api/service-records/:id/parts` - Create part (body: name, quantity, notes)
- `PUT /api/service-parts/:id` - Update part
- `DELETE /api/service-parts/:id` - Delete part

**Odometer Readings:**
- `GET /api/vehicles/:vehicleId/odometer-readings` - List readings for vehicle (sorted desc by date)
- `POST /api/vehicles/:vehicleId/odometer-readings` - Create reading (body: date, value, notes?)
- `PUT /api/odometer-readings/:id` - Update reading
- `DELETE /api/odometer-readings/:id` - Delete reading

**Files:**
- `POST /api/upload` - Upload file (multipart/form-data: file, entity_type, entity_id, file_category)
  - Photos max 50 MB, Documents max 250 MB; JPEG/PNG/WebP or PDF only
- `GET /api/files/:id` - Serve file
- `DELETE /api/files/:id` - Delete file record and filesystem entry

**Backup (localhost only — must call via `docker exec wget`):**
- `GET /api/backup/dump` - Download ZIP of full backup (database + uploads)
- `POST /api/backup/restore` - Restore from ZIP (multipart/form-data field `file`); closes DB, overwrites files, re-initializes DB

## Utility Functions

**File Operations:**
- `lib/utils/api-file-upload.ts` — `uploadFile()`, `uploadMultipleFiles()`, `uploadMixedFiles()`
- `lib/utils/api-file-delete.ts` — `deleteFile({ fileId, onSuccess, showToast, successMessage })`
- `lib/utils/format-file-size.ts` — `formatFileSize(bytes)`
- `lib/utils/file-upload.ts` — `generateUniqueFilename()`, `validateFileSize()`
- `lib/utils/image-compression.ts` — image compression utilities
- `lib/utils/date-format.ts` — date formatting utilities

**API Helpers:**
- `lib/utils/api-helpers.ts` — `parseIdParam()`, `notFoundResponse()`, `errorResponse()`

**Database Helpers:**
- `lib/db/db-helpers.ts` — `createUpdateBuilder()`, `addUpdateField()`, `executeUpdate()`
- `lib/db/vehicles.ts` — `getAllVehicles()` resolves `cover_photo` field; `setCoverPhoto(vehicleId, fileId | null)`
- `lib/db/odometer-readings.ts` — CRUD helpers for `odometer_readings` table

**Backup:**
- `lib/backup/backup.ts` — `createBackup()`, `createBackupBuffer()`, `restoreBackup(buffer)`, `shouldBackup()`, `cleanOldBackups(keep)`
- `lib/backup/scheduler.ts` — `startBackupScheduler()` — starts cron job + runs startup check
- `instrumentation.ts` — Next.js startup hook; calls `startBackupScheduler()` on Node.js runtime

## UI Structure

**Pages:**
- `/` - Vehicle list with search
- `/vehicles/new` - Create vehicle form
- `/vehicles/[id]` - Vehicle detail (tachometer chart + odometer readings, photos, docs, service history)
- `/vehicles/[id]/edit` - Edit vehicle form
- `/vehicles/[id]/service-records/new` - Create service record → redirects to vehicle profile on success
- `/service-records/[id]` - Service record detail
- `/service-records/[id]/edit` - Edit service record

**Components:**
- `VehicleCard` — vehicle card for list view
- `VehicleForm` — create/edit vehicle; props: `vehicle`, `vehicleId`, `onSuccess`, `existingPhotos`, `existingDocuments`, `onPhotoDelete`, `onDocumentDelete`
- `PhotoGallery` — grid gallery with modal zoom; shows first 6, "Zobrazit vše (N)" button if more; props: `onDelete` optional, `onSetCover?: (id) => void`, `coverPhotoId?: number | null`
- `PhotoThumbnail` — single photo tile; props: `onDelete?`, `onSetCover?`, `isCover?` — shows Star badge when cover, Star button on hover when not cover
- `DocumentList` — PDF list with download/delete; shows first 5, "Zobrazit vše (N)" button if more
- `ServiceRecordList` — timeline list of service records; shows first 3, "Zobrazit vše (N)" button if more
- `ServiceRecordForm` — create/edit service record with parts and photos; props: `vehicleId`, `vehicleName`, `record`, `onSuccess`, `odometerType`, `existingPhotos`, `onPhotoDelete`
- `OdometerChart` — line chart of odometer values over time (combines service record odometers + standalone readings); props: `points: OdometerChartPoint[]`, `odometerType`
- `OdometerReadingForm` — modal form for adding standalone odometer readings; props: `vehicleId`, `odometerType`, `isOpen`, `onClose`, `onCreated`
- `OdometerReadingList` — editable list of standalone readings, sorted desc; shows first 5, "Zobrazit vše (N)" button if more; props: `readings`, `odometerType`, `onDelete`, `onUpdate`
- `PartsListEditor` — dynamic parts list; tracks deleted part IDs and sends DELETE on submit
- `FileUploader` — drag & drop file uploader
- UI components: `Button`, `IconButton`, `Input`, `Textarea`, `Select`, `Card`, `LoadingSpinner`, `FAB`, `ToastContainer`, etc. (`components/ui/`)

## Constraints & Limits

- Max 50 vehicles, max 500 service records total
- Photos: 50 MB per file; Documents (PDF): 250 MB per file
- Supported images: JPEG, PNG, WebP; Documents: PDF only
- Concurrent access: 5 devices

## SCSS Architecture & Styling

**Styling System:** SCSS Modules with BEM naming (camelCase). No TailwindCSS.

**Key SCSS Files:**
- `styles/abstracts/_variables.scss` - Colors, spacing, typography, breakpoints
- `styles/abstracts/_mixins.scss` - Responsive mixins, layout helpers
- `styles/base/_reset.scss`, `_global.scss` - Reset and global styles
- `styles/main.scss` - Entry point (imported in layout.tsx)

**SCSS Module Syntax:** All files use `@use '...' as *` (not `@import`). The `as *` pattern keeps variable and mixin names unchanged (no namespace prefix needed).

**Component Styling:**
```scss
.componentName { }           // Block
.componentName__element { }  // Element
.componentName--modifier { } // Modifier
```
```tsx
import styles from './Component.module.scss';
<div className={styles.componentName}>
<div className={`${styles.block} ${styles['block--modifier']}`}>
```

**Key SCSS Variables:**
- Colors: `$color-primary-700` (#2563eb), `$color-success-600`, `$color-error-600`, `$color-gray-*`
- Spacing: `$spacing-1` to `$spacing-24` (4px increments)
- Typography: `$font-size-base`, `$font-weight-semibold`, `$font-weight-medium`
- Breakpoints: `$breakpoint-md` (768px), `$breakpoint-lg` (1024px)
- Shadows: `$shadow-md`, `$shadow-lg`; Transitions: `$transition-base` (200ms)

**Key SCSS Mixins:**
- `@include respond-to-md { }`, `@include respond-to-lg { }` — responsive breakpoints
- `@include flex-center` — flexbox centering
- `@include touch-target` — min 44px touch target
- `@include focus-ring($color)` — accessible focus state
- `@include line-clamp($lines)` — multi-line truncation

**Design Principles:**
- Solid colors only (no gradients, no glow effects)
- Simple hover effects (no scale/rotate)
- Touch-friendly: min 44px for interactive elements
- Mobile-first responsive design

## Czech Language

All user-facing text must be in Czech:
- Button labels: "Přidat vozidlo", "Uložit", "Zrušit", "Upravit", "Smazat", "Zpět"
- Field labels: "Název", "Poznámky", "Datum", "Stav tachometru", "Fotografie", "Dokumenty"
- Validation messages in Czech
- Date formats: DD.MM.YYYY or DD. MM. YYYY

## File Organization

```
/app
  /api
    /vehicles/[id], /[vehicleId]/service-records
    /service-records/[id]/parts
    /service-parts/[id]
    /files/[id]
    /upload
  /vehicles/new, /[id]/edit, /[id]/service-records/new
  /service-records/[id]/edit
  page.tsx + page.module.scss
/components
  /ui (Button, IconButton, Input, Textarea, Select, Card, FAB, LoadingSpinner, ToastContainer, ...)
  /layout (Header, PageContainer, BackButton)
  /vehicles (VehicleCard, VehicleForm, OdometerChart, OdometerReadingForm, OdometerReadingList)
  /service-records (ServiceRecordList, ServiceRecordForm, PartsListEditor)
  /files (PhotoGallery, PhotoThumbnail, DocumentList, FileUploader)
/styles
  /abstracts (_variables.scss, _mixins.scss)
  /base (_reset.scss, _typography.scss, _global.scss)
  main.scss
/lib
  /db (init.ts, vehicles.ts, service-records.ts, service-parts.ts, files.ts, db-helpers.ts, odometer-readings.ts)
    /migrations (001_add_odometer_type.ts, 002_add_cover_photo_id.ts, 003_add_odometer_readings.ts)
  /backup (backup.ts, scheduler.ts)
  /types (index.ts)
  /utils (date-format.ts, file-upload.ts, image-compression.ts, api-file-upload.ts, api-file-delete.ts, api-helpers.ts, format-file-size.ts)
instrumentation.ts
/data (Docker volume mount, gitignored)
  /db, /uploads, /backups
Dockerfile, docker-compose.yml (dev), .dockerignore
/deploy
  docker-compose.yml (prod), README.md
/scripts
  build-push.sh
```

## Key Type: VehicleFile

The main file type is `VehicleFile` (not `File`, which conflicts with the Web API global). Always import as:
```ts
import type { VehicleFile } from '@/lib/types';
```

## Working with the Project

**Adding a new field to vehicles:**
1. Update schema in `lib/db/init.ts`
2. Add field to `Vehicle` interface in `lib/types/index.ts`
3. Update CRUD functions in `lib/db/vehicles.ts`
4. Update `VehicleForm.tsx` to include the field
5. Update display in vehicle detail page

**Adding a new file type:**
1. Update `file_category` type in `lib/types/index.ts`
2. Add validation in `app/api/upload/route.ts`
3. Create display component (similar to `PhotoGallery` or `DocumentList`)
4. Add to forms and detail pages using existing `uploadFile()` utility

**File upload in a form:**
```ts
import { uploadFile } from '@/lib/utils/api-file-upload';
await uploadFile({ file, entityType: 'vehicle', entityId, fileCategory: 'photo' });
```

**File deletion in a page:**
```ts
import { deleteFile } from '@/lib/utils/api-file-delete';
await deleteFile({ fileId, onSuccess: () => refetch(), showToast, successMessage: 'Soubor smazán' });
```

**New API route with ID parameter:**
```ts
import { parseIdParam, notFoundResponse } from '@/lib/utils/api-helpers';
const { id, error } = parseIdParam(idStr, 'entity-name');
if (error) return error;
if (!entity) return notFoundResponse('Entity Name');
```

**Creating new components:**
1. Create `ComponentName.tsx` in appropriate folder
2. Create `ComponentName.module.scss` with BEM naming
3. Import: `@use '../../styles/abstracts/variables' as *;` and `@use '../../styles/abstracts/mixins' as *;`
4. Use SCSS variables (`$color-primary-700`, `$spacing-4`) and mixins (`@include respond-to-md`)
5. Page files must explicitly `@use` both `variables` and `mixins` — transitive imports do not work with `@use`

**Database migrations:**
Adding new columns to existing tables requires a migration script in `lib/db/migrations/`. Run automatically on startup.

## Best Practices

- Always use Czech language for UI text
- Use `VehicleFile` type (not `File`) for file entities
- Use existing UI components from `components/ui/`
- Use utility functions — never duplicate fetch/delete/upload logic
- Follow BEM naming in SCSS (camelCase in TSX)
- Avoid inline styles; use CSS Modules
- Ensure touch-friendly sizing (min 44px for interactive elements)
- Follow REST API patterns for new endpoints
- Keep CASCADE DELETE relationships consistent

## Troubleshooting

- **Build errors:** Check TypeScript types in `lib/types/index.ts`
- **SCSS errors:** Check import paths in `.module.scss` (use relative paths like `../../styles/abstracts/variables`)
- **Upload errors:** Check file permissions in `data/uploads/`
- **Database errors:** Check foreign key constraints and CASCADE settings
- **Docker issues:** Check volumes in `docker-compose.yml` and rebuild image
- **Sass warnings:** All files use `@use` — no deprecation warnings expected. If new `.scss` files still use `@import`, migrate them to `@use '...' as *`
- **Backup scheduler not running:** Check logs for `"Backup scheduler started"` — requires `instrumentation.ts` and `instrumentationHook: true` in `next.config.js`
- **Dump/restore 403:** Endpoint only accepts requests from `127.0.0.1`/`::1` — must call via `docker exec wget -q -O - http://localhost:3000/...`
