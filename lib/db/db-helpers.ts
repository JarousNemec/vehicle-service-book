import type Database from 'better-sqlite3';

/**
 * Builder for dynamic UPDATE queries
 */
export interface UpdateBuilder {
  updates: string[];
  values: any[];
}

/**
 * Create a new UPDATE query builder
 */
export function createUpdateBuilder(): UpdateBuilder {
  return {
    updates: [],
    values: [],
  };
}

/**
 * Add a field to the UPDATE builder
 * @param builder - Update builder instance
 * @param fieldName - Database column name
 * @param value - Value to set (undefined = skip field)
 * @param transformValue - Optional function to transform the value before adding
 */
export function addUpdateField<T>(
  builder: UpdateBuilder,
  fieldName: string,
  value: T | undefined,
  transformValue?: (val: T) => any
): void {
  if (value !== undefined) {
    builder.updates.push(`${fieldName} = ?`);
    builder.values.push(transformValue ? transformValue(value) : value);
  }
}

/**
 * Execute an UPDATE query using the builder
 * @param db - Database instance
 * @param tableName - Table to update
 * @param builder - Update builder with fields
 * @param id - Entity ID to update
 * @returns Number of changed rows
 */
export function executeUpdate(
  db: Database.Database,
  tableName: string,
  builder: UpdateBuilder,
  id: number
): number {
  if (builder.updates.length === 0) {
    return 0;
  }

  builder.values.push(id);

  const result = db.prepare(`
    UPDATE ${tableName}
    SET ${builder.updates.join(', ')}
    WHERE id = ?
  `).run(...builder.values);

  return result.changes;
}
