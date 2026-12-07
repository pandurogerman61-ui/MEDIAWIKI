"""Proceso de extracción sin claves ni comunicaciones externas."""
import io
import json
import os
import sys
sys.stdout.reconfigure(encoding='utf-8')

if os.name != "nt":
    import resource
    resource.setrlimit(resource.RLIMIT_AS, (512 * 1024 * 1024, 512 * 1024 * 1024))
    resource.setrlimit(resource.RLIMIT_CPU, (15, 15))

try:
    from pypdf import PdfReader
    content = sys.stdin.buffer.read(10 * 1024 * 1024 + 1)
    if len(content) > 10 * 1024 * 1024:
        raise ValueError("oversized")
    reader = PdfReader(io.BytesIO(content), strict=True)
    if reader.is_encrypted:
        result = {"error": "encrypted_pdf", "message": "El PDF está protegido con contraseña. Sube una copia autorizada sin cifrado."}
    else:
        pages = len(reader.pages)
        text = []
        truncated = pages > 50
        for index in range(min(pages, 50)):
            page = reader.pages[index]
            fragment = (page.extract_text() or "") if page.get_contents() is not None else ""
            text.append(fragment[:30000])
            if sum(map(len, text)) >= 24000:
                truncated = index + 1 < pages or sum(map(len, text)) > 24000
                break
        value = "\n\n".join(text).strip()[:24000]
        if not value:
            result = {"error": "no_pdf_text", "message": "El PDF no contiene texto extraíble. Los documentos escaneados requieren OCR y no se resumirán como si se hubieran leído."}
        else:
            result = {"text": value, "pages": pages, "processed_pages": len(text), "truncated": truncated, "method": "pypdf"}
    print(json.dumps(result, ensure_ascii=False))
except Exception:
    print(json.dumps({"error": "invalid_pdf", "message": "El PDF está dañado, no es compatible o supera los límites de extracción."}))

