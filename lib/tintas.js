const EXCLUIR = [
  /\bFITA\b/,
  /\bLIXA\b/,
  /\bDISCO\b/,
  /\bROLO\b/,
  /\bTRINCHA\b/,
  /\bPINCEL\b/,
  /\bBROXA\b/,
  /\bESPATULA\b/,
  /\bDESEMPENADEIRA\b/,
  /\bDESEMPENADERIA\b/,
  /\bDESEMP\b/,
  /\bEXTENSOR\b/,
  /\bPROLONGADOR\b/,
  /\bCACAMBA\b/,
  /\bBANDEJA\b/,
  /\bGARFO\b/,
  /\bKIT DE PINTURA\b/,
  /\bKIT PINTURA\b/,
  /\bKIT 2 PECAS\b/,
  /\bCONJ\b/,
  /\bLIXADEIRA\b/,
  /\bLUVA\b/,
  /\bMASCARA\b/,
  /\bMISTURADOR\b/,
  /\bPAD\b/,
  /\bREFIL\b/,
  /\bRASPADOR\b/,
  /\bSACO\b/,
  /\bSUPORTE\b/,
  /\bESTILETE\b/,
  /\bASPIRADOR\b/,
  /\bSOPRADOR\b/,
  /\bMAQUINA\b/,
  /\bBICO\b/,
  /\bPISTOLA\b/,
  /\bCOADOR\b/,
  /\bMALHA\b/,
  /\bMOCHILA\b/,
  /\bAPLICADOR\b/,
  /\bABRE TRINCA\b/,
  /\bMASSA\b/,
  /\bSELADOR\b/,
  /\bSELADORA\b/,
  /\bFUNDO PREPARADOR\b/,
  /\bFUNDO PREP\b/,
  /\bFUNDO SINTETICO\b/,
  /\bFUNDO NIVELADOR\b/,
  /\bTHINNER\b/,
  /\bAGUARRAS\b/,
  /\bAGUA RAZ\b/,
  /\bDILUENTE\b/,
  /^(?!.*\b(TINTA|ESMALTE|PU |POLIURETANO|POLIESTER|VINILICO|WASH PRIMER|PRIMER)\b).*\bCATALISADOR\b/,
  /^(?!.*\b(TINTA|ESMALTE|PU |POLIURETANO|POLIESTER|VINILICO|WASH PRIMER|PRIMER)\b).*\bCATALIZADOR\b/,
  /\bENDURECEDOR\b/,
  /\bREMOVEDOR\b/,
  /\bTIRA TINTA\b/,
  /\bCOLA\b/,
  /\bSILICONE\b/,
  /\bSELANTE\b/,
  /\bVEDA\b/,
  /\bCERA\b/,
  /\bGESSO BRANCO\b/,
  /\bQUEROSENE\b/,
  /\bOLEO DE LINHACA\b/,
  /\bLUBRIF/,
  /\bDESINGRIPANTE\b/,
  /\bESTOPA\b/,
  /\bFIBRA DE LIMPEZA\b/,
  /\bFITILHO\b/,
  /\bLONA\b/,
  /\bMANTA\b/,
  /\bPARAF\b/,
  /\bFORRO\b/,
  /\bCANTINHO\b/,
  /\bCORDAO\b/,
  /\bCANALETA\b/,
  /\bMETALON\b/,
  /\bSARRAFO\b/,
  /\bPAPELAO\b/,
  /\bPANO\b/,
  /\bSALVA\b/,
  /\bESCOVA\b/,
  /\bBOINA\b/,
  /\bESPUMA EXPANSIVA\b/,
  /\bMATA MOFO\b/,
  /\bVIA PLUS\b/,
  /\bVIAPLUS\b/,
  /\bEMBALAGEM\b/,
  /\bRESINA P\/ LAMINACAO\b/,
  /\bALABASTINE\b/,
  /\bREPARA PAREDES\b/,
  /\bLIXA LIQUIDA\b/,
];

const INCLUIR = [
  /\bTINTA\b/,
  /\bESMALTE\b/,
  /\bESMALE\b/,
  /\bESM\b/,
  /\bVERNIZ\b/,
  /\bSPRAY\b/,
  /\bCOLORGIN\b/,
  /\bTEXTURA\b/,
  /\bCIMENTO QUEIMADO\b/,
  /\bCIMENTO QUEIMANDO\b/,
  /\bBRASCORTEN\b/,
  /\bKIT CIMENTO QUEIMADO\b/,
  /\bEPOXI\b/,
  /\bLOUSA\b/,
  /\bACRILICO\b/,
  /\bACRILAR\b/,
  /\bACRIL\b/,
  /\bCORALAR\b/,
  /\bCORALIT\b/,
  /\bDECORA\b/,
  /\bRENDE MUITO\b/,
  /\bRENDE E COBRE\b/,
  /\bRENOVA\b/,
  /\bSPARLACK\b/,
  /\bSOL & CHUVA\b/,
  /\bTOQUE\b/,
  /\bSEMPRE LIMPO\b/,
  /\bLIMPEZA TOTAL\b/,
  /\bTETO BRANCO\b/,
  /\bFACHADA\b/,
  /\bPROTECAO\b/,
  /\bPROTECAO TOTAL\b/,
  /\bDIRETO GESSO\b/,
  /\bBRASINIL\b/,
  /\bBRASIPLUS\b/,
  /\bBRASIFLEX\b/,
  /\bBRASPISO\b/,
  /\bINTERLIGHT PISO\b/,
  /\bPISO ACRIL/,
  /\bTINTA PISO\b/,
  /\bTINTA PARA PISO\b/,
  /\bSINTETICO AUTOMOTIVO\b/,
  /\bPOLIURETANO\b/,
  /\bPOLIESTER\b/,
  /\bBRASIMIX\b/,
  /\bCORANTE\b/,
  /\bFERROX\b/,
  /\bCONTRA FERRUGEM\b/,
  /\bZARCAO\b/,
  /\bGALVITE\b/,
  /\bGALVBRAS\b/,
  /\bWASH PRIMER\b/,
  /\bPRIMER\b/,
  /\bFUNDO CONVERTEDOR\b/,
  /\bFUNDO P\/GALVANIZADO\b/,
  /\bFUNDO P\/ GALVANIZADO\b/,
  /\bRESINA\b/,
  /\bBEM ESTAR\b/,
  /\bEFEITO CIMENTO\b/,
  /\bEFEITO MARMORE\b/,
  /\bVINILICO\b/,
  /\bGLITTER\b/,
  /\bSEDA ACET\b/,
  /\bLUKSCOLOR\b/,
];

function normalizar(texto) {
  return String(texto || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/\s+/g, " ")
    .toUpperCase()
    .trim();
}

function casa(padroes, nome) {
  return padroes.some((padrao) => padrao.test(nome));
}

function ehTinta(nome) {
  const n = normalizar(nome);
  if (casa(EXCLUIR, n)) return false;
  return casa(INCLUIR, n);
}

function filtrarTintas(produtos) {
  const tintas = [];
  const vistos = new Set();
  for (const item of produtos || []) {
    const nome = String(item.nome || "").trim();
    if (!nome || !ehTinta(nome)) continue;
    const codigo = String(item.codigo || "").trim();
    const ean = String(item.ean || "").trim();
    const chave = `${codigo}|${nome}|${ean}`;
    if (vistos.has(chave)) continue;
    vistos.add(chave);
    tintas.push({ codigo, nome, ean });
  }
  return tintas;
}

function lerCsv(texto) {
  const linhas = String(texto || "")
    .replace(/^\uFEFF/, "")
    .split(/\r?\n/)
    .map((linha) => linha.trim())
    .filter(Boolean);
  if (!linhas.length) return [];
  const sep = linhas[0].includes(";") ? ";" : ",";
  const cabeca = linhas[0].split(sep).map((c) =>
    c
      .trim()
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
  );
  const nomesCodigo = ["codigo", "cod", "sku"];
  const nomesNome = ["nome", "produto", "descricao", "descricao do produto"];
  const nomesEan = ["ean", "gtin", "codigo de barras", "codigodebarras", "barras"];
  const temCabeca = cabeca.some((c) => [...nomesCodigo, ...nomesNome, ...nomesEan].includes(c));
  const inicio = temCabeca ? 1 : 0;
  const idxCodigo = temCabeca ? cabeca.findIndex((c) => nomesCodigo.includes(c)) : 0;
  const idxNome = temCabeca ? cabeca.findIndex((c) => nomesNome.includes(c)) : 1;
  const idxEan = temCabeca ? cabeca.findIndex((c) => nomesEan.includes(c)) : 2;
  const produtos = [];
  for (const linha of linhas.slice(inicio)) {
    const cols = linha.split(sep).map((c) => c.trim().replace(/^"|"$/g, ""));
    const nome = cols[idxNome] || cols[0] || "";
    if (!nome) continue;
    produtos.push({
      codigo: idxCodigo >= 0 ? cols[idxCodigo] || "" : "",
      nome,
      ean: idxEan >= 0 ? cols[idxEan] || "" : "",
    });
  }
  return produtos;
}

module.exports = { ehTinta, filtrarTintas, lerCsv, normalizar };
