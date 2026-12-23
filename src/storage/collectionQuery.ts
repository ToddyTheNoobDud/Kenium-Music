import type { SQLInputValue } from 'node:sqlite'

export type JsonPrimitive = string | number | boolean | null
type Operators = { $ne?: JsonPrimitive; $in?: JsonPrimitive[] }
export type Query = Record<string, JsonPrimitive | undefined | Operators>

export interface FindOptions {
  limit?: number
  skip?: number
  sort?: Record<string, 1 | -1>
  fields?: string[]
}

type Columns = ReadonlyMap<string, string>

export function quoteIdentifier(name: string) {
  return `"${name.replace(/"/g, '""')}"`
}

export function jsonPath(field: string) {
  if (!/^[A-Za-z0-9_]+(\.[A-Za-z0-9_]+)*$/.test(field)) {
    throw new Error(`Invalid field path: ${field}`)
  }

  return `$.${field}`
}

function fieldExpression(field: string, columns: Columns) {
  if (field === '_id' || field === 'createdAt' || field === 'updatedAt' || columns.has(field)) {
    return quoteIdentifier(field)
  }

  return `json_extract(doc, '${jsonPath(field)}')`
}

function sqlValue(value: JsonPrimitive | undefined) {
  return typeof value === 'boolean' ? Number(value) : (value ?? null)
}

export function buildWhere(query: Query, columns: Columns) {
  const conditions: string[] = []
  const params: SQLInputValue[] = []

  for (const [field, value] of Object.entries(query)) {
    const expression = fieldExpression(field, columns)

    if (value === null || value === undefined) {
      conditions.push(`${expression} IS NULL`)
      continue
    }

    if (typeof value !== 'object') {
      conditions.push(`${expression} = ?`)
      params.push(sqlValue(value))
      continue
    }

    // An ignored operator would silently broaden the query, even on writes.
    const operators = Object.keys(value)

    if (
      !operators.length ||
      operators.some((key) => key !== '$ne' && key !== '$in') ||
      (operators.includes('$in') && !Array.isArray(value.$in))
    ) {
      throw new Error(`Invalid filter for ${field}`)
    }

    if (operators.includes('$ne')) {
      if (value.$ne === null) {
        conditions.push(`${expression} IS NOT NULL`)
      } else {
        conditions.push(`${expression} != ?`)
        params.push(sqlValue(value.$ne))
      }
    }

    if (operators.includes('$in') && value.$in) {
      const placeholders = value.$in.map(() => '?').join(', ')
      conditions.push(placeholders ? `${expression} IN (${placeholders})` : '0=1')
      params.push(...value.$in.map(sqlValue))
    }
  }

  return { sql: conditions.join(' AND ') || '1=1', params }
}

function selectFields(fields: string[], columns: Columns) {
  const unique = new Set(['_id', ...fields])

  return Array.from(unique, (field) =>
    `${fieldExpression(field, columns)} AS ${quoteIdentifier(field)}`
  ).join(', ')
}

export function buildSelect(
  table: string,
  columns: Columns,
  query: Query,
  { fields, sort, limit, skip }: FindOptions
) {
  const where = buildWhere(query, columns)
  const projection = fields?.length ? selectFields(fields, columns) : 'doc'
  const order = Object.entries(sort ?? {}).map(
    ([field, direction]) =>
      `${fieldExpression(field, columns)} ${direction === 1 ? 'ASC' : 'DESC'}`
  )
  let sql = `SELECT ${projection} FROM ${table} WHERE ${where.sql}`

  if (order.length) {
    sql += ` ORDER BY ${order.join(', ')}`
  }

  if (limit !== undefined && limit < 0) {
    throw new Error('limit must be >= 0')
  }

  if (skip !== undefined && skip < 0) {
    throw new Error('skip must be >= 0')
  }

  // SQLite requires a LIMIT with OFFSET. -1 means unlimited.
  if (limit !== undefined || skip !== undefined) {
    sql += ' LIMIT ?'
    where.params.push(limit ?? -1)
  }

  if (skip !== undefined) {
    sql += ' OFFSET ?'
    where.params.push(skip)
  }

  return { sql, params: where.params, usesDoc: !fields?.length }
}
