import zipfile
from pathlib import Path

files = [
    Path(r"C:\Users\souza\Desktop\lista de produtos cadastrados no omie.xlsx"),
    Path(r"C:\Users\souza\Documents\lista de produtos cadastrados no omie.xlsx"),
    Path(r"C:\Users\souza\Documents\produtos omie 21092026\lista_produtos_RToficial.xlsx"),
    Path(r"C:\Users\souza\OneDrive\Documentos\lista de produtos cadastrados no omie.xlsx"),
]

for f in files:
    print("====", f, "====")
    print("exists", f.exists(), "size", f.stat().st_size if f.exists() else None)
    if not f.exists():
        continue
    header = f.read_bytes()[:8]
    print("header", header)
    print("zip", zipfile.is_zipfile(f))
    if zipfile.is_zipfile(f):
        try:
            import openpyxl
            wb = openpyxl.load_workbook(f, read_only=True, data_only=True)
            print("sheets", wb.sheetnames)
            ws = wb[wb.sheetnames[0]]
            n = 0
            for i, row in enumerate(ws.iter_rows(values_only=True)):
                n += 1
                if i < 6:
                    print(i, row[:15] if row else row)
            print("rows", n)
            wb.close()
        except Exception as exc:
            print("erro", type(exc).__name__, exc)
