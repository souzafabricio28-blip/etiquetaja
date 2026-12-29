const { storageMode } = require("../lib/store");

module.exports = (req, res) => {
  res.json({
    ok: true,
    nome: "EtiquetaJá",
    armazenamento: storageMode(),
  });
};
