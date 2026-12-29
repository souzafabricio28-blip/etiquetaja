const { getPin, signToken } = require("../lib/auth");

module.exports = (req, res) => {
  if (req.method !== "POST") {
    res.status(405).json({ error: "Método não permitido" });
    return;
  }
  const pin = String((req.body && req.body.pin) || "").trim();
  if (pin !== getPin()) {
    res.status(401).json({ error: "Código incorreto." });
    return;
  }
  res.json({ token: signToken() });
};
