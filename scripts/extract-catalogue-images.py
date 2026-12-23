"""Reproduce los derivados del catálogo original aportado. Herramienta editorial opcional."""
import argparse,hashlib,io,json
from pathlib import Path

parser=argparse.ArgumentParser(description=__doc__);parser.add_argument('--pdf',type=Path,required=True);args=parser.parse_args()
ROOT=Path(__file__).resolve().parent.parent
manifest=json.loads((ROOT/'data/catalogue-reference.json').read_text(encoding='utf-8'))
if hashlib.sha256(args.pdf.read_bytes()).hexdigest()!=manifest['source_sha256']:raise SystemExit('El PDF no coincide con el catálogo revisado; no se modificó ninguna imagen.')
try:
    import pymupdf
    from PIL import Image
except ImportError:raise SystemExit('Esta herramienta editorial requiere PyMuPDF y Pillow. El sistema puede utilizar los WebP ya incluidos sin instalarlos.')
doc=pymupdf.open(args.pdf)
folder=ROOT/'extensions/GuiaWiki/resources/images/catalogo'
for item in manifest['images']:
    payload=doc.extract_image(item['xref']);image=Image.open(io.BytesIO(payload['image'])).convert('RGB')
    assert image.size==(item['width'],item['height'])
    image.save(folder/item['file'],'WEBP',quality=84,method=6)
print('Cuatro imágenes reproducidas sin extraer metadatos personales ni el logotipo.')
