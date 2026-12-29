const { lerConfig, salvarConfig, storageMode } = require("./db");

const EMPTY = {
  settings: {
    empresa: "EtiquetaJá",
    larguraMm: 50,
    alturaMm: 30,
  },
  products: [],
  labels: [],
};

function cloneEmpty() {
  return JSON.parse(JSON.stringify(EMPTY));
}

async function readStore() {
  return {
    settings: lerConfig(),
    products: [],
    labels: [],
  };
}

async function writeStore(data) {
  const settings = (data && data.settings) || EMPTY.settings;
  return {
    settings: salvarConfig(settings),
    products: [],
    labels: [],
  };
}

module.exports = { readStore, writeStore, storageMode, cloneEmpty };
