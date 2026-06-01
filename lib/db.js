// Provider-agnostic data access. Every helper returns { data, error } so callers handle results uniformly.
//
// Query options:
//   columns  - comma-separated column list (defaults to "*")
//   where    - array of { column, op, value }; op is "eq" | "is" | "in"
//   orderBy  - array of { column, ascending } applied in order
//   single   - "one" (exactly one row) | "maybe" (zero or one row)
//   admin    - true to use the privileged service-role client (server only)

import { getDefaultClient, getServiceClient } from "@/lib/providers/supabase/client";

function pickClient(admin) {
  return admin ? getServiceClient() : getDefaultClient();
}

// Apply a list of { column, op, value } conditions to a query builder.
function applyWhere(query, where) {
  for (const { column, op, value } of where) {
    if (op === "eq") {
      query = query.eq(column, value);
    } else if (op === "is") {
      query = query.is(column, value);
    } else if (op === "in") {
      query = query.in(column, value);
    } else {
      throw new Error(`Unsupported filter op: ${op}`);
    }
  }
  return query;
}

function applyOrder(query, orderBy) {
  for (const { column, ascending = true } of orderBy) {
    query = query.order(column, { ascending });
  }
  return query;
}

function applySingle(query, single) {
  if (single === "one") {
    return query.single();
  }
  if (single === "maybe") {
    return query.maybeSingle();
  }
  return query;
}

// Read rows from a table.
export async function selectRows(
  table,
  { columns = "*", where = [], orderBy = [], single, admin = false } = {}
) {
  let query = pickClient(admin).from(table).select(columns);
  query = applyWhere(query, where);
  query = applyOrder(query, orderBy);
  query = applySingle(query, single);
  return query;
}

// Insert one row (object) or many rows (array). Pass `columns` to read the
// inserted row(s) back, optionally with `single`.
export async function insertRows(
  table,
  values,
  { columns, single, admin = false } = {}
) {
  let query = pickClient(admin).from(table).insert(values);
  if (columns) {
    query = query.select(columns);
  }
  query = applySingle(query, single);
  return query;
}

// Update rows matching `where` with the given values.
export async function updateRows(table, values, { where = [], admin = false } = {}) {
  let query = pickClient(admin).from(table).update(values);
  query = applyWhere(query, where);
  return query;
}

// Delete rows matching `where`.
export async function deleteRows(table, { where = [], admin = false } = {}) {
  let query = pickClient(admin).from(table).delete();
  query = applyWhere(query, where);
  return query;
}

// Photos that are the primary (order = 1) photo of one of the given properties,
// OR are flagged as homepage photos. Kept as a named helper because it needs a
// compound OR filter that doesn't fit the generic `where` shape.
export async function getPrimaryAndHomepagePhotos(propertyIds) {
  return getDefaultClient()
    .from("photos")
    .select("*")
    .or(`and(p_id.in.(${propertyIds}),order.eq.1), homepage.eq.true`);
}
