import { NextResponse } from 'next/server';

/**
 * Parse and validate ID parameter from API route
 * @param idStr - ID string from route params
 * @param entityName - Czech name of entity for error messages (e.g., 'vozidla', 'servisního záznamu')
 * @returns Object with parsed id or error response
 */
export function parseIdParam(
  idStr: string,
  entityName: string
): { id: number; error: null } | { id: null; error: NextResponse } {
  const id = parseInt(idStr, 10);

  if (isNaN(id)) {
    return {
      id: null,
      error: NextResponse.json(
        { error: `Neplatné ID ${entityName}.`, code: 'INVALID_ID' },
        { status: 400 }
      ),
    };
  }

  return { id, error: null };
}

/**
 * Create a 404 Not Found response
 * @param entityName - Czech name of entity (e.g., 'Vozidlo', 'Servisní záznam')
 */
export function notFoundResponse(entityName: string): NextResponse {
  return NextResponse.json(
    { error: `${entityName} nenalezen${entityName.endsWith('o') ? 'o' : ''}.`, code: 'NOT_FOUND' },
    { status: 404 }
  );
}

/**
 * Create a generic error response
 * @param message - Error message in Czech
 * @param code - Error code (e.g., 'FETCH_ERROR', 'UPDATE_ERROR')
 * @param status - HTTP status code (default: 500)
 */
export function errorResponse(
  message: string,
  code: string,
  status: number = 500
): NextResponse {
  return NextResponse.json(
    { error: message, code },
    { status }
  );
}
