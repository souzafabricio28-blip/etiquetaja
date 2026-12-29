const { getPin, signToken, isAuthenticated } = require("./auth");
const {
  listarProdutos,
  contarProdutos,
  registrarImpressao,
  contato,
  storageMode,
} = require("./db");
const { readStore, writeStore } = require("./store");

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
        tintas: contarProdutos(),
      });
    }

    if (req.method === "GET" && path === "/contato") {
      return res.json(contato());
    }

    if (req.method === "GET" && path === "/produtos") {
      const url = new URL(req.url, "http://localhost");
      const q = String(url.searchParams.get("q") || "").trim();
      return res.json(listarProdutos(q));
    }

    if (req.method === "POST" && path === "/impressoes") {
      registrarImpressao(req.body || {});
      return res.json({ ok: true });
    }

    if (req.method === "POST" && path === "/login") {
      const pin = String((req.body && req.body.pin) || "").trim();
      if (pin !== getPin()) {
        return res.status(401).json({ error: "Código incorreto." });
      }
      return res.json({ token: signToken() });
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
