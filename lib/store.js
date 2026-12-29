const fs = require("fs");
const path = require("path");

const DATA_DIR = path.join(__dirname, "..", "data");
const DATA_FILE = path.join(DATA_DIR, "store.json");

const EMPTY = {
  settings: {
    empresa: "EtiquetaJá",
    larguraMm: 50,
    alturaMm: 30,
  },
  products: [],
  labels: [],
};

function cloneEmpty() {
  return JSON.parse(JSON.stringify(EMPTY));
}

function normalize(data) {
  const base = cloneEmpty();
  if (!data || typeof data !== "object") return base;
  return {
    settings: { ...base.settings, ...(data.settings || {}) },
    products: Array.isArray(data.products) ? data.products : [],
    labels: Array.isArray(data.labels) ? data.labels : [],
  };
}

async function withPg(fn) {
  const { Pool } = require("pg");
  const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: process.env.DATABASE_URL.includes("localhost")
      ? false
      : { rejectUnauthorized: false },
  });
  try {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS etiquetaja_store (
        id INTEGER PRIMARY KEY,
        payload JSONB NOT NULL,
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `);
    return await fn(pool);
  } finally {
    await pool.end();
  }
}

async function readStore() {
  if (process.env.DATABASE_URL) {
    return withPg(async (pool) => {
      const result = await pool.query(
        "SELECT payload FROM etiquetaja_store WHERE id = 1"
      );
      if (!result.rows.length) {
        const empty = cloneEmpty();
        await pool.query(
          "INSERT INTO etiquetaja_store (id, payload) VALUES (1, $1::jsonb)",
          [JSON.stringify(empty)]
        );
        return empty;
      }
      return normalize(result.rows[0].payload);
    });
  }

  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
  if (!fs.existsSync(DATA_FILE)) {
    const empty = cloneEmpty();
    fs.writeFileSync(DATA_FILE, JSON.stringify(empty, null, 2), "utf8");
    return empty;
  }
  return normalize(JSON.parse(fs.readFileSync(DATA_FILE, "utf8")));
}

async function writeStore(data) {
  const payload = normalize(data);
  if (process.env.DATABASE_URL) {
    return withPg(async (pool) => {
      await pool.query(
        `INSERT INTO etiquetaja_store (id, payload, updated_at)
         VALUES (1, $1::jsonb, NOW())
         ON CONFLICT (id)
         DO UPDATE SET payload = EXCLUDED.payload, updated_at = NOW()`,
        [JSON.stringify(payload)]
      );
      return payload;
    });
  }

  if (process.env.VERCEL) {
    const err = new Error(
      "Na nuvem é preciso configurar o banco DATABASE_URL para salvar os dados."
    );
    err.status = 500;
    throw err;
  }

  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.writeFileSync(DATA_FILE, JSON.stringify(payload, null, 2), "utf8");
  return payload;
}

function storageMode() {
  if (process.env.DATABASE_URL) return "nuvem";
  if (process.env.VERCEL) return "nuvem-sem-banco";
  return "local";
}

module.exports = { readStore, writeStore, storageMode, cloneEmpty };
