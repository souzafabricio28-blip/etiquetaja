import json
from pathlib import Path

import openpyxl

origem = Path(r"C:\Users\souza\Documents\produtos omie 21092026\lista_produtos_RToficial.xlsx")
destino = Path(r"G:\EtiquetaJa\data\produtos.json")

wb = openpyxl.load_workbook(origem, read_only=True, data_only=True)
ws = wb["Lista Unica"]
produtos = []
vistos = set()

for i, row in enumerate(ws.iter_rows(values_only=True)):
    if i == 0:
        continue
    codigo = str(row[0] or "").strip()
    nome = str(row[1] or "").strip()
    ean = str(row[3] or "").strip()
    if not nome:
        continue
    chave = (codigo, nome)
    if chave in vistos:
        continue
    vistos.add(chave)
    produtos.append({
        "codigo": codigo,
        "nome": nome,
        "ean": ean if ean and ean.lower() != "none" else "",
    })

wb.close()
destino.parent.mkdir(parents=True, exist_ok=True)
destino.write_text(json.dumps(produtos, ensure_ascii=False), encoding="utf-8")
print(f"produtos={len(produtos)}")
print(f"com_ean={sum(1 for p in produtos if p['ean'])}")
