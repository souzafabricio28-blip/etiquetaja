const fs = require("fs");
const path = require("path");
const { DatabaseSync } = require("node:sqlite");
const { filtrarTintas } = require("./tintas");

const DATA_DIR = path.join(__dirname, "..", "data");
const DB_FILE = path.join(DATA_DIR, "etiquetaja.db");
const SEED_FILE = path.join(DATA_DIR, "tintas.json");

let sqlite;
let pool;
let pronto;

function usaPostgres() {
  return Boolean(String(process.env.DATABASE_URL || "").trim());
}

function iniciar() {
  if (!pronto) pronto = usaPostgres() ? iniciarPostgres() : Promise.resolve(iniciarSqlite());
  return pronto;
}

function iniciarSqlite() {
  if (sqlite) return sqlite;
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
  sqlite = new DatabaseSync(DB_FILE);
  sqlite.exec(`
    CREATE TABLE IF NOT EXISTS produtos (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      codigo TEXT NOT NULL DEFAULT '',
      nome TEXT NOT NULL,
      ean TEXT NOT NULL DEFAULT '',
      categoria TEXT NOT NULL DEFAULT 'tinta'
    );
    CREATE INDEX IF NOT EXISTS idx_produtos_nome ON produtos(nome);
    CREATE INDEX IF NOT EXISTS idx_produtos_codigo ON produtos(codigo);
    CREATE INDEX IF NOT EXISTS idx_produtos_ean ON produtos(ean);

    CREATE TABLE IF NOT EXISTS impressoes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      nome TEXT,
      codigo TEXT,
      preco TEXT,
      quantidade INTEGER NOT NULL DEFAULT 1,
      impressora TEXT,
      largura_mm INTEGER,
      altura_mm INTEGER,
      criado_em TEXT NOT NULL DEFAULT (datetime('now','localtime'))
    );

    CREATE TABLE IF NOT EXISTS configuracoes (
      chave TEXT PRIMARY KEY,
      valor TEXT NOT NULL
    );
  `);
  const upsert = sqlite.prepare(
    `INSERT INTO configuracoes (chave, valor) VALUES (?, ?)
     ON CONFLICT(chave) DO UPDATE SET valor = excluded.valor`
  );
  upsert.run("telefone1", "+5511979974715");
  upsert.run("telefone2", "+5511987416900");
  [
    ["extra", "TEXT"],
    ["direcao", "TEXT"],
    ["qr_x", "REAL"],
    ["qr_y", "REAL"],
    ["margem_cima", "REAL"],
    ["margem_baixo", "REAL"],
    ["margem_esquerda", "REAL"],
    ["margem_direita", "REAL"],
  ].forEach(([coluna, tipo]) => garantirColuna(sqlite, "impressoes", coluna, tipo));
  semearSqlite(sqlite);
  return sqlite;
}

function garantirColuna(banco, tabela, coluna, tipo) {
  const cols = banco.prepare(`PRAGMA table_info(${tabela})`).all();
  if (!cols.some((col) => col.name === coluna)) {
    banco.exec(`ALTER TABLE ${tabela} ADD COLUMN ${coluna} ${tipo}`);
  }
}

function lerSemente() {
  if (!fs.existsSync(SEED_FILE)) return [];
  const tintas = JSON.parse(fs.readFileSync(SEED_FILE, "utf8"));
  return Array.isArray(tintas) ? tintas : [];
}

function semearSqlite(banco) {
  const total = banco.prepare("SELECT COUNT(*) AS total FROM produtos WHERE categoria = 'tinta'").get().total;
  if (total > 0) return;
  const tintas = lerSemente();
  if (!tintas.length) return;
  const insert = banco.prepare(
    "INSERT INTO produtos (codigo, nome, ean, categoria) VALUES (?, ?, ?, 'tinta')"
  );
  banco.exec("BEGIN");
  try {
    tintas.forEach((item) => {
      const nome = String(item.nome || "").trim();
      if (nome) insert.run(String(item.codigo || ""), nome, String(item.ean || ""));
    });
    banco.exec("COMMIT");
  } catch (err) {
    banco.exec("ROLLBACK");
    throw err;
  }
}

async function iniciarPostgres() {
  const { Pool } = require("pg");
  const conexao = process.env.DATABASE_URL;
  pool = new Pool({
    connectionString: conexao,
    ssl: /localhost|127\.0\.0\.1/.test(conexao) ? false : { rejectUnauthorized: false },
    max: 3,
  });
  await pool.query(`
    CREATE TABLE IF NOT EXISTS produtos (
      id SERIAL PRIMARY KEY,
      codigo TEXT NOT NULL DEFAULT '',
      nome TEXT NOT NULL,
      ean TEXT NOT NULL DEFAULT '',
      categoria TEXT NOT NULL DEFAULT 'tinta'
    );
    CREATE INDEX IF NOT EXISTS idx_produtos_nome ON produtos(nome);
    CREATE INDEX IF NOT EXISTS idx_produtos_codigo ON produtos(codigo);
    CREATE INDEX IF NOT EXISTS idx_produtos_ean ON produtos(ean);

    CREATE TABLE IF NOT EXISTS impressoes (
      id SERIAL PRIMARY KEY,
      nome TEXT,
      codigo TEXT,
      extra TEXT,
      preco TEXT,
      quantidade INTEGER NOT NULL DEFAULT 1,
      impressora TEXT,
      largura_mm INTEGER,
      altura_mm INTEGER,
      direcao TEXT,
      qr_x DOUBLE PRECISION,
      qr_y DOUBLE PRECISION,
      margem_cima DOUBLE PRECISION,
      margem_baixo DOUBLE PRECISION,
      margem_esquerda DOUBLE PRECISION,
      margem_direita DOUBLE PRECISION,
      criado_em TIMESTAMP NOT NULL DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS configuracoes (
      chave TEXT PRIMARY KEY,
      valor TEXT NOT NULL
    );
  `);
  await pool.query(
    `INSERT INTO configuracoes (chave, valor) VALUES ('telefone1', '+5511979974715')
     ON CONFLICT (chave) DO NOTHING`
  );
  await pool.query(
    `INSERT INTO configuracoes (chave, valor) VALUES ('telefone2', '+5511987416900')
     ON CONFLICT (chave) DO NOTHING`
  );
  const total = await pool.query("SELECT COUNT(*)::int AS total FROM produtos WHERE categoria = 'tinta'");
  if (total.rows[0].total > 0) return;
  const tintas = lerSemente();
  if (!tintas.length) return;
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    for (const item of tintas) {
      const nome = String(item.nome || "").trim();
      if (!nome) continue;
      await client.query(
        "INSERT INTO produtos (codigo, nome, ean, categoria) VALUES ($1, $2, $3, 'tinta')",
        [String(item.codigo || ""), nome, String(item.ean || "")]
      );
    }
    await client.query("COMMIT");
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
  }
}

function numeroOuNulo(valor) {
  if (valor === undefined || valor === null || valor === "") return null;
  const numero = Number(valor);
  return Number.isFinite(numero) ? numero : null;
}

function dadosImpressao(item) {
  const margem = item.margem || {};
  const qr = item.qrPos || {};
  return [
    item.nome || "",
    item.codigo || "",
    item.extra || "",
    item.preco || "",
    Number(item.quantidade || 1),
    item.impressora || "",
    Number(item.larguraMm || 50),
    Number(item.alturaMm || 30),
    item.direcao || "horizontal",
    numeroOuNulo(item.qrX ?? qr.x),
    numeroOuNulo(item.qrY ?? qr.y),
    numeroOuNulo(item.margemCima ?? margem.cima),
    numeroOuNulo(item.margemBaixo ?? margem.baixo),
    numeroOuNulo(item.margemEsquerda ?? margem.esquerda),
    numeroOuNulo(item.margemDireita ?? margem.direita),
  ];
}

async function listarProdutos(termo) {
  await iniciar();
  const q = String(termo || "").trim();
  if (usaPostgres()) {
    if (!q) {
      const resultado = await pool.query(
        "SELECT codigo, nome, ean FROM produtos WHERE categoria = 'tinta' ORDER BY nome"
      );
      return resultado.rows;
    }
    const like = `%${q}%`;
    const resultado = await pool.query(
      `SELECT codigo, nome, ean FROM produtos
       WHERE categoria = 'tinta' AND (nome ILIKE $1 OR codigo ILIKE $1 OR ean ILIKE $1)
       ORDER BY nome LIMIT 20`,
      [like]
    );
    return resultado.rows;
  }
  const banco = iniciarSqlite();
  if (!q) {
    return banco.prepare("SELECT codigo, nome, ean FROM produtos WHERE categoria = 'tinta' ORDER BY nome").all();
  }
  const like = `%${q}%`;
  return banco
    .prepare(
      `SELECT codigo, nome, ean FROM produtos
       WHERE categoria = 'tinta' AND (nome LIKE ? OR codigo LIKE ? OR ean LIKE ?)
       ORDER BY nome LIMIT 20`
    )
    .all(like, like, like);
}

async function contarProdutos() {
  await iniciar();
  if (usaPostgres()) {
    const resultado = await pool.query(
      "SELECT COUNT(*)::int AS total FROM produtos WHERE categoria = 'tinta'"
    );
    return resultado.rows[0].total;
  }
  return iniciarSqlite()
    .prepare("SELECT COUNT(*) AS total FROM produtos WHERE categoria = 'tinta'")
    .get().total;
}

async function registrarImpressao(item) {
  await iniciar();
  const valores = dadosImpressao(item);
  if (usaPostgres()) {
    await pool.query(
      `INSERT INTO impressoes
        (nome, codigo, extra, preco, quantidade, impressora, largura_mm, altura_mm, direcao,
         qr_x, qr_y, margem_cima, margem_baixo, margem_esquerda, margem_direita)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15)`,
      valores
    );
    return;
  }
  iniciarSqlite()
    .prepare(
      `INSERT INTO impressoes
        (nome, codigo, extra, preco, quantidade, impressora, largura_mm, altura_mm, direcao,
         qr_x, qr_y, margem_cima, margem_baixo, margem_esquerda, margem_direita)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(...valores);
}

async function listarImpressoes(limite, termo) {
  await iniciar();
  const maximo = Math.max(1, Math.min(100, Number(limite || 50)));
  const q = String(termo || "").trim();
  const campos = `id, nome, codigo, extra, quantidade, impressora, largura_mm, altura_mm, direcao,
    qr_x, qr_y, margem_cima, margem_baixo, margem_esquerda, margem_direita, criado_em`;
  if (usaPostgres()) {
    if (!q) {
      const resultado = await pool.query(
        `SELECT ${campos} FROM impressoes ORDER BY id DESC LIMIT $1`,
        [maximo]
      );
      return resultado.rows.map(formatarData);
    }
    const resultado = await pool.query(
      `SELECT ${campos} FROM impressoes
       WHERE nome ILIKE $1 OR codigo ILIKE $1
       ORDER BY id DESC LIMIT $2`,
      [`%${q}%`, maximo]
    );
    return resultado.rows.map(formatarData);
  }
  const banco = iniciarSqlite();
  if (!q) {
    return banco.prepare(`SELECT ${campos} FROM impressoes ORDER BY id DESC LIMIT ?`).all(maximo);
  }
  const like = `%${q}%`;
  return banco
    .prepare(`SELECT ${campos} FROM impressoes WHERE nome LIKE ? OR codigo LIKE ? ORDER BY id DESC LIMIT ?`)
    .all(like, like, maximo);
}

function formatarData(item) {
  if (item.criado_em instanceof Date) {
    const data = item.criado_em;
    const pedaco = (n) => String(n).padStart(2, "0");
    item.criado_em = `${data.getFullYear()}-${pedaco(data.getMonth() + 1)}-${pedaco(data.getDate())} ${pedaco(data.getHours())}:${pedaco(data.getMinutes())}:${pedaco(data.getSeconds())}`;
  }
  return item;
}

async function limparImpressoes() {
  await iniciar();
  if (usaPostgres()) {
    await pool.query("DELETE FROM impressoes");
    return;
  }
  iniciarSqlite().exec("DELETE FROM impressoes");
}

async function substituirCatalogo(produtos) {
  const tintas = filtrarTintas(produtos);
  if (!tintas.length) {
    const erro = new Error("Nenhuma tinta encontrada nesse arquivo.");
    erro.status = 400;
    throw erro;
  }
  await iniciar();
  if (usaPostgres()) {
    const client = await pool.connect();
    try {
      await client.query("BEGIN");
      await client.query("DELETE FROM produtos");
      for (const item of tintas) {
        await client.query(
          "INSERT INTO produtos (codigo, nome, ean, categoria) VALUES ($1, $2, $3, 'tinta')",
          [item.codigo, item.nome, item.ean]
        );
      }
      await client.query("COMMIT");
    } catch (err) {
      await client.query("ROLLBACK");
      throw err;
    } finally {
      client.release();
    }
  } else {
    const banco = iniciarSqlite();
    const insert = banco.prepare(
      "INSERT INTO produtos (codigo, nome, ean, categoria) VALUES (?, ?, ?, 'tinta')"
    );
    banco.exec("BEGIN");
    try {
      banco.exec("DELETE FROM produtos");
      tintas.forEach((item) => insert.run(item.codigo, item.nome, item.ean));
      banco.exec("COMMIT");
    } catch (err) {
      banco.exec("ROLLBACK");
      throw err;
    }
  }
  try {
    if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
    fs.writeFileSync(SEED_FILE, JSON.stringify(tintas, null, 2), "utf8");
  } catch (_erro) {
    // No Render o disco pode ser temporário; o banco permanente continua valendo.
  }
  return tintas.length;
}

async function lerConfig() {
  await iniciar();
  const config = { empresa: "EtiquetaJá", larguraMm: 50, alturaMm: 30 };
  const linhas = usaPostgres()
    ? (await pool.query("SELECT chave, valor FROM configuracoes")).rows
    : iniciarSqlite().prepare("SELECT chave, valor FROM configuracoes").all();
  linhas.forEach((row) => {
    config[row.chave] = row.chave === "larguraMm" || row.chave === "alturaMm" ? Number(row.valor) : row.valor;
  });
  return config;
}

async function salvarConfig(settings) {
  await iniciar();
  const dados = {
    empresa: settings.empresa || "EtiquetaJá",
    larguraMm: String(settings.larguraMm || 50),
    alturaMm: String(settings.alturaMm || 30),
  };
  if (usaPostgres()) {
    for (const [chave, valor] of Object.entries(dados)) {
      await pool.query(
        `INSERT INTO configuracoes (chave, valor) VALUES ($1, $2)
         ON CONFLICT (chave) DO UPDATE SET valor = EXCLUDED.valor`,
        [chave, valor]
      );
    }
  } else {
    const upsert = iniciarSqlite().prepare(
      `INSERT INTO configuracoes (chave, valor) VALUES (?, ?)
       ON CONFLICT(chave) DO UPDATE SET valor = excluded.valor`
    );
    Object.entries(dados).forEach(([chave, valor]) => upsert.run(chave, valor));
  }
  return lerConfig();
}

async function contato() {
  const config = await lerConfig();
  return {
    telefone1: config.telefone1 || "+5511979974715",
    telefone2: config.telefone2 || "+5511987416900",
  };
}

function storageMode() {
  return usaPostgres() ? "postgres" : "sql";
}

module.exports = {
  iniciar,
  listarProdutos,
  contarProdutos,
  registrarImpressao,
  listarImpressoes,
  limparImpressoes,
  substituirCatalogo,
  lerConfig,
  salvarConfig,
  contato,
  storageMode,
  DB_FILE,
};
