const zlib = require("zlib");

function abrirZip(buffer) {
  const arquivos = {};
  const eocd = buffer.lastIndexOf(Buffer.from([0x50, 0x4b, 0x05, 0x06]));
  if (eocd < 0) return arquivos;
  const total = buffer.readUInt16LE(eocd + 10);
  let pos = buffer.readUInt32LE(eocd + 16);
  for (let i = 0; i < total; i += 1) {
    if (buffer.readUInt32LE(pos) !== 0x02014b50) break;
    const metodo = buffer.readUInt16LE(pos + 10);
    const tamanho = buffer.readUInt32LE(pos + 20);
    const nomeLen = buffer.readUInt16LE(pos + 28);
    const extraLen = buffer.readUInt16LE(pos + 30);
    const comentarioLen = buffer.readUInt16LE(pos + 32);
    const local = buffer.readUInt32LE(pos + 42);
    const nome = buffer.toString("utf8", pos + 46, pos + 46 + nomeLen);
    const localNome = buffer.readUInt16LE(local + 26);
    const localExtra = buffer.readUInt16LE(local + 28);
    const inicio = local + 30 + localNome + localExtra;
    const comprimido = buffer.subarray(inicio, inicio + tamanho);
    let conteudo = Buffer.alloc(0);
    if (metodo === 0) conteudo = comprimido;
    else if (metodo === 8) conteudo = zlib.inflateRawSync(comprimido);
    arquivos[nome] = conteudo;
    pos += 46 + nomeLen + extraLen + comentarioLen;
  }
  return arquivos;
}

function textoXml(xml, tag) {
  const partes = [];
  const regex = new RegExp(`<${tag}[^>]*>([\\s\\S]*?)</${tag}>`, "g");
  let achou = regex.exec(xml);
  while (achou) {
    partes.push(achou[1]);
    achou = regex.exec(xml);
  }
  return partes;
}

function decodificar(texto) {
  return String(texto || "")
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&amp;/g, "&");
}

function textosCompartilhados(xml) {
  return textoXml(xml, "si").map((item) => decodificar(textoXml(item, "t").join("")));
}

function coluna(referencia) {
  const letras = String(referencia || "").replace(/\d/g, "");
  let numero = 0;
  for (const letra of letras) numero = numero * 26 + (letra.charCodeAt(0) - 64);
  return numero - 1;
}

function celulas(xml, compartilhados) {
  const linhas = new Map();
  const regex = /<c\b([^>]*)>([\s\S]*?)<\/c>/g;
  let achou = regex.exec(xml);
  while (achou) {
    const atributos = achou[1];
    const corpo = achou[2];
    const referencia = (atributos.match(/\br="([^"]+)"/) || [])[1] || "";
    const tipo = (atributos.match(/\bt="([^"]+)"/) || [])[1] || "";
    const linha = Number((referencia.match(/\d+/) || ["0"])[0]);
    const col = coluna(referencia);
    let valor = "";
    if (tipo === "inlineStr") valor = decodificar(textoXml(corpo, "t").join(""));
    else {
      const bruto = (corpo.match(/<v>([\s\S]*?)<\/v>/) || [])[1] || "";
      valor = tipo === "s" ? compartilhados[Number(bruto)] || "" : bruto;
    }
    if (!linhas.has(linha)) linhas.set(linha, []);
    linhas.get(linha)[col] = String(valor || "").trim();
    achou = regex.exec(xml);
  }
  return [...linhas.entries()].sort((a, b) => a[0] - b[0]).map((item) => item[1]);
}

function abaDesejada(arquivos) {
  const livro = (arquivos["xl/workbook.xml"] || Buffer.alloc(0)).toString("utf8");
  const rels = (arquivos["xl/_rels/workbook.xml.rels"] || Buffer.alloc(0)).toString("utf8");
  const abas = [...livro.matchAll(/<sheet\b[^>]*name="([^"]+)"[^>]*r:id="([^"]+)"/g)].map((item) => ({
    nome: item[1],
    id: item[2],
  }));
  const escolhida = abas.find((aba) => aba.nome === "Lista Unica") || abas[0];
  if (!escolhida) return "";
  const relacao = [...rels.matchAll(/<Relationship\b[^>]*Id="([^"]+)"[^>]*Target="([^"]+)"/g)].find(
    (item) => item[1] === escolhida.id
  );
  if (!relacao) return "";
  const alvo = relacao[2].replace(/^\//, "");
  return alvo.startsWith("xl/") ? alvo : `xl/${alvo}`;
}

function lerPlanilha(buffer) {
  const arquivos = abrirZip(buffer);
  const compartilhados = textosCompartilhados(
    (arquivos["xl/sharedStrings.xml"] || Buffer.alloc(0)).toString("utf8")
  );
  const caminho = abaDesejada(arquivos);
  const xml = (arquivos[caminho] || Buffer.alloc(0)).toString("utf8");
  const linhas = celulas(xml, compartilhados);
  const produtos = [];
  const vistos = new Set();
  linhas.slice(1).forEach((linha) => {
    const codigo = String(linha[0] || "").trim();
    const nome = String(linha[1] || "").trim();
    let ean = String(linha[3] || "").trim();
    if (ean.toLowerCase() === "none") ean = "";
    if (!nome) return;
    const chave = `${codigo}|${nome}`;
    if (vistos.has(chave)) return;
    vistos.add(chave);
    produtos.push({ codigo, nome, ean });
  });
  return produtos;
}

module.exports = { lerPlanilha };
