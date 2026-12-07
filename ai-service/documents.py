"""Análisis ClamAV por INSTREAM y extracción PDF aislada. Sin acceso a URLs del usuario."""
import json
import os
from pathlib import Path
import socket
import struct
import subprocess
import sys
from datetime import datetime, timezone


class DocumentError(Exception):
    def __init__(self, code, message, status=422):
        self.code, self.message, self.status = code, message, status
        super().__init__(message)


def scan(content, env=os.environ):
    if not content or len(content) > 10 * 1024 * 1024:
        raise DocumentError("file_size", "El archivo está vacío o supera los 10 MB.")
    status = scanner_status(env)
    if not status.get("available") or status.get("signature_age_hours", 99999) > 168:
        raise DocumentError("scanner_unavailable", "El antivirus no está disponible o sus firmas necesitan actualizarse. La carga está bloqueada.", 503)
    try:
        with socket.create_connection((env.get("CLAMAV_HOST", "127.0.0.1"), int(env.get("CLAMAV_PORT", "3310"))), timeout=3) as connection:
            connection.settimeout(45)
            connection.sendall(b"zINSTREAM\0")
            for offset in range(0, len(content), 65536):
                chunk = content[offset:offset+65536]
                connection.sendall(struct.pack("!I", len(chunk)) + chunk)
            connection.sendall(struct.pack("!I", 0))
            result = bytearray()
            while len(result) < 4096:
                chunk = connection.recv(1024)
                if not chunk:
                    break
                result.extend(chunk)
                if b"\0" in chunk:
                    break
        text = bytes(result).rstrip(b"\0\r\n").decode("utf-8", "replace")
        if text == "stream: OK":
            return {"clean": True, "engine": "ClamAV"}
        if text.endswith(" FOUND"):
            raise DocumentError("malware_detected", "El antivirus detectó contenido peligroso. No se guardó el archivo.")
        raise DocumentError("scanner_error", "El antivirus no pudo completar el análisis. La carga se ha bloqueado.", 503)
    except (OSError, ValueError):
        raise DocumentError("scanner_unavailable", "El antivirus no está disponible. La carga se ha bloqueado hasta restablecerlo.", 503) from None


def scanner_status(env=os.environ):
    try:
        with socket.create_connection((env.get("CLAMAV_HOST", "127.0.0.1"), int(env.get("CLAMAV_PORT", "3310"))), timeout=2) as connection:
            connection.settimeout(2)
            connection.sendall(b"zVERSION\0")
            version = connection.recv(1024).decode("utf-8", "replace").strip("\0\r\n")
            stamp = version.split("/", 2)[2]
            date = datetime.strptime(stamp, "%a %b %d %H:%M:%S %Y").replace(tzinfo=timezone.utc)
            age = max(0, (datetime.now(timezone.utc)-date).total_seconds()/3600)
            return {"available": version.startswith("ClamAV ") and age <= 168, "version": version[:180], "signature_age_hours":round(age,1)}
    except (OSError, ValueError, IndexError):
        return {"available": False}


def extract(content):
    if not content.startswith(b"%PDF-"):
        raise DocumentError("not_pdf", "El contenido no es un PDF válido.")
    worker = Path(__file__).with_name("pdf_worker.py")
    env = {key: os.environ[key] for key in ("SYSTEMROOT", "WINDIR", "PATH", "TEMP", "TMP", "PYTHONPATH") if key in os.environ}
    process = subprocess.Popen([sys.executable, str(worker)], stdin=subprocess.PIPE, stdout=subprocess.PIPE, stderr=subprocess.DEVNULL, env=env,
                               creationflags=subprocess.CREATE_NO_WINDOW if os.name == "nt" else 0)
    job = None
    if os.name == "nt":
        # Límite de memoria del proceso de extracción, además del tiempo máximo.
        import ctypes
        from ctypes import wintypes
        class IO_COUNTERS(ctypes.Structure):
            _fields_ = [(name, ctypes.c_ulonglong) for name in ("ReadOperationCount", "WriteOperationCount", "OtherOperationCount", "ReadTransferCount", "WriteTransferCount", "OtherTransferCount")]
        class BASIC_LIMIT(ctypes.Structure):
            _fields_ = [("PerProcessUserTimeLimit", ctypes.c_longlong), ("PerJobUserTimeLimit", ctypes.c_longlong), ("LimitFlags", wintypes.DWORD), ("MinimumWorkingSetSize", ctypes.c_size_t), ("MaximumWorkingSetSize", ctypes.c_size_t), ("ActiveProcessLimit", wintypes.DWORD), ("Affinity", ctypes.c_size_t), ("PriorityClass", wintypes.DWORD), ("SchedulingClass", wintypes.DWORD)]
        class EXTENDED_LIMIT(ctypes.Structure):
            _fields_ = [("BasicLimitInformation", BASIC_LIMIT), ("IoInfo", IO_COUNTERS), ("ProcessMemoryLimit", ctypes.c_size_t), ("JobMemoryLimit", ctypes.c_size_t), ("PeakProcessMemoryUsed", ctypes.c_size_t), ("PeakJobMemoryUsed", ctypes.c_size_t)]
        kernel = ctypes.WinDLL("kernel32", use_last_error=True)
        kernel.CreateJobObjectW.restype = wintypes.HANDLE
        kernel.SetInformationJobObject.argtypes = [wintypes.HANDLE, ctypes.c_int, ctypes.c_void_p, wintypes.DWORD]
        kernel.AssignProcessToJobObject.argtypes = [wintypes.HANDLE, wintypes.HANDLE]
        kernel.CloseHandle.argtypes = [wintypes.HANDLE]
        job = kernel.CreateJobObjectW(None, None)
        limits = EXTENDED_LIMIT()
        limits.BasicLimitInformation.LimitFlags = 0x100 | 0x2000  # memoria y cierre del job.
        limits.ProcessMemoryLimit = 512 * 1024 * 1024
        if not job or not kernel.SetInformationJobObject(job, 9, ctypes.byref(limits), ctypes.sizeof(limits)) or not kernel.AssignProcessToJobObject(job, wintypes.HANDLE(int(process._handle))):
            process.kill()
            process.wait()
            if job:
                kernel.CloseHandle(job)
            raise DocumentError("pdf_isolation", "No se pudo preparar la extracción aislada del PDF.", 503)
    try:
        output, _ = process.communicate(content, timeout=20)
        if process.returncode or len(output) > 300000:
            raise DocumentError("invalid_pdf", "No se pudo leer el PDF dentro de los límites de seguridad.")
        result = json.loads(output)
        if result.get("error"):
            raise DocumentError(result["error"], result["message"])
        return result
    except subprocess.TimeoutExpired:
        process.kill()
        process.wait()
        raise DocumentError("pdf_timeout", "El PDF necesita más tiempo del permitido para extraer su texto.") from None
    except (ValueError, UnicodeError):
        raise DocumentError("invalid_pdf", "No se pudo leer el PDF.") from None
    finally:
        if job:
            kernel.CloseHandle(job)

