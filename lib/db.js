const fs = require("fs");
const path = require("path");
const { DatabaseSync } = require("node:sqlite");

const DATA_DIR = path.join(__dirname, "..", "data");
const DB_FILE = path.join(DATA_DIR, "etiquetaja.db");

let db;

function abrir() {
  if (db) return db;
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
  db = new DatabaseSync(DB_FILE);
  db.exec(`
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
  const upsert = db.prepare(
    `INSERT INTO configuracoes (chave, valor) VALUES (?, ?)
     ON CONFLICT(chave) DO UPDATE SET valor = excluded.valor`
  );
  upsert.run("telefone1", "+5511979974715");
  upsert.run("telefone2", "+5511987416900");
  semearCatalogo(db);
  return db;
}

function semearCatalogo(banco) {
  const total = banco
    .prepare("SELECT COUNT(*) AS total FROM produtos WHERE categoria = 'tinta'")
    .get().total;
  if (total > 0) return;
  const seedFile = path.join(DATA_DIR, "tintas.json");
  if (!fs.existsSync(seedFile)) return;
  const tintas = JSON.parse(fs.readFileSync(seedFile, "utf8"));
  if (!Array.isArray(tintas) || !tintas.length) return;
  const insert = banco.prepare(
    "INSERT INTO produtos (codigo, nome, ean, categoria) VALUES (?, ?, ?, 'tinta')"
  );
  banco.exec("BEGIN");
  try {
    for (const item of tintas) {
      const nome = String(item.nome || "").trim();
      if (!nome) continue;
      insert.run(String(item.codigo || ""), nome, String(item.ean || ""));
    }
    banco.exec("COMMIT");
  } catch (err) {
    banco.exec("ROLLBACK");
    throw err;
  }
}

function listarProdutos(termo) {
  const banco = abrir();
  const q = String(termo || "").trim();
  if (!q) {
    return banco
      .prepare(
        "SELECT codigo, nome, ean FROM produtos WHERE categoria = 'tinta' ORDER BY nome"
      )
      .all();
  }
  const like = `%${q}%`;
  return banco
    .prepare(
      `SELECT codigo, nome, ean
       FROM produtos
       WHERE categoria = 'tinta'
         AND (nome LIKE ? OR codigo LIKE ? OR ean LIKE ?)
       ORDER BY nome
       LIMIT 20`
    )
    .all(like, like, like);
}

function contarProdutos() {
  return abrir()
    .prepare("SELECT COUNT(*) AS total FROM produtos WHERE categoria = 'tinta'")
    .get().total;
}

function registrarImpressao(item) {
  abrir()
    .prepare(
      `INSERT INTO impressoes
        (nome, codigo, preco, quantidade, impressora, largura_mm, altura_mm)
       VALUES (?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      item.nome || "",
      item.codigo || "",
      item.preco || "",
      Number(item.quantidade || 1),
      item.impressora || "",
      Number(item.larguraMm || 50),
      Number(item.alturaMm || 30)
    );
}

function lerConfig() {
  const rows = abrir().prepare("SELECT chave, valor FROM configuracoes").all();
  const config = { empresa: "EtiquetaJá", larguraMm: 50, alturaMm: 30 };
  for (const row of rows) {
    if (row.chave === "larguraMm" || row.chave === "alturaMm") {
      config[row.chave] = Number(row.valor);
    } else {
      config[row.chave] = row.valor;
    }
  }
  return config;
}

function salvarConfig(settings) {
  const banco = abrir();
  const upsert = banco.prepare(
    `INSERT INTO configuracoes (chave, valor) VALUES (?, ?)
     ON CONFLICT(chave) DO UPDATE SET valor = excluded.valor`
  );
  const dados = {
    empresa: settings.empresa || "EtiquetaJá",
    larguraMm: String(settings.larguraMm || 50),
    alturaMm: String(settings.alturaMm || 30),
  };
  for (const [chave, valor] of Object.entries(dados)) {
    upsert.run(chave, valor);
  }
  return lerConfig();
}

function contato() {
  const config = lerConfig();
  return {
    telefone1: config.telefone1 || "+5511979974715",
    telefone2: config.telefone2 || "+5511987416900",
  };
}

function storageMode() {
  return "sql";
}

module.exports = {
  abrir,
  listarProdutos,
  contarProdutos,
  registrarImpressao,
  lerConfig,
  salvarConfig,
  contato,
  storageMode,
  DB_FILE,
};
