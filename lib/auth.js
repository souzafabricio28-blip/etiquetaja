const crypto = require("crypto");

function getSecret() {
  return process.env.ETIQUETAJA_SECRET || "etiquetaja-dev-secret";
}

function getPin() {
  return String(process.env.ETIQUETAJA_PIN || "rttintas");
}

function signToken() {
  const payload = Buffer.from(
    JSON.stringify({ ok: true, iat: Date.now() })
  ).toString("base64url");
  const sig = crypto.createHmac("sha256", getSecret()).update(payload).digest("base64url");
  return `${payload}.${sig}`;
}

function verifyToken(token) {
  if (!token || typeof token !== "string" || !token.includes(".")) return false;
  const [payload, sig] = token.split(".");
  const expected = crypto.createHmac("sha256", getSecret()).update(payload).digest("base64url");
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

function readBearer(req) {
  const header = req.headers.authorization || "";
  if (header.startsWith("Bearer ")) return header.slice(7);
  return req.headers["x-etiquetaja-token"] || "";
}

function isAuthenticated(req) {
  return verifyToken(readBearer(req));
}

module.exports = { getPin, signToken, verifyToken, readBearer, isAuthenticated };
