const fs = require("fs");
const http = require("http");
const path = require("path");
const { URL } = require("url");
const { handleApi } = require("./lib/api");
const { iniciar } = require("./lib/db");

function loadEnv() {
  const envPath = path.join(__dirname, ".env");
  if (!fs.existsSync(envPath)) return;
  const lines = fs.readFileSync(envPath, "utf8").split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const idx = trimmed.indexOf("=");
    if (idx === -1) continue;
    const key = trimmed.slice(0, idx).trim();
    const value = trimmed.slice(idx + 1).trim();
    process.env[key] = value;
  }
}

loadEnv();

const PORT = Number(process.env.PORT || 3780);
const PUBLIC_DIR = path.join(__dirname, "public");

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".ico": "image/x-icon",
};

function send(res, status, body, headers = {}) {
  res.writeHead(status, headers);
  res.end(body);
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    req.on("data", (chunk) => chunks.push(chunk));
    req.on("end", () => {
      const raw = Buffer.concat(chunks).toString("utf8");
      if (!raw) return resolve({});
      try {
        resolve(JSON.parse(raw));
      } catch (err) {
        reject(err);
      }
    });
    req.on("error", reject);
  });
}

function serveStatic(req, res, pathname) {
  const safePath = pathname === "/" ? "/index.html" : pathname;
  const filePath = path.normalize(path.join(PUBLIC_DIR, safePath));
  if (!filePath.startsWith(PUBLIC_DIR)) {
    send(res, 403, "Acesso negado");
    return;
  }
  fs.readFile(filePath, (err, data) => {
    if (err) {
      fs.readFile(path.join(PUBLIC_DIR, "index.html"), (indexErr, indexData) => {
        if (indexErr) return send(res, 404, "Não encontrado");
        send(res, 200, indexData, { "Content-Type": MIME[".html"] });
      });
      return;
    }
    const ext = path.extname(filePath).toLowerCase();
    send(res, 200, data, {
      "Content-Type": MIME[ext] || "application/octet-stream",
      "Cache-Control": "no-store",
    });
  });
}

function wrapResponse(res) {
  const apiRes = {
    statusCode: 200,
    status(code) {
      apiRes.statusCode = code;
      return apiRes;
    },
    json(payload) {
      const body = JSON.stringify(payload);
      res.writeHead(apiRes.statusCode || 200, {
        "Content-Type": "application/json; charset=utf-8",
      });
      res.end(body);
    },
  };
  return apiRes;
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host || "localhost"}`);

  if (url.pathname.startsWith("/api")) {
    try {
      req.body = ["POST", "PUT", "PATCH"].includes(req.method)
        ? await readBody(req)
        : {};
    } catch (_err) {
      send(res, 400, JSON.stringify({ error: "JSON inválido" }), {
        "Content-Type": "application/json; charset=utf-8",
      });
      return;
    }
    req.url = url.pathname + url.search;
    await handleApi(req, wrapResponse(res));
    return;
  }

  serveStatic(req, res, url.pathname);
});

iniciar()
  .then(() => {
    server.listen(PORT, "0.0.0.0", () => {
      console.log(`EtiquetaJá rodando em http://localhost:${PORT}`);
    });
  })
  .catch((err) => {
    console.error(err);
    process.exit(1);
  });
