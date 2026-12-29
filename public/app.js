const $ = (id) => document.getElementById(id);

let produtos = [];
let modo = "catalogo";
let token = sessionStorage.getItem("etiquetaja-token") || "";
let qrPos = null;
let fila = [];
let impressoraAtual = "zebra";
let margens = {
  zebra: { cima: 2, baixo: 2, esquerda: 2, direita: 2 },
  elgin: { cima: 2, baixo: 2, esquerda: 2, direita: 2 },
};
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

function margemNumero(id) {
  const valor = Number($(id).value);
  if (!Number.isFinite(valor)) return 2;
  return Math.min(10, Math.max(0, valor));
}

function margensAtuais() {
  return {
    cima: margemNumero("margem-cima"),
    baixo: margemNumero("margem-baixo"),
    esquerda: margemNumero("margem-esquerda"),
    direita: margemNumero("margem-direita"),
  };
}

function aplicarMargensNaTela(margem) {
  $("margem-cima").value = margem.cima;
  $("margem-baixo").value = margem.baixo;
  $("margem-esquerda").value = margem.esquerda;
  $("margem-direita").value = margem.direita;
}

function guardarMargensDaImpressora() {
  margens[$("impressora").value] = margensAtuais();
}

function dados() {
  const item = {
    nome: maiuscula($("nome").value.trim()),
    codigo: maiuscula($("codigo").value.trim()),
    extra: maiuscula($("extra").value.trim()),
    qtd: Math.max(1, Number($("qtd").value || 1)),
    impressora: $("impressora").value,
    margem: margensAtuais(),
    ...tamanhoAtual(),
  };
  item.qrPos = posicaoQrAtual(item);
  return item;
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
  let medidas;
  if (lado <= 30) {
    medidas = { qr: 11, barra: 22, fonte: 9, nome: 10 };
  } else if (lado <= 50) {
    medidas = { qr: 14, barra: 28, fonte: 10, nome: 12 };
  } else {
    medidas = { qr: 28, barra: 48, fonte: 14, nome: 18 };
  }
  const tamanhoNome = String(item.nome || "").length;
  if (tamanhoNome > 42) medidas.nome = Math.max(8, medidas.nome - 2);
  if (tamanhoNome > 60) medidas.nome = Math.max(7, medidas.nome - 2);
  return medidas;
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

function posicaoQrPadrao(item) {
  const medidas = medidasEtiqueta(item);
  return {
    x: ((item.larguraMm - 2 - medidas.qr) / item.larguraMm) * 100,
    y: ((item.alturaMm - 2 - medidas.qr) / item.alturaMm) * 100,
  };
}

function limitarPosicaoQr(item, pos) {
  const medidas = medidasEtiqueta(item);
  const maxX = Math.max(0, ((item.larguraMm - medidas.qr) / item.larguraMm) * 100);
  const maxY = Math.max(0, ((item.alturaMm - medidas.qr) / item.alturaMm) * 100);
  return {
    x: Math.min(maxX, Math.max(0, Number(pos.x) || 0)),
    y: Math.min(maxY, Math.max(0, Number(pos.y) || 0)),
  };
}

function posicaoQrAtual(item) {
  return limitarPosicaoQr(item, (item && item.qrPos) || qrPos || posicaoQrPadrao(item));
}

function qrCodeHtml(item) {
  try {
    const qr = qrcode(0, "M");
    qr.addData(textoQr());
    qr.make();
    const pos = posicaoQrAtual(item);
    return `<div class="qr" style="left:${pos.x}%;top:${pos.y}%">${qr.createSvgTag({ cellSize: 2, margin: 1, scalable: true })}</div>`;
  } catch (_erro) {
    return "";
  }
}

function etiquetaHtml(item) {
  const nome = item.nome || "Produto";
  const medidas = medidasEtiqueta(item);
  const nomeLongo = nome.length > 42 ? " nome-longo" : "";
  const margem = item.margem || margensAtuais();
  return `
    <div class="etiqueta ${item.direcao}${item.larguraMm < 45 ? " estreita" : ""}" style="width:${item.larguraMm}mm;height:${item.alturaMm}mm;padding:${margem.cima}mm ${margem.direita}mm ${margem.baixo}mm ${margem.esquerda}mm;--qr:${medidas.qr}mm;--nome:${medidas.nome}px">
      <div class="nome${nomeLongo}">${escapar(nome)}</div>
      ${item.extra ? `<div class="extra">${escapar(item.extra)}</div>` : ""}
      <div class="rodape">
        <div class="barras">${codigoBarras(item.codigo, medidas)}</div>
      </div>
      ${qrCodeHtml(item)}
    </div>
  `;
}

function aplicarPosicaoQr(etiqueta, pos) {
  const qr = etiqueta && etiqueta.querySelector(".qr");
  if (!qr) return;
  qr.style.left = `${pos.x}%`;
  qr.style.top = `${pos.y}%`;
}

function ativarArrasteQr() {
  const etiqueta = $("previa");
  const qr = etiqueta && etiqueta.querySelector(".qr");
  if (!etiqueta || !qr) return;

  qr.addEventListener("pointerdown", (event) => {
    event.preventDefault();
    qr.classList.add("arrastando");
    qr.setPointerCapture(event.pointerId);

    const mover = (ev) => {
      const item = dados();
      const rect = etiqueta.getBoundingClientRect();
      const escalaX = rect.width / etiqueta.offsetWidth;
      const escalaY = rect.height / etiqueta.offsetHeight;
      const leftPx = (ev.clientX - rect.left) / escalaX - qr.offsetWidth / 2;
      const topPx = (ev.clientY - rect.top) / escalaY - qr.offsetHeight / 2;
      qrPos = limitarPosicaoQr(item, {
        x: (leftPx / etiqueta.offsetWidth) * 100,
        y: (topPx / etiqueta.offsetHeight) * 100,
      });
      aplicarPosicaoQr(etiqueta, qrPos);
    };

    const soltar = () => {
      qr.classList.remove("arrastando");
      qr.removeEventListener("pointermove", mover);
      qr.removeEventListener("pointerup", soltar);
      qr.removeEventListener("pointercancel", soltar);
      salvarPreferencias();
    };

    qr.addEventListener("pointermove", mover);
    qr.addEventListener("pointerup", soltar);
    qr.addEventListener("pointercancel", soltar);
  });
}

function ajustarAreaPrevia() {
  const painel = document.querySelector(".previa-caixa");
  const wrap = $("previa-wrap");
  if (!painel || !wrap || $("painel-etiquetas").classList.contains("hidden")) return;
  const topo = Math.max(painel.getBoundingClientRect().top, 12);
  const alturaPainel = Math.max(280, window.innerHeight - topo - 12);
  painel.style.maxHeight = `${alturaPainel}px`;
  const titulo = painel.querySelector(".previa-titulo");
  const dica = painel.querySelector(".dica");
  const usado =
    (titulo ? titulo.offsetHeight : 0) +
    (dica ? dica.offsetHeight : 0) +
    52;
  wrap.style.height = `${Math.max(220, alturaPainel - usado)}px`;
}

function ajustarEscalaPrevia() {
  ajustarAreaPrevia();
  const wrap = $("previa-wrap");
  const caixa = wrap.querySelector(".previa-escala");
  const etiqueta = wrap.querySelector(".etiqueta");
  if (!caixa || !etiqueta) return;
  etiqueta.style.transform = "none";
  const largura = etiqueta.offsetWidth;
  const altura = etiqueta.offsetHeight;
  if (!largura || !altura) return;
  const estilo = getComputedStyle(wrap);
  const padX = parseFloat(estilo.paddingLeft) + parseFloat(estilo.paddingRight);
  const padY = parseFloat(estilo.paddingTop) + parseFloat(estilo.paddingBottom);
  const maxLargura = Math.max(120, wrap.clientWidth - padX);
  const maxAltura = Math.max(140, wrap.clientHeight - padY);
  const escala = Math.min(maxLargura / largura, maxAltura / altura);
  etiqueta.style.transform = `scale(${escala})`;
  caixa.style.width = `${Math.round(largura * escala)}px`;
  caixa.style.height = `${Math.round(altura * escala)}px`;
}

function atualizarPrevia() {
  const item = dados();
  $("previa-wrap").innerHTML = `<div class="previa-escala">${etiquetaHtml(item)}</div>`;
  const etiqueta = $("previa-wrap").querySelector(".etiqueta");
  if (etiqueta) etiqueta.id = "previa";
  $("previa-titulo").textContent =
    `Prévia · ${item.larguraMm} × ${item.alturaMm} mm · ${item.direcao === "vertical" ? "Vertical" : "Horizontal"}`;
  ajustarEscalaPrevia();
  ativarArrasteQr();
}

function abrirAba(nomeAba) {
  const historico = nomeAba === "historico";
  $("aba-etiquetas").classList.toggle("ativo", !historico);
  $("aba-historico").classList.toggle("ativo", historico);
  $("painel-etiquetas").classList.toggle("hidden", historico);
  $("painel-historico").classList.toggle("hidden", !historico);
  if (historico) {
    carregarHistorico();
  } else {
    ajustarEscalaPrevia();
    $("nome").focus();
  }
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
    $("nome").placeholder = "Digite o nome, o código ou bipe o leitor";
    $("catalogo").textContent = produtos.length
      ? `${produtos.length} tintas carregadas do banco SQL. Depois de escolher, você pode editar.`
      : "Carregando tintas...";
  }
  salvarPreferencias();
  $("nome").focus();
}

function nomeImpressora(valor) {
  return valor === "elgin" ? "Elgin L42" : "Zebra ZD220";
}

function atualizarDicaImpressora() {
  $("dica-impressora").textContent =
    `Na impressão, escolha a ${nomeImpressora($("impressora").value)} e use tamanho real.`;
}

function salvarPreferencias() {
  localStorage.setItem(
    "etiquetaja-prefs",
    JSON.stringify({
      impressora: $("impressora").value,
      tamanho: $("tamanho").value,
      direcao: $("direcao").value,
      qtd: $("qtd").value,
      modo,
      qrPos,
      margens,
    })
  );
}

function carregarPreferencias() {
  try {
    const prefs = JSON.parse(localStorage.getItem("etiquetaja-prefs") || "{}");
    if (prefs.impressora) $("impressora").value = prefs.impressora;
    impressoraAtual = $("impressora").value;
    if (prefs.tamanho) $("tamanho").value = prefs.tamanho;
    if (prefs.direcao) $("direcao").value = prefs.direcao;
    if (prefs.qtd) $("qtd").value = prefs.qtd;
    if (prefs.modo) modo = prefs.modo;
    if (prefs.qrPos && Number.isFinite(prefs.qrPos.x) && Number.isFinite(prefs.qrPos.y)) {
      qrPos = { x: prefs.qrPos.x, y: prefs.qrPos.y };
    }
    if (prefs.margens) {
      ["zebra", "elgin"].forEach((nome) => {
        if (prefs.margens[nome]) margens[nome] = { ...margens[nome], ...prefs.margens[nome] };
      });
    }
    aplicarMargensNaTela(margens[$("impressora").value] || margens.zebra);
  } catch (_erro) {
    // Mantém o padrão se a preferência estiver inválida.
  }
}

function cabecalhos(extra) {
  return {
    Authorization: `Bearer ${token}`,
    ...(extra || {}),
  };
}

async function api(url, opcoes) {
  const resposta = await fetch(url, {
    ...(opcoes || {}),
    headers: cabecalhos((opcoes && opcoes.headers) || {}),
  });
  if (resposta.status === 401) {
    sair();
    throw new Error("Sessão expirada");
  }
  return resposta;
}

function confirmarImpressao(itens) {
  const faltas = [];
  if (itens.some((item) => !item.nome)) faltas.push("nome");
  if (itens.some((item) => !item.codigo)) faltas.push("código de barras");
  if (!faltas.length) return true;
  return confirm(`Há etiqueta sem ${faltas.join(" e ")}. Deseja imprimir mesmo assim?`);
}

function paginasDaFila(itens) {
  return itens.flatMap((item) =>
    Array.from({ length: item.qtd }, () => `<div class="print-page">${etiquetaHtml(item)}</div>`)
  );
}

async function imprimirItens(itens) {
  if (!itens.length) return;
  if (!confirmarImpressao(itens)) return;
  const tamanhos = new Set(itens.map((item) => `${item.larguraMm}x${item.alturaMm}`));
  if (tamanhos.size > 1) {
    alert("Para imprimir a fila, todas as etiquetas precisam ter o mesmo tamanho.");
    return;
  }
  const primeira = itens[0];
  $("print-root").innerHTML = paginasDaFila(itens).join("");

  let estilo = document.getElementById("print-page-size");
  if (!estilo) {
    estilo = document.createElement("style");
    estilo.id = "print-page-size";
    document.head.appendChild(estilo);
  }
  estilo.textContent = `@page { size: ${primeira.larguraMm}mm ${primeira.alturaMm}mm; margin: 0; }`;

  try {
    await api("/api/impressoes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        itens: itens.map((item) => ({
          nome: item.nome,
          codigo: item.codigo,
          extra: item.extra,
          quantidade: item.qtd,
          impressora: item.impressora,
          larguraMm: item.larguraMm,
          alturaMm: item.alturaMm,
          direcao: item.direcao,
          qrPos: item.qrPos,
          margem: item.margem,
        })),
      }),
    });
    await carregarHistorico();
  } catch (_erro) {
    // A impressão segue mesmo se o histórico SQL falhar.
  }

  window.print();
}

async function imprimir(itemPronto) {
  const item = itemPronto || dados();
  if (!item.nome && !item.codigo) {
    $("nome").focus();
    return;
  }
  await imprimirItens([item]);
}

function renderFila() {
  if (!fila.length) {
    $("fila").innerHTML = `<p class="dica">Nenhuma etiqueta na fila.</p>`;
    return;
  }
  $("fila").innerHTML = fila
    .map(
      (item, i) => `<div class="historico-item">
        <strong>${escapar(item.nome || "Etiqueta")}</strong>
        <small>${escapar(item.codigo || "sem código")} · ${item.qtd} un</small>
        <button type="button" class="secundario" data-idx="${i}">Tirar</button>
      </div>`
    )
    .join("");
  $("fila").querySelectorAll("button").forEach((btn) => {
    btn.addEventListener("click", () => {
      fila.splice(Number(btn.dataset.idx), 1);
      renderFila();
    });
  });
}

function adicionarFila() {
  const item = dados();
  if (!item.nome && !item.codigo) {
    $("nome").focus();
    return;
  }
  if (!confirmarImpressao([item])) return;
  fila.push(item);
  renderFila();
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

function buscarProdutoPorCodigo(valor) {
  const codigo = String(valor || "").trim().toLowerCase();
  if (!codigo) return null;
  return (
    produtos.find((p) => String(p.ean || "").toLowerCase() === codigo) ||
    produtos.find((p) => String(p.codigo || "").toLowerCase() === codigo) ||
    null
  );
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
  const [respostaProdutos, respostaContato] = await Promise.all([
    api("/api/produtos"),
    api("/api/contato"),
  ]);
  produtos = await respostaProdutos.json();
  if (respostaContato.ok) contato = await respostaContato.json();
  definirModo(modo);
  atualizarPrevia();
}

async function carregarHistorico() {
  try {
    const termo = $("busca-historico") ? $("busca-historico").value.trim() : "";
    const resposta = await api(`/api/impressoes?q=${encodeURIComponent(termo)}`);
    const lista = await resposta.json();
    if (!lista.length) {
      $("historico").innerHTML = `<p class="dica">Nenhuma impressão encontrada.</p>`;
      return;
    }
    $("historico").innerHTML = lista
      .map(
        (item, i) => `<button type="button" class="historico-item" data-idx="${i}">
          <strong>${escapar(item.nome || "Etiqueta")}</strong>
          <small>${escapar(item.codigo || "")} · ${item.quantidade || 1} un · ${escapar(item.criado_em || "")}</small>
        </button>`
      )
      .join("");
    $("historico").querySelectorAll("button").forEach((btn) => {
      btn.addEventListener("click", () => abrirImpressao(lista[Number(btn.dataset.idx)]));
    });
  } catch (_erro) {
    $("historico").innerHTML = `<p class="dica">Não foi possível carregar o histórico.</p>`;
  }
}

function tamanhoDeMedidas(largura, altura) {
  const a = Number(largura || 50);
  const b = Number(altura || 30);
  const chave = `${Math.max(a, b)}x${Math.min(a, b)}`;
  const existe = Array.from($("tamanho").options).some((opcao) => opcao.value === chave);
  return existe ? chave : "50x30";
}

function abrirImpressao(item) {
  abrirAba("etiquetas");
  $("nome").value = maiuscula(item.nome || "");
  $("codigo").value = maiuscula(item.codigo || "");
  $("extra").value = maiuscula(item.extra || "");
  $("qtd").value = item.quantidade || 1;
  $("impressora").value = item.impressora === "elgin" ? "elgin" : "zebra";
  $("direcao").value = item.direcao === "vertical" ? "vertical" : "horizontal";
  $("tamanho").value = tamanhoDeMedidas(item.largura_mm, item.altura_mm);
  if (item.qr_x !== null && item.qr_x !== undefined && item.qr_y !== null && item.qr_y !== undefined) {
    qrPos = { x: Number(item.qr_x), y: Number(item.qr_y) };
  }
  if (item.margem_cima !== null && item.margem_cima !== undefined) {
    const margem = {
      cima: Number(item.margem_cima),
      baixo: Number(item.margem_baixo),
      esquerda: Number(item.margem_esquerda),
      direita: Number(item.margem_direita),
    };
    margens[$("impressora").value] = margem;
    aplicarMargensNaTela(margem);
  } else {
    aplicarMargensNaTela(margens[$("impressora").value] || margens.zebra);
  }
  atualizarRotulosTamanho();
  atualizarDicaImpressora();
  salvarPreferencias();
  atualizarPrevia();
}

async function acordarSistema() {
  $("status-sistema").textContent = "Abrindo o sistema...";
  for (let i = 0; i < 20; i += 1) {
    try {
      const resposta = await fetch("/api/health", { cache: "no-store" });
      if (resposta.ok) {
        $("status-sistema").textContent = "Digite a senha para entrar.";
        return true;
      }
    } catch (_erro) {
      // O Render gratuito pode estar acordando.
    }
    $("status-sistema").textContent = "O servidor está acordando. Aguarde...";
    await new Promise((resolve) => setTimeout(resolve, 2000));
  }
  $("status-sistema").textContent = "Não foi possível abrir o sistema agora.";
  return false;
}

function mostrarLogin() {
  $("login").classList.remove("hidden");
  $("app").classList.add("hidden");
  $("senha").focus();
}

function mostrarApp() {
  $("login").classList.add("hidden");
  $("app").classList.remove("hidden");
}

function sair() {
  token = "";
  sessionStorage.removeItem("etiquetaja-token");
  mostrarLogin();
}

async function entrar(evento) {
  evento.preventDefault();
  $("login-erro").classList.add("hidden");
  try {
    const resposta = await fetch("/api/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ pin: $("senha").value.trim() }),
    });
    const dadosLogin = await resposta.json();
    if (!resposta.ok) {
      $("login-erro").classList.remove("hidden");
      $("senha").focus();
      return;
    }
    token = dadosLogin.token;
    sessionStorage.setItem("etiquetaja-token", token);
    mostrarApp();
    abrirAba("etiquetas");
    carregarPreferencias();
    atualizarRotulosTamanho();
    atualizarDicaImpressora();
    await carregarProdutos();
    await carregarHistorico();
  } catch (_erro) {
    $("status-sistema").textContent = "O servidor está acordando. Aguarde...";
    await acordarSistema();
  }
}

function lerArquivoBase64(arquivo) {
  return new Promise((resolve, reject) => {
    const leitor = new FileReader();
    leitor.onload = () => resolve(String(leitor.result || "").split(",")[1] || "");
    leitor.onerror = reject;
    leitor.readAsDataURL(arquivo);
  });
}

async function atualizarCatalogo(arquivo) {
  if (!arquivo) return;
  $("catalogo-status").textContent = "Atualizando catálogo...";
  const excel = /\.xlsx$/i.test(arquivo.name || "");
  const corpo = excel ? { planilha: await lerArquivoBase64(arquivo) } : { texto: await arquivo.text() };
  try {
    const resposta = await api("/api/catalogo", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(corpo),
    });
    const resultado = await resposta.json();
    if (!resposta.ok) {
      $("catalogo-status").textContent = resultado.error || "Não foi possível atualizar o catálogo.";
      return;
    }
    await carregarProdutos();
    $("catalogo-status").textContent = `${resultado.tintas} tintas atualizadas.`;
  } catch (_erro) {
    $("catalogo-status").textContent = "Não foi possível atualizar o catálogo.";
  }
}

$("form-login").addEventListener("submit", entrar);
$("form").addEventListener("input", (event) => {
  if (["nome", "codigo", "extra"].includes(event.target.id)) {
    aplicarMaiuscula(event.target);
  }
  if (event.target.id === "nome") buscarProdutos($("nome").value);
  atualizarPrevia();
});
$("form").addEventListener("change", (event) => {
  if (String(event.target.id || "").startsWith("margem-")) {
    guardarMargensDaImpressora();
  }
  if (event.target.id === "impressora") {
    margens[impressoraAtual] = margensAtuais();
    impressoraAtual = $("impressora").value;
    aplicarMargensNaTela(margens[impressoraAtual] || margens.zebra);
  }
  atualizarRotulosTamanho();
  atualizarDicaImpressora();
  salvarPreferencias();
  atualizarPrevia();
});
$("direcao").addEventListener("change", () => {
  atualizarRotulosTamanho();
  salvarPreferencias();
  atualizarPrevia();
});
$("tamanho").addEventListener("change", () => {
  atualizarRotulosTamanho();
  salvarPreferencias();
  atualizarPrevia();
});
$("modo-catalogo").addEventListener("click", () => definirModo("catalogo"));
$("modo-avulsa").addEventListener("click", () => definirModo("avulsa"));
$("aba-etiquetas").addEventListener("click", () => abrirAba("etiquetas"));
$("aba-historico").addEventListener("click", () => abrirAba("historico"));
$("form").addEventListener("submit", (event) => {
  event.preventDefault();
  imprimir();
});
$("adicionar-fila").addEventListener("click", adicionarFila);
$("imprimir-fila").addEventListener("click", () => imprimirItens(fila));
$("limpar-fila").addEventListener("click", () => {
  fila = [];
  renderFila();
});
$("sair").addEventListener("click", sair);
$("limpar-historico").addEventListener("click", async () => {
  if (!confirm("Apagar todo o histórico de impressões?")) return;
  await api("/api/impressoes", { method: "DELETE" });
  await carregarHistorico();
});
$("busca-historico").addEventListener("input", () => {
  carregarHistorico();
});
$("limpar").addEventListener("click", () => {
  $("nome").value = "";
  $("codigo").value = "";
  $("extra").value = "";
  mostrarSugestoes([]);
  definirModo(modo);
  atualizarPrevia();
  $("nome").focus();
});
$("arquivo-catalogo").addEventListener("change", (event) => {
  atualizarCatalogo(event.target.files[0]);
  event.target.value = "";
});
$("codigo").addEventListener("keydown", (event) => {
  if (event.key !== "Enter") return;
  event.preventDefault();
  const produto = buscarProdutoPorCodigo($("codigo").value);
  if (produto) escolherProduto(produto);
});
$("nome").addEventListener("keydown", (event) => {
  if (event.key !== "Enter") return;
  const produto = buscarProdutoPorCodigo($("nome").value);
  if (!produto) return;
  event.preventDefault();
  escolherProduto(produto);
});
window.addEventListener("resize", ajustarEscalaPrevia);
window.addEventListener("scroll", ajustarEscalaPrevia, { passive: true });

carregarPreferencias();
renderFila();
acordarSistema().then(async (ok) => {
  if (!ok) return;
  if (!token) {
    mostrarLogin();
    return;
  }
  try {
    mostrarApp();
    abrirAba("etiquetas");
    atualizarRotulosTamanho();
    atualizarDicaImpressora();
    await carregarProdutos();
    await carregarHistorico();
  } catch (_erro) {
    mostrarLogin();
  }
});
