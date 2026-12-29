import subprocess
import sys
from pathlib import Path

ROOT = Path(r"G:\EtiquetaJa")
EXPORTAR = ROOT / "scripts" / "exportar-produtos.py"
IMPORTAR = ROOT / "scripts" / "importar-tintas.py"


def main():
    origem = Path(sys.argv[1]) if len(sys.argv) > 1 else Path(
        r"C:\Users\souza\Documents\produtos omie 21092026\lista_produtos_RToficial.xlsx"
    )
    if not origem.exists():
        print("planilha-ausente")
        print(origem)
        raise SystemExit(1)
    exportar = EXPORTAR.read_text(encoding="utf-8").replace(
        r"C:\Users\souza\Documents\produtos omie 21092026\lista_produtos_RToficial.xlsx",
        str(origem),
    )
    temp = ROOT / "scripts" / "_exportar_tmp.py"
    temp.write_text(exportar, encoding="utf-8")
    try:
        subprocess.check_call([sys.executable, str(temp)])
        subprocess.check_call([sys.executable, str(IMPORTAR)])
    finally:
        if temp.exists():
            temp.unlink()


if __name__ == "__main__":
    main()
