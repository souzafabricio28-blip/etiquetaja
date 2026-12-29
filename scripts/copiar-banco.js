const fs = require("fs");
const path = require("path");

const origem = "G:/inventario-qr/.env";
const destino = path.join(__dirname, "..", ".env");

if (!fs.existsSync(origem)) {
  console.log("origem-ausente");
  process.exit(1);
}

const texto = fs.readFileSync(origem, "utf8");
const linha = texto.split(/\r?\n/).find((l) => l.startsWith("DATABASE_URL="));
if (!linha || !linha.slice("DATABASE_URL=".length).trim()) {
  console.log("sem-database-url");
  process.exit(2);
}

let atual = fs.existsSync(destino) ? fs.readFileSync(destino, "utf8") : "";
if (/^DATABASE_URL=.*$/m.test(atual)) {
  atual = atual.replace(/^DATABASE_URL=.*$/m, linha);
} else {
  atual = `${atual.trim()}\n${linha}\n`;
}
fs.writeFileSync(destino, atual, "utf8");
console.log("banco-copiado");
