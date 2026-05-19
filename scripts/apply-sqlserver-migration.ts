import "dotenv/config";

import fs from "fs";
import path from "path";
import sql from "mssql";

const connectionString = process.env.SQLSERVER_CONNECTION_STRING ?? "";

if (!connectionString) {
  throw new Error("SQLSERVER_CONNECTION_STRING is not configured");
}

async function main() {
  const migrationPath = path.join(
    process.cwd(),
    "prisma",
    "migrations",
    "202605120001_init",
    "migration.sql",
  );
  const migration = fs.readFileSync(migrationPath, "utf8");
  const pool: sql.ConnectionPool = await sql.connect(connectionString);

  const existing = await pool
    .request()
    .query("SELECT 1 AS found FROM sys.objects WHERE type = 'U' AND name = 'Customer'");

  if (existing.recordset.length === 0) {
    await pool.request().batch(migration);
    console.log("SQL Server migration applied.");
  } else {
    console.log("SQL Server migration skipped. Tables already exist.");
  }

  await pool.close();
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
