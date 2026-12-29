const { getPin, signToken, isAuthenticated } = require("./auth");
const {
  listarProdutos,
  contarProdutos,
  registrarImpressao,
  listarImpressoes,
  limparImpressoes,
  substituirCatalogo,
  contato,
  storageMode,
} = require("./db");
const { readStore, writeStore } = require("./store");
const { lerCsv } = require("./tintas");
const { lerPlanilha } = require("./planilha");

function exigirLogin(req, res) {
  if (isAuthenticated(req)) return true;
  res.status(401).json({ error: "Entre com a senha." });
  return false;
}

function sendError(res, err) {
  const status = err.status || 500;
  res.status(status).json({ error: err.message || "Erro interno" });
}

function getPath(req) {
  const raw = (req.url || "").split("?")[0];
  return raw.replace(/\/+$/, "") || "/";
}

async function handleApi(req, res) {
  const path = getPath(req).replace(/^\/api/, "") || "/";

  try {
    if (req.method === "GET" && (path === "/health" || path === "/")) {
      return res.json({
        ok: true,
        nome: "EtiquetaJá",
        armazenamento: storageMode(),
        tintas: await contarProdutos(),
      });
    }

    if (req.method === "POST" && path === "/login") {
      const pin = String((req.body && req.body.pin) || "").trim();
      if (pin !== getPin()) {
        return res.status(401).json({ error: "Senha incorreta." });
      }
      return res.json({ token: signToken() });
    }

    if (req.method === "GET" && path === "/contato") {
      if (!exigirLogin(req, res)) return;
      return res.json(await contato());
    }

    if (req.method === "GET" && path === "/produtos") {
      if (!exigirLogin(req, res)) return;
      const url = new URL(req.url, "http://localhost");
      const q = String(url.searchParams.get("q") || "").trim();
      return res.json(await listarProdutos(q));
    }

    if (req.method === "GET" && path === "/impressoes") {
      if (!exigirLogin(req, res)) return;
      const url = new URL(req.url, "http://localhost");
      const q = String(url.searchParams.get("q") || "").trim();
      return res.json(await listarImpressoes(100, q));
    }

    if (req.method === "POST" && path === "/impressoes") {
      if (!exigirLogin(req, res)) return;
      const itens = Array.isArray(req.body && req.body.itens) ? req.body.itens : [req.body || {}];
      for (const item of itens) await registrarImpressao(item);
      return res.json({ ok: true });
    }

    if (req.method === "DELETE" && path === "/impressoes") {
      if (!exigirLogin(req, res)) return;
      await limparImpressoes();
      return res.json({ ok: true });
    }

    if (req.method === "POST" && path === "/catalogo") {
      if (!exigirLogin(req, res)) return;
      const body = req.body || {};
      let produtos = Array.isArray(body.produtos) ? body.produtos : [];
      if (!produtos.length && body.planilha) {
        produtos = lerPlanilha(Buffer.from(String(body.planilha), "base64"));
      }
      if (!produtos.length && body.csv) produtos = lerCsv(body.csv);
      if (!produtos.length && body.texto) {
        const texto = String(body.texto).trim();
        produtos = texto.startsWith("[") ? JSON.parse(texto) : lerCsv(texto);
      }
      const total = await substituirCatalogo(produtos);
      return res.json({ ok: true, tintas: total });
    }

    if (path === "/data") {
      if (!isAuthenticated(req)) {
        return res.status(401).json({ error: "Acesso negado. Entre com o código." });
      }
      if (req.method === "GET") {
        const data = await readStore();
        return res.json({ ...data, armazenamento: storageMode() });
      }
      if (req.method === "PUT") {
        const saved = await writeStore(req.body || {});
        return res.json({ ...saved, armazenamento: storageMode() });
      }
      return res.status(405).json({ error: "Método não permitido" });
    }

    return res.status(404).json({ error: "Rota não encontrada" });
  } catch (err) {
    return sendError(res, err);
  }
}

module.exports = { handleApi };
