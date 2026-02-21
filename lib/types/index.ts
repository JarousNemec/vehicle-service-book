// Database entity types

export interface Vehicle {
  id: number;
  name: string;
  notes: string | null;
  odometer_type: 'km' | 'mth';
  cover_photo_id: number | null;
  created_at: string;
  updated_at: string;
}

export interface ServiceRecord {
  id: number;
  vehicle_id: number;
  date: string;
  odometer: number | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface VehicleFile {
  id: number;
  filename: string;
  original_name: string;
  mime_type: string;
  size: number;
  entity_type: 'vehicle' | 'service_record';
  entity_id: number;
  file_category: 'photo' | 'document';
  uploaded_at: string;
}

export interface ServicePart {
  id: number;
  service_record_id: number;
  name: string;
  quantity: string | null;
  notes: string | null;
}

// Extended types with relations

export interface VehicleWithRelations extends Vehicle {
  photos?: VehicleFile[];
  documents?: VehicleFile[];
  service_records?: ServiceRecordSummary[];
  photo_count?: number;
  service_count?: number;
  cover_photo?: VehicleFile | null;
}

export interface ServiceRecordWithRelations extends ServiceRecord {
  photos?: VehicleFile[];
  vehicle?: Vehicle;
  parts?: ServicePart[];
}

export interface ServiceRecordSummary extends ServiceRecord {
  photo_count?: number;
}

// API request/response types

export interface CreateVehicleRequest {
  name: string;
  notes?: string;
  odometer_type?: 'km' | 'mth';
}

export interface UpdateVehicleRequest {
  name?: string;
  notes?: string;
  odometer_type?: 'km' | 'mth';
}

export interface CreateServiceRecordRequest {
  date: string;
  odometer?: number;
  notes?: string;
}

export interface UpdateServiceRecordRequest {
  date?: string;
  odometer?: number;
  notes?: string;
}

export interface FileUploadRequest {
  entity_type: 'vehicle' | 'service_record';
  entity_id: number;
  file_category: 'photo' | 'document';
}

export interface FileUploadResponse {
  id: number;
  filename: string;
  original_name: string;
  url: string;
  mime_type: string;
  size: number;
}

export interface OdometerReading {
  id: number;
  vehicle_id: number;
  date: string;
  value: number;
  notes: string | null;
  created_at: string;
}

export interface CreateOdometerReadingRequest {
  date: string;
  value: number;
  notes?: string;
}

export interface OdometerChartPoint {
  date: string;
  value: number;
  source: 'reading' | 'service_record';
  label?: string;
}

export interface ApiError {
  error: string;
  code?: string;
}

export interface CreateServicePartRequest {
  name: string;
  quantity?: string;
  notes?: string;
}

export interface UpdateServicePartRequest {
  name?: string;
  quantity?: string;
  notes?: string;
}
