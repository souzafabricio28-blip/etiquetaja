import json
import re
import sqlite3
import unicodedata
from pathlib import Path

ROOT = Path(r"G:\EtiquetaJa")
ORIGEM = ROOT / "data" / "produtos.json"
BANCO = ROOT / "data" / "etiquetaja.db"
RELATORIO = ROOT / "data" / "tintas-relatorio.txt"

EXCLUIR = [
    r"\bFITA\b",
    r"\bLIXA\b",
    r"\bDISCO\b",
    r"\bROLO\b",
    r"\bTRINCHA\b",
    r"\bPINCEL\b",
    r"\bBROXA\b",
    r"\bESPATULA\b",
    r"\bDESEMPENADEIRA\b",
    r"\bDESEMPENADERIA\b",
    r"\bDESEMP\b",
    r"\bEXTENSOR\b",
    r"\bPROLONGADOR\b",
    r"\bCACAMBA\b",
    r"\bBANDEJA\b",
    r"\bGARFO\b",
    r"\bKIT DE PINTURA\b",
    r"\bKIT PINTURA\b",
    r"\bKIT 2 PECAS\b",
    r"\bCONJ\b",
    r"\bLIXADEIRA\b",
    r"\bLUVA\b",
    r"\bMASCARA\b",
    r"\bMISTURADOR\b",
    r"\bPAD\b",
    r"\bREFIL\b",
    r"\bRASPADOR\b",
    r"\bSACO\b",
    r"\bSUPORTE\b",
    r"\bESTILETE\b",
    r"\bASPIRADOR\b",
    r"\bSOPRADOR\b",
    r"\bMAQUINA\b",
    r"\bBICO\b",
    r"\bPISTOLA\b",
    r"\bCOADOR\b",
    r"\bMALHA\b",
    r"\bMOCHILA\b",
    r"\bAPLICADOR\b",
    r"\bABRE TRINCA\b",
    r"\bMASSA\b",
    r"\bSELADOR\b",
    r"\bSELADORA\b",
    r"\bFUNDO PREPARADOR\b",
    r"\bFUNDO PREP\b",
    r"\bFUNDO SINTETICO\b",
    r"\bFUNDO NIVELADOR\b",
    r"\bTHINNER\b",
    r"\bAGUARRAS\b",
    r"\bAGUA RAZ\b",
    r"\bDILUENTE\b",
    r"^(?!.*\b(TINTA|ESMALTE|PU |POLIURETANO|POLIESTER|VINILICO|WASH PRIMER|PRIMER)\b).*\bCATALISADOR\b",
    r"^(?!.*\b(TINTA|ESMALTE|PU |POLIURETANO|POLIESTER|VINILICO|WASH PRIMER|PRIMER)\b).*\bCATALIZADOR\b",
    r"\bENDURECEDOR\b",
    r"\bREMOVEDOR\b",
    r"\bTIRA TINTA\b",
    r"\bCOLA\b",
    r"\bSILICONE\b",
    r"\bSELANTE\b",
    r"\bVEDA\b",
    r"\bCERA\b",
    r"\bGESSO BRANCO\b",
    r"\bQUEROSENE\b",
    r"\bOLEO DE LINHACA\b",
    r"\bLUBRIF",
    r"\bDESINGRIPANTE\b",
    r"\bESTOPA\b",
    r"\bFIBRA DE LIMPEZA\b",
    r"\bFITILHO\b",
    r"\bLONA\b",
    r"\bMANTA\b",
    r"\bPARAF\b",
    r"\bFORRO\b",
    r"\bCANTINHO\b",
    r"\bCORDAO\b",
    r"\bCANALETA\b",
    r"\bMETALON\b",
    r"\bSARRAFO\b",
    r"\bPAPELAO\b",
    r"\bPANO\b",
    r"\bSALVA\b",
    r"\bESCOVA\b",
    r"\bBOINA\b",
    r"\bESPUMA EXPANSIVA\b",
    r"\bMATA MOFO\b",
    r"\bVIA PLUS\b",
    r"\bVIAPLUS\b",
    r"\bEMBALAGEM\b",
    r"\bRESINA P/ LAMINACAO\b",
    r"\bALABASTINE\b",
    r"\bREPARA PAREDES\b",
    r"\bLIXA LIQUIDA\b",
]

INCLUIR = [
    r"\bTINTA\b",
    r"\bESMALTE\b",
    r"\bESMALE\b",
    r"\bESM\b",
    r"\bVERNIZ\b",
    r"\bSPRAY\b",
    r"\bCOLORGIN\b",
    r"\bTEXTURA\b",
    r"\bCIMENTO QUEIMADO\b",
    r"\bCIMENTO QUEIMANDO\b",
    r"\bBRASCORTEN\b",
    r"\bKIT CIMENTO QUEIMADO\b",
    r"\bEPOXI\b",
    r"\bEPOXI\b",
    r"\bLOUSA\b",
    r"\bACRILICO\b",
    r"\bACRILAR\b",
    r"\bACRIL\b",
    r"\bCORALAR\b",
    r"\bCORALIT\b",
    r"\bDECORA\b",
    r"\bRENDE MUITO\b",
    r"\bRENDE E COBRE\b",
    r"\bRENOVA\b",
    r"\bSPARLACK\b",
    r"\bSOL & CHUVA\b",
    r"\bTOQUE\b",
    r"\bSEMPRE LIMPO\b",
    r"\bLIMPEZA TOTAL\b",
    r"\bTETO BRANCO\b",
    r"\bFACHADA\b",
    r"\bPROTECAO\b",
    r"\bPROTECAO TOTAL\b",
    r"\bDIRETO GESSO\b",
    r"\bBRASINIL\b",
    r"\bBRASIPLUS\b",
    r"\bBRASIFLEX\b",
    r"\bBRASPISO\b",
    r"\bINTERLIGHT PISO\b",
    r"\bPISO ACRIL",
    r"\bTINTA PISO\b",
    r"\bTINTA PARA PISO\b",
    r"\bSINTETICO AUTOMOTIVO\b",
    r"\bPOLIURETANO\b",
    r"\bPOLIESTER\b",
    r"\bBRASIMIX\b",
    r"\bCORANTE\b",
    r"\bFERROX\b",
    r"\bCONTRA FERRUGEM\b",
    r"\bZARCAO\b",
    r"\bGALVITE\b",
    r"\bGALVBRAS\b",
    r"\bWASH PRIMER\b",
    r"\bPRIMER\b",
    r"\bFUNDO CONVERTEDOR\b",
    r"\bFUNDO P/GALVANIZADO\b",
    r"\bFUNDO P/ GALVANIZADO\b",
    r"\bRESINA\b",
    r"\bBEM ESTAR\b",
    r"\bEFEITO CIMENTO\b",
    r"\bEFEITO MARMORE\b",
    r"\bVINILICO\b",
    r"\bGLITTER\b",
    r"\bSEDA ACET\b",
    r"\bLUKSCOLOR\b",
]


def normalizar(texto):
    texto = unicodedata.normalize("NFD", str(texto or ""))
    texto = "".join(ch for ch in texto if unicodedata.category(ch) != "Mn")
    return re.sub(r"\s+", " ", texto).upper().strip()


def casa(padroes, nome):
    return any(re.search(p, nome) for p in padroes)


def eh_tinta(nome):
    n = normalizar(nome)
    if casa(EXCLUIR, n):
        return False
    return casa(INCLUIR, n)


def main():
    produtos = json.loads(ORIGEM.read_text(encoding="utf-8"))
    tintas = []
    vistos = set()
    fora = []

    for item in produtos:
        nome = str(item.get("nome") or "").strip()
        if not nome:
            continue
        if not eh_tinta(nome):
            fora.append(nome)
            continue
        chave = (str(item.get("codigo") or "").strip(), nome, str(item.get("ean") or "").strip())
        if chave in vistos:
            continue
        vistos.add(chave)
        tintas.append(
            {
                "codigo": chave[0],
                "nome": nome,
                "ean": chave[2],
            }
        )

    BANCO.parent.mkdir(parents=True, exist_ok=True)
    if BANCO.exists():
        BANCO.unlink()

    con = sqlite3.connect(BANCO)
    cur = con.cursor()
    cur.executescript(
        """
        CREATE TABLE produtos (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          codigo TEXT NOT NULL DEFAULT '',
          nome TEXT NOT NULL,
          ean TEXT NOT NULL DEFAULT '',
          categoria TEXT NOT NULL DEFAULT 'tinta'
        );
        CREATE INDEX idx_produtos_nome ON produtos(nome);
        CREATE INDEX idx_produtos_codigo ON produtos(codigo);
        CREATE INDEX idx_produtos_ean ON produtos(ean);

        CREATE TABLE impressoes (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          nome TEXT,
          codigo TEXT,
          preco TEXT,
          quantidade INTEGER NOT NULL DEFAULT 1,
          impressora TEXT,
          largura_mm INTEGER,
          altura_mm INTEGER,
          criado_em TEXT NOT NULL DEFAULT (datetime('now','localtime'))
        );

        CREATE TABLE configuracoes (
          chave TEXT PRIMARY KEY,
          valor TEXT NOT NULL
        );
        """
    )
    cur.executemany(
        "INSERT INTO produtos (codigo, nome, ean, categoria) VALUES (?, ?, ?, 'tinta')",
        [(p["codigo"], p["nome"], p["ean"]) for p in tintas],
    )
    cur.execute(
        "INSERT INTO configuracoes (chave, valor) VALUES (?, ?), (?, ?), (?, ?)",
        ("empresa", "EtiquetaJá", "larguraMm", "50", "alturaMm", "30"),
    )
    con.commit()
    total = cur.execute("SELECT COUNT(*) FROM produtos").fetchone()[0]
    con.close()

    linhas = [
        f"total_planilha={len(produtos)}",
        f"tintas={total}",
        f"fora={len(fora)}",
        "",
        "=== TINTAS ===",
        *[p["nome"] for p in tintas],
        "",
        "=== FORA ===",
        *fora,
    ]
    RELATORIO.write_text("\n".join(linhas), encoding="utf-8")
    print(f"tintas={total}")
    print(f"fora={len(fora)}")
    print(f"banco={BANCO}")


if __name__ == "__main__":
    main()
