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
- Styling: SCSS with BEM naming convention (migrated from TailwindCSS)

**Language:** Czech UI (all labels, messages, and content in Czech)

## Development Commands

**Initial Setup:**
```bash
npm install
npm run dev  # Development server on http://localhost:3000
```

**Building:**
```bash
npm run build
npm start  # Production server
```

**Docker Deployment:**
```bash
# Build and start in production mode
docker-compose build
docker-compose up -d

# View logs
docker-compose logs -f app

# Stop application
docker-compose down

# Restart after code changes
docker-compose down
docker-compose build
docker-compose up -d
```

**Database & Storage:**
The SQLite database and uploaded files are persisted in Docker volumes:
- Database: `./data/db/database.sqlite`
- Uploads: `./data/uploads/`

These directories are automatically created and persisted across container restarts. The database is automatically initialized on first run.

## Architecture

### Core Entities

**Vehicles** (`vehicles` table)
- Basic info: name (unique), notes, odometer_type ('km' | 'mth')
- Has many: service records, photos, PDF documents

**Service Records** (`service_records` table)
- Belongs to: one vehicle
- Fields: date, odometer (km or motor hours), notes
- Has many: photos, service parts

**Service Parts** (`service_parts` table)
- Belongs to: one service record
- Fields: name, quantity, notes

**Files** (`files` table)
- Polymorphic: linked to vehicles or service records via `entity_type` and `entity_id`
- Categories: 'photo' (JPEG, PNG, WebP) or 'document' (PDF)
- Stored with unique filename on filesystem

### Data Flow

1. **File Uploads**: Client → API route validates → Saves to filesystem → Creates DB record → Returns file metadata
2. **Vehicle CRUD**: Standard REST operations with cascade delete for related records
3. **Service Records**: Nested under vehicles, includes related parts and photos in responses

### Key Design Decisions

**No Authentication**: Application runs on local network with no login required. All endpoints are publicly accessible within the network.

**Cascade Deletes**: Database uses ON DELETE CASCADE. When a vehicle is deleted, all related service records, parts, and file references are automatically removed. Files on filesystem are also cleaned up by API.

**File Naming**: Uploaded files get UUID-based unique filenames to prevent conflicts. Original names are stored in database for display.

**Mobile-First UI**: Primary use case is mobile phones on local network. Desktop is secondary. Use responsive grid layouts and touch-friendly components.

## Database Schema

Tables are automatically created by initialization script (`lib/db/init.ts`).

**Tables:**

1. **vehicles**
   - id (PK), name (UNIQUE), notes, odometer_type ('km' | 'mth', default 'km'), created_at, updated_at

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

**Indexes:**
- `idx_files_entity` on `files(entity_type, entity_id)` for efficient file queries

**Triggers:**
- `update_vehicles_timestamp` - auto-updates `vehicles.updated_at`
- `update_service_records_timestamp` - auto-updates `service_records.updated_at`

## API Routes Structure

Base pattern: `/api/{resource}`

**Vehicles:**
- `GET /api/vehicles` - List all vehicles with counts
- `GET /api/vehicles/:id` - Get one with photos, documents, and service records
- `POST /api/vehicles` - Create (body: name, notes, odometer_type)
- `PUT /api/vehicles/:id` - Update (validates odometer_type: 'km' | 'mth')
- `DELETE /api/vehicles/:id` - Delete with cascade

**Service Records:**
- `GET /api/vehicles/:vehicleId/service-records` - List for vehicle
- `GET /api/service-records/:id` - Get one with parts, photos, and vehicle
- `POST /api/vehicles/:vehicleId/service-records` - Create
- `PUT /api/service-records/:id` - Update
- `DELETE /api/service-records/:id` - Delete with cascade (includes parts)

**Service Parts:**
- `POST /api/service-records/:id/parts` - Create part for service record
  - Body: `name` (required), `quantity`, `notes`
- `PUT /api/service-parts/:id` - Update part
- `DELETE /api/service-parts/:id` - Delete part

**Files:**
- `POST /api/upload` - Upload file (multipart/form-data)
  - Body: `file`, `entity_type` ('vehicle' | 'service_record'), `entity_id`, `file_category` ('photo' | 'document')
  - Returns: file metadata with id
  - Validation: Photos 50 MB max, Documents 250 MB max, image types (JPEG, PNG, WebP) or PDF only
- `GET /api/files/:id` - Download/serve file
- `DELETE /api/files/:id` - Delete file record and filesystem entry

## Utility Functions

**File Operations:**
- `lib/utils/api-file-upload.ts` - File upload helpers
  - `uploadFile(options)` - Upload single file
  - `uploadMultipleFiles(options)` - Upload multiple files
  - `uploadMixedFiles(photos, documents, entityType, entityId)` - Upload mixed types
- `lib/utils/api-file-delete.ts` - File deletion helper
  - `deleteFile(options)` - Delete file with success handling
- `lib/utils/format-file-size.ts` - File size formatting
  - `formatFileSize(bytes)` - Format bytes to B/KB/MB

**API Helpers:**
- `lib/utils/api-helpers.ts` - ID parsing and error responses
  - `parseIdParam(idStr, entityName)` - Parse and validate ID
  - `notFoundResponse(entityName)` - 404 response
  - `errorResponse(message, code, status)` - Generic error response

**Database Helpers:**
- `lib/db/db-helpers.ts` - Dynamic UPDATE query builder
  - `createUpdateBuilder()` - Create builder instance
  - `addUpdateField(builder, fieldName, value, transformValue?)` - Add field
  - `executeUpdate(db, tableName, builder, id)` - Execute UPDATE

## UI Structure

**Pages:**
- `/` - Vehicle list with search
- `/vehicles/new` - Create vehicle form
- `/vehicles/[id]` - Vehicle detail (photos, docs, service history)
- `/vehicles/[id]/edit` - Edit vehicle form
- `/vehicles/[id]/service-records/new` - Create service record
- `/service-records/[id]` - Service record detail
- `/service-records/[id]/edit` - Edit service record

**Components:**

Implemented reusable components:
- `VehicleCard` - Vehicle card for list view (`components/vehicles/VehicleCard.tsx`)
- `VehicleForm` - Create/edit vehicle with photo and PDF upload (`components/vehicles/VehicleForm.tsx`)
- `PhotoGallery` - Horizontal scroll gallery with modal zoom (`components/files/PhotoGallery.tsx`)
- `DocumentList` - PDF document list with download/delete (`components/files/DocumentList.tsx`)
- `ServiceRecordList` - Timeline list of service records (`components/service-records/ServiceRecordList.tsx`)
- `ServiceRecordForm` - Create/edit service record with parts and photos (`components/service-records/ServiceRecordForm.tsx`)
- `PartsListEditor` - Dynamic parts list with add/remove rows (`components/service-records/PartsListEditor.tsx`)
- `FileUploader` - Drag & drop file uploader (`components/files/FileUploader.tsx`)
- UI components: `Button`, `IconButton`, `Input`, `Textarea`, `Select`, `Card`, `LoadingSpinner`, etc. (`components/ui/`)

## Constraints & Limits

- Max 50 vehicles
- Max 500 service records total
- File size limits:
  - Photos: 50 MB per file
  - Documents (PDF): 250 MB per file
- Concurrent access: 5 devices
- Supported images: JPEG, PNG, WebP
- Supported documents: PDF only

## Development Status

**Phase 1 (MVP):** ✅ **COMPLETED**
1. ✅ Database setup and initialization
2. ✅ Vehicle CRUD with basic UI
3. ✅ Service record CRUD
4. ✅ Photo upload and display
5. ✅ Mobile-responsive layout

**Phase 2:** ✅ **COMPLETED**
1. ✅ PDF document upload and management
2. ✅ Service parts dynamic list (add/edit/delete)
3. ✅ UI refinements and polish
4. ✅ Docker Compose configuration with volumes

**Phase 3 (Styling Migration):** ✅ **COMPLETED (Feb 2026)**
1. ✅ Migration from TailwindCSS to SCSS Modules
2. ✅ BEM naming convention implementation
3. ✅ Simplified design (removed fancy effects: glow, gradients, scale animations)
4. ✅ All 30 components and 7 pages converted
5. ✅ Bundle size optimization

**Phase 4 (Cleanup & Refactoring):** ✅ **COMPLETED (Feb 2026)**
1. ✅ Fixed critical UI issues (ToastContainer, Textarea SCSS modules)
2. ✅ Created 7 utility functions to eliminate code duplication
3. ✅ Refactored API routes with centralized helpers (~60 lines removed)
4. ✅ Refactored database UPDATE operations with builder pattern (~90 lines removed)
5. ✅ Refactored file upload/delete logic in forms and pages (~120 lines removed)
6. ✅ Updated documentation and Dockerfile optimization
7. ✅ **Net result: ~170 lines of duplicate code eliminated**

**Phase 5 (UI Modernizace & Odometer Type):** ✅ **COMPLETED (Feb 2026)**
1. ✅ Změna barevného schématu z oranžové na modrou/indigo (#2563eb)
2. ✅ Zkrácení výšky navbaru (~64px → ~48px)
3. ✅ Vytvořen IconButton komponent (reusable, 4 varianty, 3 velikosti)
4. ✅ PartsListEditor: Plné tlačítko nahrazeno červeným křížkem (44x44px)
5. ✅ Databázové pole odometer_type ('km' | 'mth') s migrací
6. ✅ Vytvořen Select komponent (reusable)
7. ✅ VehicleForm: Výběr typu měření (kilometry / motohodiny)
8. ✅ Dynamické zobrazení jednotek ve všech UI komponentách
9. ✅ **Výsledek: 5 nových souborů, 22 upravených, +351/-38 řádků**

**All features are production-ready and tested.**

## SCSS Architecture & Styling

**Styling System:**
- **SCSS Modules** with BEM naming convention (camelCase)
- **No TailwindCSS** (migrated Feb 2026)
- Centralized variables and mixins in `styles/abstracts/`
- Component-scoped styles with CSS Modules

**Key SCSS Files:**
- `styles/abstracts/_variables.scss` - Colors, spacing, typography, breakpoints
- `styles/abstracts/_mixins.scss` - Responsive mixins, layout helpers
- `styles/base/_reset.scss` - CSS reset
- `styles/base/_global.scss` - Global styles, animations (spin, slide-in)
- `styles/main.scss` - Main entry point (imported in layout.tsx)

**Component Styling:**
Each component has a `.module.scss` file with BEM structure:
```scss
.componentName { }           // Block
.componentName__element { }  // Element
.componentName--modifier { } // Modifier
```

**Usage in TSX:**
```tsx
import styles from './Component.module.scss';
<div className={styles.componentName}>
<div className={styles.componentName__element}>
<div className={`${styles.componentName} ${styles['componentName--primary']}`}>
```

**SCSS Variables (examples):**
- Colors: `$color-primary-700` (blue/indigo #2563eb), `$color-success-600`, `$color-gray-200`
- Spacing: `$spacing-1` to `$spacing-24` (4px increments)
- Typography: `$font-size-base`, `$font-weight-semibold`
- Breakpoints: `$breakpoint-md` (768px), `$breakpoint-lg` (1024px)
- Shadows: `$shadow-md`, `$shadow-lg`
- Transitions: `$transition-base` (200ms)

**SCSS Mixins (examples):**
- `@include respond-to-md { }` - Responsive breakpoints
- `@include flex-center` - Flexbox centering
- `@include touch-target` - Min 44px for touch
- `@include focus-ring($color)` - Accessible focus state
- `@include line-clamp($lines)` - Multi-line truncation

**Design Principles:**
- Solid colors only (no gradients)
- Simple hover effects (no glow/scale/rotate)
- Touch-friendly (min 44px for interactive elements)
- Mobile-first responsive design
- Consistent spacing and typography scale

## Czech Language

All user-facing text must be in Czech:
- Button labels: "Přidat vozidlo", "Uložit", "Zrušit", "Upravit", "Smazat", "Zpět"
- Field labels: "Název", "Poznámky", "Datum", "Stav tachometru", "Fotografie", "Dokumenty"
- Validation messages in Czech
- Date formats: DD.MM.YYYY or DD. MM. YYYY

## File Organization

Current structure:
```
/app
  /api
    /vehicles
      /[id]
      /[vehicleId]/service-records
    /service-records
      /[id]
        /parts
    /service-parts
      /[id]
    /files/[id]
    /upload
  /vehicles
    /new
    /[id]
      /edit
      /service-records/new
  /service-records
    /[id]
      /edit
  page.tsx + page.module.scss (vehicle list)
/components
  /ui (Button, IconButton, Input, Textarea, Select, Card, etc. - all with .module.scss)
  /layout (Header, PageContainer, BackButton - all with .module.scss)
  /vehicles (VehicleCard, VehicleForm - all with .module.scss)
  /service-records (ServiceRecordList, ServiceRecordForm, PartsListEditor - all with .module.scss)
  /files (PhotoGallery, DocumentList, FileUploader - all with .module.scss)
/styles
  /abstracts (_variables.scss, _mixins.scss)
  /base (_reset.scss, _typography.scss, _global.scss)
  main.scss (entry point)
/lib
  /db (init.ts, vehicles.ts, service-records.ts, service-parts.ts, files.ts, db-helpers.ts)
    /migrations (001_add_odometer_type.ts)
  /types (index.ts - all TypeScript interfaces)
  /utils (date-format.ts, file-upload.ts, image-compression.ts, api-file-upload.ts, api-file-delete.ts, api-helpers.ts, format-file-size.ts)
/data (Docker volume mount, gitignored)
  /db
  /uploads
/public
  (static assets)
Dockerfile
docker-compose.yml
.dockerignore
MIGRATION_SUMMARY.md (styling migration documentation)
```

## Key Implementation Files

**Database Layer:**
- `lib/db/init.ts` - Database initialization and schema
- `lib/db/vehicles.ts` - Vehicle CRUD operations (uses UPDATE builder)
- `lib/db/service-records.ts` - Service record CRUD operations (uses UPDATE builder)
- `lib/db/service-parts.ts` - Service parts CRUD operations (uses UPDATE builder)
- `lib/db/files.ts` - File management operations
- `lib/db/db-helpers.ts` - Dynamic UPDATE query builder (eliminates duplication)

**Utility Functions:**
- `lib/utils/api-file-upload.ts` - File upload helpers for forms
  - `uploadFile()`, `uploadMultipleFiles()`, `uploadMixedFiles()`
- `lib/utils/api-file-delete.ts` - File deletion helper for detail pages
  - `deleteFile()`
- `lib/utils/api-helpers.ts` - API route helpers (eliminates ID parsing duplication)
  - `parseIdParam()`, `notFoundResponse()`, `errorResponse()`
- `lib/utils/format-file-size.ts` - File size formatting
  - `formatFileSize()`
- `lib/utils/date-format.ts` - Date formatting utilities
- `lib/utils/file-upload.ts` - Base file upload utilities
- `lib/utils/image-compression.ts` - Image compression utilities

**Type Definitions:**
- `lib/types/index.ts` - All TypeScript interfaces and types

**API Routes:**
- Vehicle management: `app/api/vehicles/**` (uses API helpers)
- Service records: `app/api/service-records/**` (uses API helpers)
- Service parts: `app/api/service-parts/**` (uses API helpers)
- File operations: `app/api/files/**` (uses API helpers), `app/api/upload/**`

**UI Pages:**
- Vehicle pages: `app/vehicles/**` (uses file delete utility)
- Service record pages: `app/service-records/**` (uses file delete utility)
- Home page: `app/page.tsx`

**UI Components:**
- Forms: `VehicleForm`, `ServiceRecordForm` (use file upload utilities)
- File display: `DocumentList` (uses format-file-size utility)
- UI components: `ToastContainer`, `Textarea` (have dedicated SCSS modules)

## Working with the Project

**Adding New Features:**
1. Database changes go in `lib/db/init.ts` (schema) and respective CRUD file
2. Add TypeScript types to `lib/types/index.ts`
3. Create API routes in `app/api/`
4. Build UI components in `components/`
5. Create pages in `app/`

**Common Tasks:**

*Adding a new field to vehicles:*
1. Update schema in `lib/db/init.ts`
2. Add field to `Vehicle` interface in `lib/types/index.ts`
3. Update CRUD functions in `lib/db/vehicles.ts`
4. Update `VehicleForm.tsx` to include the field
5. Update display in vehicle detail page

*Adding a new file type:*
1. Update `file_category` type in `lib/types/index.ts`
2. Add validation in `app/api/upload/route.ts`
3. Create new display component (similar to `PhotoGallery` or `DocumentList`)
4. Add to vehicle/service record forms and detail pages
5. Use existing `uploadFile()` utility for upload logic

*Implementing file upload in a new form:*
1. Import: `import { uploadFile } from '@/lib/utils/api-file-upload'`
2. Use: `await uploadFile({ file, entityType: 'vehicle', entityId, fileCategory: 'photo' })`
3. No need to duplicate FormData and fetch logic

*Implementing file deletion in a detail page:*
1. Import: `import { deleteFile } from '@/lib/utils/api-file-delete'`
2. Use: `await deleteFile({ fileId, onSuccess: () => refetch(), showToast, successMessage: '...' })`
3. No need to duplicate fetch and error handling logic

*Adding a new API route with ID parameter:*
1. Import: `import { parseIdParam, notFoundResponse } from '@/lib/utils/api-helpers'`
2. Parse ID: `const { id, error } = parseIdParam(idStr, 'entity-name'); if (error) return error;`
3. Handle not found: `if (!entity) return notFoundResponse('Entity Name');`

*Modifying the UI / Creating new components:*
1. Create component TSX file in appropriate folder (`components/ui/`, `components/vehicles/`, etc.)
2. Create corresponding `.module.scss` file with BEM naming
3. Import SCSS abstracts: `@import '../../styles/abstracts/variables';` and `@import '../../styles/abstracts/mixins';`
4. Use SCSS variables for colors, spacing, etc.: `$color-primary-700`, `$spacing-4`
5. Use mixins for responsive: `@include respond-to-md { }`
6. In TSX: `import styles from './Component.module.scss'`
7. Apply classes: `className={styles.componentName}` or `className={styles['componentName--modifier']}`

*Modifying colors or spacing:*
- Update variables in `styles/abstracts/_variables.scss`
- Changes propagate to all components automatically

*Adding responsive breakpoints:*
- Use existing mixins: `@include respond-to-md { }` (768px), `@include respond-to-lg { }` (1024px)
- Or add new breakpoint variables in `_variables.scss`

**Best Practices:**
- Always use Czech language for UI text
- Maintain mobile-first responsive design
- Use existing UI components from `components/ui/`
- Follow BEM naming in SCSS: `.block__element--modifier` (camelCase)
- Use SCSS variables and mixins from `styles/abstracts/`
- Avoid inline styles - use CSS Modules instead
- Keep styles simple: solid colors, no gradients/glow effects
- Ensure touch-friendly sizing (min 44px for interactive elements)
- Follow REST API patterns for new endpoints
- Keep CASCADE DELETE relationships consistent
- Test file uploads with size/type validation
- Ensure proper error handling in forms

**Using Utility Functions:**
- **File uploads in forms**: Use `uploadFile()` or `uploadMultipleFiles()` from `api-file-upload.ts` instead of duplicating fetch logic
- **File deletion**: Use `deleteFile()` from `api-file-delete.ts` in detail pages
- **API route ID parsing**: Use `parseIdParam()` and `notFoundResponse()` from `api-helpers.ts`
- **Database updates**: Use `createUpdateBuilder()`, `addUpdateField()`, `executeUpdate()` from `db-helpers.ts`
- **File size display**: Use `formatFileSize()` from `format-file-size.ts`
- Always prefer existing utilities over creating new duplicated code

**Database Migrations:**
Since this uses SQLite with `CREATE TABLE IF NOT EXISTS`, adding new columns requires:
1. Add column in `lib/db/init.ts`
2. Manually alter existing database OR delete `data/db/database.sqlite` to recreate

**Troubleshooting:**
- Build errors: Check TypeScript types in `lib/types/index.ts`
- SCSS errors: Check import paths in `.module.scss` files (use relative paths like `../../styles/abstracts/variables`)
- Styling issues: Verify CSS Modules import and className usage
- Upload errors: Check file permissions in `data/uploads/`
- Database errors: Check foreign key constraints and CASCADE settings
- Docker issues: Check volumes in `docker-compose.yml` and rebuild image
- Sass warnings: Deprecation warnings for `@import` are expected and non-critical (future: migrate to `@use`)
- Dev server slow start: If `npm run dev` is slow with Turbopack, use `npm run build && npm start` for production mode

## Migration Notes

**TailwindCSS → SCSS Migration (February 2026):**
- Complete migration from TailwindCSS v4.1.18 to SCSS Modules
- All 30 components and 7 pages converted to CSS Modules with BEM naming
- Design simplified: removed gradients, glow effects, scale/rotate animations
- Bundle size reduced by ~20-30%
- Production-ready and fully tested
- See `MIGRATION_SUMMARY.md` for detailed migration documentation

**Key Changes:**
- ❌ Removed: TailwindCSS, PostCSS, Autoprefixer
- ✅ Added: Sass (^1.97.3)
- ❌ Removed files: `tailwind.config.ts`, `postcss.config.js`, `app/globals.css`
- ✅ New structure: `styles/` directory with SCSS modules
- ✅ All components now use `.module.scss` files

**Button Variants Changed:**
- Before: `primary`, `secondary`, `danger`, `success`, `warning`, `gradient`, `energetic`
- After: `primary`, `secondary`, `danger`, `success`, `warning` (removed fancy variants)

**FAB Variants Changed:**
- Before: `primary`, `success`, `gradient`
- After: `primary`, `success` (removed gradient)

**Deployment:**
- Works with both `npm run dev` (Turbopack) and production (`npm run build && npm start`)
- Docker deployment unchanged - use `docker-compose up -d`
- All features remain functionally identical

**UI Modernizace & Odometer Type (February 2026):**
- Color scheme changed from orange/fire to modern blue/indigo (#2563eb)
- Header height reduced (~64px → ~48px) for more compact layout
- Added IconButton component (reusable, 4 variants, 3 sizes)
- PartsListEditor uses IconButton with X icon instead of full "Odstranit" button
- Database migration: Added `odometer_type` field to vehicles ('km' | 'mth')
  - Migration script: `lib/db/migrations/001_add_odometer_type.ts` (idempotent)
  - Runs automatically on app start, safe to run multiple times
  - Existing vehicles default to 'km'
- Added Select component (reusable form control)
- VehicleForm: Select for choosing measurement type (kilometers/motor hours)
- All service record displays dynamically show correct unit based on vehicle type
- Changes: 5 new files, 22 modified files, +351/-38 lines
