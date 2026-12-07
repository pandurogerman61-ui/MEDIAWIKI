"""Comprueba límites de extracción reales; no llama a un proveedor de IA."""
import io
import os
from pathlib import Path
import sys
import unittest

ROOT=Path(__file__).resolve().parent.parent
sys.path.insert(0,str(ROOT/'ai-service'))
sys.path.insert(0,str(ROOT/'.runtime/python-deps'))
os.environ['PYTHONPATH']=str(ROOT/'.runtime/python-deps')
import documents
from pypdf import PdfReader,PdfWriter


class PdfTests(unittest.TestCase):
    def test_real_text_without_generation(self):
        result=documents.extract((ROOT/'data/documentos/Guia-de-bienvenida-demo.pdf').read_bytes())
        self.assertIn('GUIAWIKI AMAZONIA',result['text'])
        self.assertEqual(result['pages'],1)
        self.assertFalse(result['truncated'])

    def test_reject_non_pdf(self):
        with self.assertRaises(documents.DocumentError) as error:
            documents.extract(b'not a PDF')
        self.assertEqual(error.exception.code,'not_pdf')

    def test_encrypted_pdf_not_silently_read(self):
        writer=PdfWriter()
        writer.add_blank_page(width=100,height=100)
        writer.encrypt('contract-test-password')
        buffer=io.BytesIO();writer.write(buffer)
        with self.assertRaises(documents.DocumentError) as error:
            documents.extract(buffer.getvalue())
        self.assertEqual(error.exception.code,'encrypted_pdf')

    def test_blank_pdf_no_fake_summary(self):
        writer=PdfWriter();writer.add_blank_page(width=100,height=100)
        buffer=io.BytesIO();writer.write(buffer)
        with self.assertRaises(documents.DocumentError) as error:
            documents.extract(buffer.getvalue())
        self.assertEqual(error.exception.code,'no_pdf_text')

    def test_page_limit_is_reported(self):
        writer=PdfWriter()
        writer.add_page(PdfReader(ROOT/'data/documentos/Guia-de-bienvenida-demo.pdf').pages[0])
        for _ in range(50):writer.add_blank_page(width=100,height=100)
        buffer=io.BytesIO();writer.write(buffer)
        result=documents.extract(buffer.getvalue())
        self.assertEqual(result['pages'],51)
        self.assertEqual(result['processed_pages'],50)
        self.assertTrue(result['truncated'])

    def test_antivirus_unavailable_blocks_processing(self):
        with self.assertRaises(documents.DocumentError) as error:
            documents.scan(b'test',{'CLAMAV_HOST':'127.0.0.1','CLAMAV_PORT':'0'})
        self.assertEqual(error.exception.code,'scanner_unavailable')


if __name__=='__main__':unittest.main(verbosity=2)

