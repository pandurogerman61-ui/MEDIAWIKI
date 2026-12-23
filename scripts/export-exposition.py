"""Exporta el guion de exposición a Word; herramienta editorial opcional."""
from pathlib import Path
import re
try:
    from docx import Document
    from docx.shared import Pt,RGBColor
except ImportError:raise SystemExit('La exportación requiere python-docx; el guion Markdown puede leerse sin instalarlo.')
ROOT=Path(__file__).resolve().parent.parent
doc=Document();doc.core_properties.title='Cómo exponer GuíaWiki Amazonía';doc.core_properties.author='GuíaWiki Amazonía'
normal=doc.styles['Normal'];normal.font.name='Calibri';normal.font.size=Pt(11)
for name in ('Title','Heading 1','Heading 2'):doc.styles[name].font.color.rgb=RGBColor.from_string('102E24')
lines=(ROOT/'docs/EXPOSICION_SISTEMA.md').read_text(encoding='utf-8').splitlines();i=0
def clean(text):return re.sub(r'\*\*|`','',text)
while i<len(lines):
    line=lines[i];i+=1
    if not line.strip():continue
    if line.startswith('|'):
        rows=[line]
        while i<len(lines) and lines[i].startswith('|'):rows.append(lines[i]);i+=1
        cells=[[clean(v.strip()) for v in row.strip('|').split('|')] for row in rows if not re.match(r'^\|[\s:|\-]+\|$',row)]
        table=doc.add_table(rows=0,cols=len(cells[0]));table.style='Light Shading Accent 1'
        for values in cells:
            row=table.add_row()
            for cell,text in zip(row.cells,values):cell.text=text
    elif line.startswith('# '):doc.add_heading(clean(line[2:]),0)
    elif line.startswith('## '):doc.add_heading(clean(line[3:]),1)
    elif line.startswith('> '):doc.add_paragraph(clean(line[2:]),style='Quote')
    else:doc.add_paragraph(clean(line))
target=ROOT/'docs/GUION_EXPOSICION_SISTEMA.docx';doc.save(target)
assert Document(target).paragraphs
print('Guion Word generado y abierto correctamente:',target.name)
