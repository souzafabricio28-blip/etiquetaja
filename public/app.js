const TOKEN_KEY = "etiquetaja_token";

const state = {
  token: localStorage.getItem(TOKEN_KEY) || "",
  data: { settings: {}, products: [], labels: [] },
  currentId: null,
  armazenamento: "local",
};

const $ = (id) => document.getElementById(id);

function uid() {
  return Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
}

function toast(msg) {
  const el = $("toast");
  el.textContent = msg;
  el.classList.remove("hidden");
  setTimeout(() => el.classList.add("hidden"), 2200);
}

function money(value) {
  const raw = String(value || "").trim();
  if (!raw) return "";
  if (raw.startsWith("R$")) return raw;
  return `R$ ${raw}`;
}

async function api(path, options = {}) {
  const headers = { "Content-Type": "application/json", ...(options.headers || {}) };
  if (state.token) headers.Authorization = `Bearer ${state.token}`;
  const res = await fetch(path, { ...options, headers });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(body.error || "Falha na comunicação");
  return body;
}

function showLogin() {
  $("login").classList.remove("hidden");
  $("app").classList.add("hidden");
}

function showApp() {
  $("login").classList.add("hidden");
  $("app").classList.remove("hidden");
}

function setView(name) {
  document.querySelectorAll(".view").forEach((el) => el.classList.add("hidden"));
  const view = $(`view-${name}`);
  if (view) view.classList.remove("hidden");
  document.querySelectorAll(".tabs button").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.view === name);
  });
}

function currentPreset() {
  return document.querySelector('input[name="preset"]:checked')?.value || "produto";
}

function readEditor() {
  return {
    id: state.currentId,
    nome: $("label-nome").value.trim(),
    larguraMm: Number($("label-largura").value || 50),
    alturaMm: Number($("label-altura").value || 30),
    preset: currentPreset(),
    produtoId: $("label-produto").value || "",
    campos: {
      nome: $("campo-nome").value.trim(),
      codigo: $("campo-codigo").value.trim(),
      ean: $("campo-ean").value.trim(),
      preco: $("campo-preco").value.trim(),
      extra: $("campo-extra").value.trim(),
    },
  };
}

function fillEditor(label) {
  $("label-nome").value = label?.nome || "";
  $("label-largura").value = label?.larguraMm || state.data.settings.larguraMm || 50;
  $("label-altura").value = label?.alturaMm || state.data.settings.alturaMm || 30;
  $("label-produto").value = label?.produtoId || "";
  $("campo-nome").value = label?.campos?.nome || "";
  $("campo-codigo").value = label?.campos?.codigo || "";
  $("campo-ean").value = label?.campos?.ean || "";
  $("campo-preco").value = label?.campos?.preco || "";
  $("campo-extra").value = label?.campos?.extra || "";
  $("campo-qtd").value = 1;
  const preset = label?.preset || "produto";
  const radio = document.querySelector(`input[name="preset"][value="${preset}"]`);
  if (radio) radio.checked = true;
  $("btn-excluir").style.display = label?.id ? "inline-flex" : "none";
  $("editor-title").textContent = label?.id ? "Editar etiqueta" : "Nova etiqueta";
  renderPreview();
}

function barcodeSvg(value) {
  if (!value) return "";
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  const digits = value.replace(/\D/g, "");
  const format = digits.length === 12 || digits.length === 13 ? "EAN13" : "CODE128";
  try {
    JsBarcode(svg, format === "EAN13" ? digits : value, {
      format,
      displayValue: true,
      fontSize: 12,
      height: 36,
      margin: 0,
      width: 1.4,
    });
    return svg.outerHTML;
  } catch (_err) {
    try {
      JsBarcode(svg, value, {
        format: "CODE128",
        displayValue: true,
        fontSize: 12,
        height: 36,
        margin: 0,
      });
      return svg.outerHTML;
    } catch (_err2) {
      return `<div class="meta">${value}</div>`;
    }
  }
}

function qrImg(value) {
  if (!value) return "";
  const qr = qrcode(0, "M");
  qr.addData(value);
  qr.make();
  return `<img alt="QR Code" src="${qr.createDataURL(4, 0)}" />`;
}

function labelHtml(label, empresa) {
  const c = label.campos || {};
  const nome = c.nome || label.nome || "Produto";
  const codigo = c.codigo || "";
  const ean = c.ean || c.codigo || "";
  const preco = money(c.preco);
  const extra = c.extra || "";
  const preset = label.preset || "produto";
  const w = Number(label.larguraMm || 50);
  const h = Number(label.alturaMm || 30);
  const nomeSize = Math.max(10, Math.min(18, w / 4));
  const precoSize = Math.max(14, Math.min(28, w / 3));

  let inner = `<div class="empresa">${empresa || ""}</div>`;
  if (preset === "preco") {
    inner += `<div class="nome" style="font-size:${nomeSize}px">${escapeHtml(nome)}</div>`;
    inner += `<div class="preco" style="font-size:${precoSize}px">${escapeHtml(preco)}</div>`;
    inner += `<div class="codes">${barcodeSvg(ean)}</div>`;
  } else if (preset === "qr") {
    inner += `<div class="nome" style="font-size:${nomeSize}px">${escapeHtml(nome)}</div>`;
    inner += `<div class="codes">${qrImg(ean || codigo || nome)}</div>`;
    inner += `<div class="meta">${escapeHtml(codigo || ean)}</div>`;
  } else if (preset === "completa") {
    inner += `<div class="nome" style="font-size:${nomeSize}px">${escapeHtml(nome)}</div>`;
    inner += `<div class="preco" style="font-size:${precoSize}px">${escapeHtml(preco)}</div>`;
    inner += `<div class="codes">${barcodeSvg(ean)}</div>`;
    inner += `<div class="meta">${escapeHtml([codigo, extra].filter(Boolean).join(" · "))}</div>`;
  } else {
    inner += `<div class="nome" style="font-size:${nomeSize}px">${escapeHtml(nome)}</div>`;
    inner += `<div class="codes">${barcodeSvg(ean)}</div>`;
    inner += `<div class="meta">${escapeHtml([codigo, extra].filter(Boolean).join(" · "))}</div>`;
  }

  return `<div class="label-sheet" style="width:${w}mm;height:${h}mm">${inner}</div>`;
}

function escapeHtml(value) {
  return String(value || "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function renderPreview() {
  const label = readEditor();
  const wrap = $("preview-wrap");
  wrap.innerHTML = labelHtml(label, state.data.settings.empresa).replace(
    'class="label-sheet"',
    'id="preview" class="label-sheet"'
  );
}

function renderLabels() {
  const list = $("lista-etiquetas");
  if (!state.data.labels.length) {
    list.innerHTML = `<div class="card"><h3>Nenhuma etiqueta ainda</h3><p class="muted">Clique em Nova etiqueta para começar.</p></div>`;
    return;
  }
  list.innerHTML = state.data.labels
    .map(
      (label) => `
      <article class="card">
        <h3>${escapeHtml(label.nome)}</h3>
        <p class="muted">${label.larguraMm} × ${label.alturaMm} mm · ${escapeHtml(label.preset)}</p>
        <div class="mini">${labelHtml(label, state.data.settings.empresa)}</div>
        <div class="actions">
          <button type="button" data-edit="${label.id}">Abrir</button>
          <button type="button" class="ghost" data-print="${label.id}">Imprimir</button>
        </div>
      </article>`
    )
    .join("");
}

function renderProducts() {
  const select = $("label-produto");
  select.innerHTML =
    `<option value="">Digitar na hora</option>` +
    state.data.products
      .map((p) => `<option value="${p.id}">${escapeHtml(p.nome)}</option>`)
      .join("");

  const wrap = $("lista-produtos");
  if (!state.data.products.length) {
    wrap.innerHTML = `<div class="panel"><p class="muted">Nenhum produto cadastrado.</p></div>`;
    return;
  }
  wrap.innerHTML = `
    <table>
      <thead><tr><th>Nome</th><th>Código</th><th>EAN</th><th>Preço</th><th></th></tr></thead>
      <tbody>
        ${state.data.products
          .map(
            (p) => `<tr>
              <td>${escapeHtml(p.nome)}</td>
              <td>${escapeHtml(p.codigo)}</td>
              <td>${escapeHtml(p.ean)}</td>
              <td>${escapeHtml(p.preco)}</td>
              <td><button type="button" class="ghost" data-del-prod="${p.id}">Excluir</button></td>
            </tr>`
          )
          .join("")}
      </tbody>
    </table>`;
}

function renderConfig() {
  $("cfg-empresa").value = state.data.settings.empresa || "";
  $("cfg-largura").value = state.data.settings.larguraMm || 50;
  $("cfg-altura").value = state.data.settings.alturaMm || 30;
}

function renderSync() {
  const map = {
    nuvem: "Salvo na nuvem",
    local: "Salvo neste computador",
    "nuvem-sem-banco": "Nuvem sem banco",
  };
  $("sync-status").textContent = map[state.armazenamento] || "Pronto";
}

async function loadData() {
  const data = await api("/api/data");
  state.data = {
    settings: data.settings || {},
    products: data.products || [],
    labels: data.labels || [],
  };
  state.armazenamento = data.armazenamento;
  renderSync();
  renderLabels();
  renderProducts();
  renderConfig();
}

async function saveData() {
  const saved = await api("/api/data", {
    method: "PUT",
    body: JSON.stringify(state.data),
  });
  state.armazenamento = saved.armazenamento;
  renderSync();
}

function applyProduct(id) {
  const product = state.data.products.find((p) => p.id === id);
  if (!product) return;
  $("campo-nome").value = product.nome || "";
  $("campo-codigo").value = product.codigo || "";
  $("campo-ean").value = product.ean || "";
  $("campo-preco").value = product.preco || "";
  if (!$("label-nome").value) $("label-nome").value = product.nome || "";
  renderPreview();
}

function openEditor(label) {
  state.currentId = label?.id || null;
  setView("editor");
  document.querySelectorAll(".tabs button").forEach((btn) => btn.classList.remove("active"));
  fillEditor(label);
}

async function saveLabel() {
  const label = readEditor();
  if (!label.nome) {
    toast("Dê um nome para a etiqueta.");
    return null;
  }
  if (label.id) {
    state.data.labels = state.data.labels.map((item) =>
      item.id === label.id ? { ...item, ...label, updatedAt: Date.now() } : item
    );
  } else {
    label.id = uid();
    label.updatedAt = Date.now();
    state.currentId = label.id;
    state.data.labels.unshift(label);
  }
  await saveData();
  renderLabels();
  toast("Etiqueta salva.");
  return label;
}

function printLabel(label, qty) {
  const copies = Math.max(1, Number(qty || 1));
  const empresa = state.data.settings.empresa;
  $("print-root").innerHTML = Array.from({ length: copies }, () => {
    return `<div class="print-page">${labelHtml(label, empresa)}</div>`;
  }).join("");

  const styleId = "print-page-size";
  let style = document.getElementById(styleId);
  if (!style) {
    style = document.createElement("style");
    style.id = styleId;
    document.head.appendChild(style);
  }
  style.textContent = `@page { size: ${label.larguraMm}mm ${label.alturaMm}mm; margin: 0; }`;
  window.print();
}

function parseCsv(text) {
  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  if (!lines.length) return [];
  const sep = lines[0].includes(";") ? ";" : ",";
  const header = lines[0].split(sep).map((h) => h.trim().toLowerCase());
  const hasHeader = header.includes("nome") || header.includes("ean");
  const rows = hasHeader ? lines.slice(1) : lines;
  return rows.map((line) => {
    const cols = line.split(sep).map((c) => c.trim());
    if (hasHeader) {
      const get = (name, idx) => cols[header.indexOf(name)] ?? cols[idx] ?? "";
      return {
        id: uid(),
        nome: get("nome", 0),
        codigo: get("codigo", 1),
        ean: get("ean", 2),
        preco: get("preco", 3),
      };
    }
    return { id: uid(), nome: cols[0] || "", codigo: cols[1] || "", ean: cols[2] || "", preco: cols[3] || "" };
  }).filter((p) => p.nome);
}

async function boot() {
  $("login-form").addEventListener("submit", async (event) => {
    event.preventDefault();
    $("login-error").textContent = "";
    try {
      const result = await api("/api/login", {
        method: "POST",
        body: JSON.stringify({ pin: $("pin").value }),
      });
      state.token = result.token;
      localStorage.setItem(TOKEN_KEY, state.token);
      showApp();
      await loadData();
      setView("etiquetas");
    } catch (err) {
      $("login-error").textContent = err.message;
    }
  });

  $("btn-logout").addEventListener("click", () => {
    state.token = "";
    localStorage.removeItem(TOKEN_KEY);
    showLogin();
  });

  document.querySelectorAll(".tabs button").forEach((btn) => {
    btn.addEventListener("click", () => setView(btn.dataset.view));
  });

  $("btn-nova").addEventListener("click", () => openEditor(null));
  $("btn-voltar").addEventListener("click", () => {
    setView("etiquetas");
    renderLabels();
  });

  $("editor-form").addEventListener("input", renderPreview);
  $("editor-form").addEventListener("change", renderPreview);
  $("label-produto").addEventListener("change", (event) => applyProduct(event.target.value));
  $("editor-form").addEventListener("submit", async (event) => {
    event.preventDefault();
    await saveLabel();
  });
  $("btn-imprimir").addEventListener("click", async () => {
    const saved = await saveLabel();
    if (saved) printLabel(saved, $("campo-qtd").value);
  });
  $("btn-excluir").addEventListener("click", async () => {
    if (!state.currentId) return;
    state.data.labels = state.data.labels.filter((item) => item.id !== state.currentId);
    await saveData();
    setView("etiquetas");
    renderLabels();
    toast("Etiqueta excluída.");
  });

  $("lista-etiquetas").addEventListener("click", (event) => {
    const editId = event.target.dataset.edit;
    const printId = event.target.dataset.print;
    if (editId) openEditor(state.data.labels.find((item) => item.id === editId));
    if (printId) {
      const label = state.data.labels.find((item) => item.id === printId);
      if (label) printLabel(label, 1);
    }
  });

  $("produto-form").addEventListener("submit", async (event) => {
    event.preventDefault();
    state.data.products.unshift({
      id: uid(),
      nome: $("prod-nome").value.trim(),
      codigo: $("prod-codigo").value.trim(),
      ean: $("prod-ean").value.trim(),
      preco: $("prod-preco").value.trim(),
    });
    event.target.reset();
    await saveData();
    renderProducts();
    toast("Produto adicionado.");
  });

  $("lista-produtos").addEventListener("click", async (event) => {
    const id = event.target.dataset.delProd;
    if (!id) return;
    state.data.products = state.data.products.filter((p) => p.id !== id);
    await saveData();
    renderProducts();
  });

  $("csv-file").addEventListener("change", async (event) => {
    const file = event.target.files[0];
    if (!file) return;
    const text = await file.text();
    const imported = parseCsv(text);
    state.data.products = [...imported, ...state.data.products];
    await saveData();
    renderProducts();
    toast(`${imported.length} produto(s) importado(s).`);
    event.target.value = "";
  });

  $("config-form").addEventListener("submit", async (event) => {
    event.preventDefault();
    state.data.settings = {
      empresa: $("cfg-empresa").value.trim() || "EtiquetaJá",
      larguraMm: Number($("cfg-largura").value || 50),
      alturaMm: Number($("cfg-altura").value || 30),
    };
    await saveData();
    toast("Configuração salva.");
  });

  if (!state.token) {
    showLogin();
    return;
  }
  try {
    showApp();
    await loadData();
    setView("etiquetas");
  } catch (_err) {
    state.token = "";
    localStorage.removeItem(TOKEN_KEY);
    showLogin();
  }
}

boot();
