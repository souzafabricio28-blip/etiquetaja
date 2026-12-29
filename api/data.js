const { isAuthenticated } = require("../lib/auth");
const { readStore, writeStore, storageMode } = require("../lib/store");

module.exports = async (req, res) => {
  if (!isAuthenticated(req)) {
    res.status(401).json({ error: "Acesso negado. Entre com o código." });
    return;
  }
  try {
    if (req.method === "GET") {
      const data = await readStore();
      res.json({ ...data, armazenamento: storageMode() });
      return;
    }
    if (req.method === "PUT") {
      const saved = await writeStore(req.body || {});
      res.json({ ...saved, armazenamento: storageMode() });
      return;
    }
    res.status(405).json({ error: "Método não permitido" });
  } catch (err) {
    res.status(err.status || 500).json({ error: err.message || "Erro interno" });
  }
};
