const $ = (id) => document.getElementById(id);

let produtos = [];
let modo = "catalogo";
let contato = {
  telefone1: "+5511979974715",
  telefone2: "+5511987416900",
};

function tamanhoAtual() {
  const [ladoA, ladoB] = $("tamanho").value.split("x").map(Number);
  const maior = Math.max(ladoA, ladoB);
  const menor = Math.min(ladoA, ladoB);
  const direcao = $("direcao").value;
  let larguraMm = direcao === "vertical" ? menor : maior;
  let alturaMm = direcao === "vertical" ? maior : menor;
  if (larguraMm > 104) {
    larguraMm = menor;
    alturaMm = maior;
  }
  return { larguraMm, alturaMm, direcao };
}

function maiuscula(texto) {
  return String(texto || "").toLocaleUpperCase("pt-BR");
}

function aplicarMaiuscula(campo) {
  const inicio = campo.selectionStart;
  const fim = campo.selectionEnd;
  const novo = maiuscula(campo.value);
  if (campo.value === novo) return;
  campo.value = novo;
  if (inicio !== null && fim !== null) campo.setSelectionRange(inicio, fim);
}

function dados() {
  return {
    nome: maiuscula($("nome").value.trim()),
    codigo: maiuscula($("codigo").value.trim()),
    extra: maiuscula($("extra").value.trim()),
    qtd: Math.max(1, Number($("qtd").value || 1)),
    impressora: $("impressora").value,
    ...tamanhoAtual(),
  };
}

function atualizarRotulosTamanho() {
  const vertical = $("direcao").value === "vertical";
  Array.from($("tamanho").options).forEach((opcao) => {
    const [ladoA, ladoB] = opcao.value.split("x").map(Number);
    const maior = Math.max(ladoA, ladoB);
    const menor = Math.min(ladoA, ladoB);
    let largura = vertical ? menor : maior;
    let altura = vertical ? maior : menor;
    if (largura > 104) {
      largura = menor;
      altura = maior;
    }
    opcao.textContent = `${largura} × ${altura} mm`;
  });
}

function escapar(texto) {
  return String(texto || "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function medidasEtiqueta(item) {
  const lado = Math.min(item.larguraMm, item.alturaMm);
  if (lado <= 30) {
    return { qr: 11, barra: 22, fonte: 9, nome: 10 };
  }
  if (lado <= 50) {
    return { qr: 14, barra: 28, fonte: 10, nome: 12 };
  }
  return { qr: 28, barra: 48, fonte: 14, nome: 18 };
}

function codigoBarras(valor, medidas) {
  if (!valor) return "";
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  const numeros = valor.replace(/\D/g, "");
  const formato = numeros.length === 12 || numeros.length === 13 ? "EAN13" : "CODE128";
  try {
    JsBarcode(svg, formato === "EAN13" ? numeros : valor, {
      format: formato,
      displayValue: true,
      fontSize: medidas.fonte,
      height: medidas.barra,
      margin: 0,
      width: 1.2,
    });
    return svg.outerHTML;
  } catch (_erro) {
    try {
      JsBarcode(svg, valor, {
        format: "CODE128",
        displayValue: true,
        fontSize: medidas.fonte,
        height: medidas.barra,
        margin: 0,
      });
      return svg.outerHTML;
    } catch (_erro2) {
      return `<div class="meta">${escapar(valor)}</div>`;
    }
  }
}

function textoQr() {
  return [
    "BEGIN:VCARD",
    "VERSION:3.0",
    "FN:Contato",
    `TEL;TYPE=CELL:${contato.telefone1}`,
    `TEL;TYPE=CELL:${contato.telefone2}`,
    "END:VCARD",
  ].join("\n");
}

function qrCodeHtml() {
  try {
    const qr = qrcode(0, "M");
    qr.addData(textoQr());
    qr.make();
    return `<div class="qr">${qr.createSvgTag({ cellSize: 2, margin: 1, scalable: true })}</div>`;
  } catch (_erro) {
    return "";
  }
}

function etiquetaHtml(item) {
  const nome = item.nome || "Produto";
  const medidas = medidasEtiqueta(item);
  return `
    <div class="etiqueta ${item.direcao}${item.larguraMm < 45 ? " estreita" : ""}" style="width:${item.larguraMm}mm;height:${item.alturaMm}mm;--qr:${medidas.qr}mm;--nome:${medidas.nome}px">
      <div class="nome">${escapar(nome)}</div>
      ${item.extra ? `<div class="extra">${escapar(item.extra)}</div>` : ""}
      <div class="rodape">
        <div class="barras">${codigoBarras(item.codigo, medidas)}</div>
        ${qrCodeHtml()}
      </div>
    </div>
  `;
}

function atualizarPrevia() {
  const item = dados();
  $("previa-wrap").innerHTML = etiquetaHtml(item);
  const etiqueta = $("previa-wrap").querySelector(".etiqueta");
  if (etiqueta) etiqueta.id = "previa";
  $("previa-titulo").textContent =
    `Prévia · ${item.larguraMm} × ${item.alturaMm} mm · ${item.direcao === "vertical" ? "Vertical" : "Horizontal"}`;
}

function definirModo(novoModo) {
  modo = novoModo;
  $("modo-catalogo").classList.toggle("ativo", modo === "catalogo");
  $("modo-avulsa").classList.toggle("ativo", modo === "avulsa");
  if (modo === "avulsa") {
    $("nome").placeholder = "Digite o nome da etiqueta";
    $("catalogo").textContent = "Etiqueta avulsa: edite o nome, o código e o texto extra.";
    mostrarSugestoes([]);
  } else {
    $("nome").placeholder = "Digite o nome ou o código";
    $("catalogo").textContent = produtos.length
      ? `${produtos.length} tintas carregadas do banco SQL. Depois de escolher, você pode editar.`
      : "Carregando tintas...";
  }
  $("nome").focus();
}

function nomeImpressora(valor) {
  return valor === "elgin" ? "Elgin L42" : "Zebra ZD220";
}

function atualizarDicaImpressora() {
  $("dica-impressora").textContent =
    `Na impressão, escolha a ${nomeImpressora($("impressora").value)} e use tamanho real.`;
}

async function imprimir() {
  const item = dados();
  if (!item.nome && !item.codigo) {
    $("nome").focus();
    return;
  }

  $("print-root").innerHTML = Array.from({ length: item.qtd }, () => {
    return `<div class="print-page">${etiquetaHtml(item)}</div>`;
  }).join("");

  let estilo = document.getElementById("print-page-size");
  if (!estilo) {
    estilo = document.createElement("style");
    estilo.id = "print-page-size";
    document.head.appendChild(estilo);
  }
  estilo.textContent = `@page { size: ${item.larguraMm}mm ${item.alturaMm}mm; margin: 0; }`;

  try {
    await fetch("/api/impressoes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        nome: item.extra ? `${item.nome} | ${item.extra}` : item.nome,
        codigo: item.codigo,
        quantidade: item.qtd,
        impressora: item.impressora,
        larguraMm: item.larguraMm,
        alturaMm: item.alturaMm,
      }),
    });
  } catch (_erro) {
    // A impressão segue mesmo se o histórico SQL falhar.
  }

  window.print();
}

function mostrarSugestoes(lista) {
  const box = $("sugestoes");
  if (!lista.length) {
    box.classList.add("hidden");
    box.innerHTML = "";
    return;
  }
  box.classList.remove("hidden");
  box.innerHTML = lista
    .map(
      (p, i) => `<button type="button" data-idx="${i}">
        ${escapar(p.nome)}
        <small>${escapar(p.ean || p.codigo)}</small>
      </button>`
    )
    .join("");
  box.querySelectorAll("button").forEach((btn) => {
    btn.addEventListener("click", () => escolherProduto(lista[Number(btn.dataset.idx)]));
  });
}

function escolherProduto(produto) {
  $("nome").value = maiuscula(produto.nome);
  $("codigo").value = maiuscula(produto.ean || produto.codigo);
  $("sugestoes").classList.add("hidden");
  atualizarPrevia();
}

function buscarProdutos(termo) {
  if (modo !== "catalogo") {
    mostrarSugestoes([]);
    return;
  }
  const q = termo.trim().toLowerCase();
  if (q.length < 2) {
    mostrarSugestoes([]);
    return;
  }
  const lista = produtos
    .filter((p) => `${p.nome} ${p.codigo} ${p.ean}`.toLowerCase().includes(q))
    .slice(0, 12);
  mostrarSugestoes(lista);
}

async function carregarProdutos() {
  try {
    const [respostaProdutos, respostaContato] = await Promise.all([
      fetch("/api/produtos"),
      fetch("/api/contato"),
    ]);
    produtos = await respostaProdutos.json();
    if (respostaContato.ok) contato = await respostaContato.json();
    definirModo(modo);
    atualizarPrevia();
  } catch (_erro) {
    $("catalogo").textContent = "Não foi possível carregar as tintas do banco SQL.";
  }
}

$("form").addEventListener("input", (event) => {
  if (["nome", "codigo", "extra"].includes(event.target.id)) {
    aplicarMaiuscula(event.target);
  }
  if (event.target.id === "nome") buscarProdutos($("nome").value);
  atualizarPrevia();
});
$("form").addEventListener("change", () => {
  atualizarRotulosTamanho();
  atualizarDicaImpressora();
  atualizarPrevia();
});
$("direcao").addEventListener("change", () => {
  atualizarRotulosTamanho();
  atualizarPrevia();
});
$("tamanho").addEventListener("change", () => {
  atualizarRotulosTamanho();
  atualizarPrevia();
});
$("modo-catalogo").addEventListener("click", () => definirModo("catalogo"));
$("modo-avulsa").addEventListener("click", () => definirModo("avulsa"));
$("form").addEventListener("submit", (event) => {
  event.preventDefault();
  imprimir();
});
$("limpar").addEventListener("click", () => {
  $("form").reset();
  $("qtd").value = 1;
  $("tamanho").value = "50x30";
  $("direcao").value = "horizontal";
  $("impressora").value = "zebra";
  mostrarSugestoes([]);
  definirModo(modo);
  atualizarRotulosTamanho();
  atualizarDicaImpressora();
  atualizarPrevia();
  $("nome").focus();
});

atualizarRotulosTamanho();
atualizarDicaImpressora();
definirModo("catalogo");
atualizarPrevia();
carregarProdutos();
$("nome").focus();
