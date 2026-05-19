import "server-only";

import sql from "mssql";

const globalForSql = globalThis as unknown as {
  sqlPool?: Promise<sql.ConnectionPool>;
};

export const hasSqlServerConnectionString = Boolean(process.env.SQLSERVER_CONNECTION_STRING);

export function getSqlPool() {
  if (!process.env.SQLSERVER_CONNECTION_STRING) {
    throw new Error("SQLSERVER_CONNECTION_STRING is not configured");
  }

  globalForSql.sqlPool ??= sql.connect(process.env.SQLSERVER_CONNECTION_STRING);
  return globalForSql.sqlPool;
}

export async function querySql<T>(
  statement: string,
  parameters: Record<string, string | number | boolean | Date | null | undefined> = {},
) {
  const pool = await getSqlPool();
  const request = pool.request();

  for (const [key, value] of Object.entries(parameters)) {
    request.input(key, value ?? null);
  }

  const result = await request.query<T>(statement);
  return result.recordset;
}

export async function executeSql(
  statement: string,
  parameters: Record<string, string | number | boolean | Date | null | undefined> = {},
) {
  const pool = await getSqlPool();
  const request = pool.request();

  for (const [key, value] of Object.entries(parameters)) {
    request.input(key, value ?? null);
  }

  await request.query(statement);
}
