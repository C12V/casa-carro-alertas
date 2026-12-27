import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
EXPECTED_FILES = [
    "index.html",
    "vercel.json",
    "css/manutencao.css",
    "js/presets.js",
    "js/storage.js",
    "js/ics-export.js",
    "js/app.js",
    "README.md",
    "LICENSE",
    ".gitignore",
]

FORBIDDEN_CODE_PATTERNS = [
    r"\beval\s*\(",
    r"\bnew\s+Function\s*\(",
    r"\bdocument\.write\s*\(",
    r"javascript:",
    r"\.innerHTML\b",
    r"\.outerHTML\b",
    r"\.insertAdjacentHTML\b",
    r"https?://",
]

REQUIRED_HEADERS = {
    "Content-Security-Policy",
    "Strict-Transport-Security",
    "X-Content-Type-Options",
    "X-Frame-Options",
    "Referrer-Policy",
    "Permissions-Policy",
    "Cross-Origin-Opener-Policy",
    "Cross-Origin-Resource-Policy",
}


def read_text(rel_path: str) -> str:
    return (ROOT / rel_path).read_text(encoding="utf-8")


def run_checks() -> list[tuple[str, bool, str]]:
    results = []

    def check(name: str, ok: bool, detail: str = "") -> None:
        results.append((name, ok, detail))

    missing = [p for p in EXPECTED_FILES if not (ROOT / p).is_file()]
    check("arquivos_obrigatorios", not missing, f"faltando: {missing}" if missing else "ok")

    try:
        vercel_cfg = json.loads(read_text("vercel.json"))
        headers = {
            h["key"]: h["value"]
            for block in vercel_cfg.get("headers", [])
            for h in block.get("headers", [])
        }
        missing_hdrs = sorted(REQUIRED_HEADERS - set(headers.keys()))
        check("vercel_json_headers", not missing_hdrs, f"faltando: {missing_hdrs}" if missing_hdrs else "ok")
        csp = headers.get("Content-Security-Policy", "")
        check("csp_restritiva", "script-src 'self'" in csp and "default-src 'self'" in csp, csp)
    except Exception as exc:
        check("vercel_json_headers", False, str(exc))
        check("csp_restritiva", False, str(exc))

    html = read_text("index.html")
    inline_scripts = re.findall(r"<script(?![^>]*\bsrc=)[^>]*>", html, flags=re.IGNORECASE)
    check("html_sem_script_inline", not inline_scripts, f"encontrados: {inline_scripts}" if inline_scripts else "ok")

    inline_handlers = re.findall(r"\son[a-z]+\s*=", html, flags=re.IGNORECASE)
    check("html_sem_handlers_on", not inline_handlers, f"encontrados: {inline_handlers}" if inline_handlers else "ok")

    refs = re.findall(r'(?:src|href)="([^"]+)"', html)
    local_missing = [r for r in refs if not (ROOT / r).is_file()]
    check("referencias_locais_validas", not local_missing, f"quebradas: {local_missing}" if local_missing else "ok")

    code_files = ["index.html", "css/manutencao.css", "js/presets.js", "js/storage.js", "js/ics-export.js", "js/app.js"]
    hits = []
    for rel in code_files:
        text = read_text(rel)
        for pattern in FORBIDDEN_CODE_PATTERNS:
            if re.search(pattern, text, flags=re.IGNORECASE):
                hits.append(f"{rel}:{pattern}")
    check("seguranca_sem_padroes_proibidos", not hits, f"ocorrencias: {hits}" if hits else "ok")

    storage_js = read_text("js/storage.js")
    urgency_ok = all(t in storage_js for t in ["computeUrgency", "daysLeft", "kmLeft", "dueKm", "lateByKm", "warnByDate"])
    check("calculo_urgencia_data_km", urgency_ok, "ok" if urgency_ok else "logica ausente")

    json_ok = all(t in storage_js for t in ["MAX_IMPORT_BYTES", "parseImportedJson", "sanitizeItem"])
    check("validacao_backup_json", json_ok, "ok" if json_ok else "validacao ausente")

    ics_js = read_text("js/ics-export.js")
    ics_ok = all(t in ics_js for t in ["BEGIN:VCALENDAR", "END:VCALENDAR", "BEGIN:VEVENT", "END:VEVENT", "DTSTART;VALUE=DATE:"])
    check("exportacao_ics_rfc5545", ics_ok, "ok" if ics_ok else "campos ICS ausentes")

    presets_js = read_text("js/presets.js")
    cat_ok = all(c in presets_js for c in ["carro", "casa", "garantias", "pets", "QUICK_TEMPLATES"])
    check("categorias_e_modelos_rapidos", cat_ok, "ok" if cat_ok else "categorias incompletas")

    app_js = read_text("js/app.js")
    dom_ok = "replaceChildren" in app_js and "createElement" in app_js and "textContent" in app_js
    check("dom_seguro_sem_innerhtml", dom_ok, "ok" if dom_ok else "metodos DOM seguros ausentes")

    readme = read_text("README.md")
    readme_ok = "vercel.json" in readme and "Content-Security-Policy" in readme and ".ics" in readme
    check("readme_completo_vercel_ics", readme_ok, "ok" if readme_ok else "secoes ausentes")

    return results


def main() -> int:
    results = run_checks()
    failed = 0
    for name, ok, detail in results:
        status = "PASS" if ok else "FAIL"
        print(f"[{status}] {name}" + (f" ({detail})" if not ok else ""))
        if not ok:
            failed += 1
    print(f"\nResumo: {len(results) - failed}/{len(results)} verificacoes aprovadas.")
    return 1 if failed else 0


if __name__ == "__main__":
    sys.exit(main())
