#!/usr/bin/env python3
"""Production build + deploy wrapper for hubeienergy.ru + Online CAD on VPS 195.208.95.159."""

from __future__ import annotations

import os
import subprocess
import sys
from pathlib import Path

ROOT_DIR = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT_DIR / "scripts"))
import deploy_vps  # noqa: E402


def main() -> int:
    print("============================================================")
    print("  PRODUCTION DEPLOY -> VPS Москва (195.208.95.159)")
    print("  Сайт: https://hubeienergy.ru + Online CAD (/api/)")
    print("============================================================\n")

    cfg_path = ROOT_DIR / "_VPS" / "deploy_config.json"
    if not cfg_path.exists():
        print(f"[ОШИБКА] Не найден файл {cfg_path}!")
        return 1

    skip_build = "--cad-only" in sys.argv or "--crm-only" in sys.argv or "--skip-build" in sys.argv
    if not skip_build:
        print("[1/2] Сборка боевой версии сайта (DEPLOY_TARGET=prod, API=same-origin)...")
        build_env = os.environ.copy()
        build_env["DEPLOY_TARGET"] = "prod"
        build_env["VITE_CAD_API_URL"] = "same-origin"
        build_env["VITE_CRM_API_URL"] = "same-origin"
        npm_cmd = "npm.cmd" if os.name == "nt" else "npm"
        res = subprocess.run([npm_cmd, "run", "build:full"], cwd=ROOT_DIR, env=build_env)
        if res.returncode != 0:
            print("[ОШИБКА] Ошибка при сборке фронтенда! Деплой отменён.")
            return 1
    else:
        print("[1/2] Пропуск сборки фронтенда (--cad-only / --skip-build).")

    print("\n[2/2] Выгрузка на VPS 195.208.95.159...")
    # Filter out --skip-build before passing argv to deploy_vps.main()
    sys.argv = [sys.argv[0]] + [a for a in sys.argv[1:] if a != "--skip-build"]
    rc = deploy_vps.main()
    if rc != 0:
        print("\n[ОШИБКА] Не удалось развернуть на VPS!")
        print("Проверьте, что в Happ активна нода NL-СВОЙ->>RU или добавлен Direct для 195.208.95.159.")
        return rc

    print("\n============================================================")
    print("  ГОТОВО! Боевой сервер hubeienergy.ru успешно обновлён.")
    print("  Сайт:    https://hubeienergy.ru/")
    print("  CAD API: https://hubeienergy.ru/api/health")
    print("============================================================")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
