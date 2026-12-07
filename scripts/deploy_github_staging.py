#!/usr/bin/env python3
"""Staging deploy to GitHub Pages (https://andreyleluk-gas.github.io/Onearth/)."""

from __future__ import annotations

import datetime
import os
import subprocess
import sys
from pathlib import Path

ROOT_DIR = Path(__file__).resolve().parent.parent


def run(cmd: list[str], env: dict | None = None, check: bool = True) -> subprocess.CompletedProcess:
    return subprocess.run(cmd, cwd=ROOT_DIR, env=env, check=check)


def main() -> int:
    print("============================================================")
    print("  STAGING DEPLOY -> GitHub Pages (тестовый стенд)")
    print("  URL: https://andreyleluk-gas.github.io/Onearth/")
    print("============================================================\n")

    print("[1/4] Проверка безопасности (.gitignore для _VPS и ключей)...")
    res = subprocess.run(["git", "check-ignore", "-q", "_VPS"], cwd=ROOT_DIR)
    if res.returncode != 0:
        print("[ОШИБКА] Папка _VPS НЕ защищена в .gitignore! Деплой остановлен.")
        return 1
    print("  OK: _VPS/ и ключи защищены в .gitignore.")

    print("\n[2/4] Тестовая сборка (DEPLOY_TARGET=staging, noindex)...")
    build_env = os.environ.copy()
    build_env["DEPLOY_TARGET"] = "staging"
    build_env["VITE_CAD_API_URL"] = "https://hubeienergy.ru"
    npm_cmd = "npm.cmd" if os.name == "nt" else "npm"
    res = run([npm_cmd, "run", "build:full"], env=build_env, check=False)
    if res.returncode != 0:
        print("[ОШИБКА] Сборка завершилась с ошибкой! Исправьте ошибки перед отправкой.")
        return 1

    print("\n[3/4] Изменённые файлы для отправки в GitHub:")
    run(["git", "status", "--short"], check=False)
    print()

    if "--auto" in sys.argv:
        commit_msg = ""
    else:
        try:
            commit_msg = input("Введите описание доработки (или Enter для авто-метки): ").strip()
        except EOFError:
            commit_msg = ""

    if not commit_msg:
        commit_msg = f"Staging update {datetime.datetime.now().strftime('%Y-%m-%d %H:%M')}"

    run(["git", "add", "-A"])

    staged = subprocess.check_output(
        ["git", "diff", "--cached", "--name-only"], cwd=ROOT_DIR, text=True, encoding="utf-8", errors="replace"
    ).splitlines()

    forbidden = [
        f for f in staged
        if f.startswith("_VPS/") or f.endswith((".pem", ".ppk", ".key"))
    ]
    if forbidden:
        print("[ОШИБКА] Обнаружены секретные файлы в индексе Git:", forbidden)
        run(["git", "reset"], check=False)
        return 1

    diff_check = subprocess.run(["git", "diff", "--cached", "--quiet"], cwd=ROOT_DIR)
    if diff_check.returncode != 0:
        res = run(["git", "commit", "-m", commit_msg], check=False)
        if res.returncode != 0:
            print("[ОШИБКА] Не удалось создать коммит.")
            return 1
    else:
        print("Нет новых изменений для коммита — выполняю push текущего состояния.")

    print("\n[4/4] Отправка в GitHub (ветка main)...")
    res = run(["git", "push", "origin", "main"], check=False)
    if res.returncode != 0:
        print("[ОШИБКА] Не удалось выполнить git push!")
        return 1

    print("\n============================================================")
    print("  ГОТОВО! GitHub Actions начал публикацию тестового стенда.")
    print("  Прогресс: https://github.com/Andreyleluk-GAS/Onearth/actions")
    print("  Стенд:    https://andreyleluk-gas.github.io/Onearth/")
    print("============================================================")
    print("  После проверки доработок запустите: deploy_vps_prod.bat")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
