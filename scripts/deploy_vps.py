#!/usr/bin/env python3
"""
Production deploy script for hubeienergy.ru (Static SSG Site + Online CAD FastAPI/OCCT).
Reads connection credentials from gitignored _VPS/deploy_config.json.
Connects to VPS 195.208.95.159 via RU SSH bastion (or directly if use_bastion=false).
"""

from __future__ import annotations

import argparse
import hashlib
import io
import json
import os
import sys
import tarfile
import time
from pathlib import Path

import paramiko

ROOT_DIR = Path(__file__).resolve().parent.parent
CONFIG_PATH = ROOT_DIR / "_VPS" / "deploy_config.json"
DIST_DIR = ROOT_DIR / "dist"
CAD_DIR = ROOT_DIR / "_ONLINE_CAD"
CRM_DIR = ROOT_DIR / "_CRM_BACKEND"

CAD_INCLUDE_PATHS = [
    "backend",
    "cad_kernel",
    "component_library",
    "data",
    "drawing_engine",
    "engineering_engine",
    "governance",
    "normative_engine",
    "frontend/spike_viewer.html",
    "requirements.txt",
]

CAD_EXCLUDE_NAMES = {
    "__pycache__",
    ".pytest_cache",
    ".venv",
    ".git",
    "MYDATA",
    "exports",
}

CAD_SERVICE_UNIT = """[Unit]
Description=Hubei Energy Online CAD Backend (FastAPI + Open CASCADE)
After=network.target

[Service]
Type=simple
User={user}
Group={user}
WorkingDirectory={cad_root}
Environment=PYTHONUNBUFFERED=1
ExecStart={cad_root}/.venv/bin/uvicorn backend.spike_app:app --host 127.0.0.1 --port 8000 --workers 1
Restart=always
RestartSec=3
MemoryHigh=650M
MemoryMax=1200M
StandardOutput=journal
StandardError=journal

[Install]
WantedBy=multi-user.target
"""

CRM_SERVICE_UNIT = """[Unit]
Description=Hubei Energy Production CRM, Live Analytics & SEO Backend (FastAPI + SQLite WAL)
After=network.target

[Service]
Type=simple
User={user}
Group={user}
WorkingDirectory={crm_root}
Environment=PYTHONUNBUFFERED=1
Environment=CRM_DATA_DIR=/var/lib/hubei-crm
Environment=CRM_WEB_ROOT={web_root}
ExecStart={crm_root}/.venv/bin/uvicorn app:app --host 127.0.0.1 --port 8001 --workers 1
Restart=always
RestartSec=3
MemoryHigh=180M
MemoryMax=300M
StandardOutput=journal
StandardError=journal

[Install]
WantedBy=multi-user.target
"""


def log(msg: str) -> None:
    print(msg, flush=True)


def load_config() -> dict:
    if not CONFIG_PATH.exists():
        raise FileNotFoundError(
            f"Config file not found: {CONFIG_PATH}\n"
            "Make sure _VPS/deploy_config.json exists locally."
        )
    return json.loads(CONFIG_PATH.read_text(encoding="utf-8"))


def build_tar_bytes_from_dir(src_dir: Path, exclude_top_dirs: set[str] | None = None) -> bytes:
    buf = io.BytesIO()
    exclude_top = exclude_top_dirs or set()
    with tarfile.open(fileobj=buf, mode="w:gz", compresslevel=6) as tar:
        for item in sorted(src_dir.rglob("*")):
            rel = item.relative_to(src_dir)
            if any(part in CAD_EXCLUDE_NAMES for part in rel.parts):
                continue
            if rel.parts and rel.parts[0] in exclude_top:
                continue
            tar.add(item, arcname=rel.as_posix(), recursive=False)
    return buf.getvalue()


def compute_dir_hash(src_dir: Path) -> str:
    h = hashlib.sha256()
    if not src_dir.exists():
        return "empty"
    for item in sorted(src_dir.rglob("*")):
        if item.is_file():
            rel = item.relative_to(src_dir).as_posix()
            st = item.stat()
            h.update(f"{rel}:{st.st_size}:{int(st.st_mtime)}\n".encode("utf-8"))
    return h.hexdigest()


def build_cad_tar_bytes(cad_dir: Path) -> tuple[bytes, str]:
    buf = io.BytesIO()
    req_file = cad_dir / "requirements.txt"
    req_hash = hashlib.sha256(req_file.read_bytes()).hexdigest()

    with tarfile.open(fileobj=buf, mode="w:gz", compresslevel=6) as tar:
        for rel_str in CAD_INCLUDE_PATHS:
            target = cad_dir / rel_str
            if not target.exists():
                continue
            if target.is_file():
                tar.add(target, arcname=rel_str)
            else:
                for item in sorted(target.rglob("*")):
                    rel = item.relative_to(cad_dir)
                    if any(part in CAD_EXCLUDE_NAMES for part in rel.parts):
                        continue
                    if item.suffix in {".pyc", ".pyo"}:
                        continue
                    tar.add(item, arcname=rel.as_posix(), recursive=False)
    return buf.getvalue(), req_hash


def open_vps_connection(cfg: dict) -> tuple[paramiko.SSHClient, paramiko.SSHClient | None]:
    vps_cfg = cfg["vps"]
    key_path = ROOT_DIR / vps_cfg["key_file"]
    if not key_path.exists():
        raise FileNotFoundError(f"SSH key not found: {key_path}")

    pkey = None
    for cls in (paramiko.RSAKey, paramiko.Ed25519Key, paramiko.ECDSAKey):
        try:
            pkey = cls.from_private_key_file(str(key_path))
            break
        except Exception:
            continue
    if pkey is None:
        raise RuntimeError(f"Could not load SSH private key from {key_path}")

    bastion_client = None
    sock = None
    if cfg.get("use_bastion", True):
        b = cfg["bastion"]
        log(f"[SSH] Connecting to RU bastion {b['host']}:{b.get('port', 22)}...")
        bastion_client = paramiko.SSHClient()
        bastion_client.set_missing_host_key_policy(paramiko.AutoAddPolicy())
        bastion_client.connect(
            b["host"],
            port=b.get("port", 22),
            username=b["user"],
            password=b["password"],
            timeout=20,
            look_for_keys=False,
            allow_agent=False,
        )
        sock = bastion_client.get_transport().open_channel(
            "direct-tcpip",
            (vps_cfg["host"], vps_cfg.get("port", 22)),
            ("127.0.0.1", 0),
            timeout=20,
        )
        log(f"[SSH] Tunnel open -> VPS {vps_cfg['host']}:{vps_cfg.get('port', 22)}...")
    else:
        log(f"[SSH] Connecting directly to VPS {vps_cfg['host']}:{vps_cfg.get('port', 22)}...")

    vps_client = paramiko.SSHClient()
    vps_client.set_missing_host_key_policy(paramiko.AutoAddPolicy())
    vps_client.connect(
        vps_cfg["host"],
        port=vps_cfg.get("port", 22),
        username=vps_cfg["user"],
        pkey=pkey,
        sock=sock,
        timeout=20,
        look_for_keys=False,
        allow_agent=False,
    )
    log("[SSH] Connected to VPS successfully.")
    return vps_client, bastion_client


def run_remote(client: paramiko.SSHClient, cmd: str, timeout: int = 300) -> str:
    stdin, stdout, stderr = client.exec_command(cmd, timeout=timeout)
    out_lines: list[str] = []
    for line in stdout:
        out_lines.append(line)
        print("  " + line, end="", flush=True)
    err = stderr.read().decode("utf-8", errors="replace").strip()
    rc = stdout.channel.recv_exit_status()
    if rc != 0:
        if err:
            print("  [STDERR] " + err, flush=True)
        raise RuntimeError(f"Remote command failed (exit {rc})")
    return "".join(out_lines)


def upload_bytes_fast(client: paramiko.SSHClient, data: bytes, remote_path: str) -> None:
    size_mb = len(data) / (1024 * 1024)
    log(f"[SSH-STREAM] Uploading {remote_path} ({size_mb:.2f} MB)...")
    t0 = time.perf_counter()
    transport = client.get_transport()
    chan = transport.open_session(window_size=8 * 1024 * 1024, max_packet_size=32768)
    chan.exec_command(f"cat > {remote_path}")
    view = memoryview(data)
    chunk = 65536
    for i in range(0, len(data), chunk):
        chan.sendall(view[i : i + chunk])
    chan.shutdown_write()
    err = chan.recv_stderr(4096).decode("utf-8", errors="replace").strip()
    rc = chan.recv_exit_status()
    chan.close()
    if rc != 0:
        raise RuntimeError(f"Upload to {remote_path} failed (exit {rc}): {err}")
    dt = time.perf_counter() - t0
    log(f"[SSH-STREAM] Uploaded in {dt:.1f}s")


def deploy_site(vps: paramiko.SSHClient, cfg: dict) -> None:
    if not DIST_DIR.exists() or not (DIST_DIR / "index.html").exists():
        raise RuntimeError("dist/index.html not found. Run production build first.")
    web_root = cfg["vps"]["web_root"]
    log("\n=== [1/3] Packing & uploading frontend (dist/) ===")

    images_dir = DIST_DIR / "images"
    local_img_hash = compute_dir_hash(images_dir)
    remote_img_hash = run_remote(
        vps,
        f"cat {web_root}/.images.sha256 2>/dev/null || true",
        timeout=15,
    ).strip()

    skip_images = bool(remote_img_hash and remote_img_hash == local_img_hash)
    if skip_images:
        log("  images/ unchanged on VPS — uploading only HTML/JS/CSS/SEO (~1 MB)!")
        tar_data = build_tar_bytes_from_dir(DIST_DIR, exclude_top_dirs={"images"})
        rsync_extra = "--exclude 'images/' --exclude '.images.sha256'"
    else:
        tar_data = build_tar_bytes_from_dir(DIST_DIR)
        rsync_extra = "--exclude '.images.sha256'"

    remote_tar = "/tmp/hubei_site.tar.gz"
    upload_bytes_fast(vps, tar_data, remote_tar)

    cmd = f"""set -euo pipefail
rm -rf /tmp/hubei_site_extract
mkdir -p /tmp/hubei_site_extract {web_root}
tar -xzf {remote_tar} -C /tmp/hubei_site_extract
rm -f {remote_tar}
rsync -a --delete {rsync_extra} /tmp/hubei_site_extract/ {web_root}/
rm -rf /tmp/hubei_site_extract
echo "{local_img_hash}" > {web_root}/.images.sha256
chmod -R a+rX {web_root}
echo "Frontend deployed to {web_root} ($(find {web_root} -type f | wc -l) files)"
"""
    run_remote(vps, cmd, timeout=120)


def deploy_cad(vps: paramiko.SSHClient, cfg: dict) -> None:
    if not CAD_DIR.exists() or not (CAD_DIR / "backend" / "spike_app.py").exists():
        raise RuntimeError(f"_ONLINE_CAD backend not found in {CAD_DIR}")

    vps_cfg = cfg["vps"]
    cad_root = vps_cfg["cad_root"]
    cad_service = vps_cfg["cad_service"]
    user = vps_cfg["user"]

    log("\n=== [2/3] Packing & uploading Online CAD backend (_ONLINE_CAD/) ===")
    tar_data, req_hash = build_cad_tar_bytes(CAD_DIR)
    remote_tar = "/tmp/hubei_cad.tar.gz"
    upload_bytes_fast(vps, tar_data, remote_tar)

    unit_content = CAD_SERVICE_UNIT.format(user=user, cad_root=cad_root)
    cmd = f"""set -euo pipefail
mkdir -p {cad_root}
# Preserve runtime revisions if present on server
if [ -d "{cad_root}/data/revisions" ]; then
  rm -rf /tmp/hubei_cad_revisions_bak
  cp -a "{cad_root}/data/revisions" /tmp/hubei_cad_revisions_bak
fi
# Clean old code directories while preserving .venv
rm -rf {cad_root}/backend {cad_root}/cad_kernel {cad_root}/component_library {cad_root}/data \\
       {cad_root}/drawing_engine {cad_root}/engineering_engine {cad_root}/governance \\
       {cad_root}/normative_engine {cad_root}/frontend
tar -xzf {remote_tar} -C {cad_root}
rm -f {remote_tar}
if [ -d /tmp/hubei_cad_revisions_bak ]; then
  mkdir -p "{cad_root}/data/revisions"
  cp -an /tmp/hubei_cad_revisions_bak/. "{cad_root}/data/revisions/"
  rm -rf /tmp/hubei_cad_revisions_bak
fi

HASH_FILE="{cad_root}/.requirements.sha256"
NEED_PIP=0
if [ ! -x "{cad_root}/.venv/bin/uvicorn" ]; then
  NEED_PIP=1
elif [ ! -f "$HASH_FILE" ] || [ "$(cat "$HASH_FILE")" != "{req_hash}" ]; then
  NEED_PIP=1
fi

if [ "$NEED_PIP" = "1" ]; then
  echo "Installing/updating Python 3.14 venv & CAD dependencies (cadquery-ocp-novtk, fastapi, uvicorn)..."
  if [ ! -d "{cad_root}/.venv" ]; then
    python3 -m venv "{cad_root}/.venv"
  fi
  "{cad_root}/.venv/bin/pip" install --no-cache-dir --upgrade pip -q
  "{cad_root}/.venv/bin/pip" install --no-cache-dir -r "{cad_root}/requirements.txt"
  echo "{req_hash}" > "$HASH_FILE"
  echo "Python CAD dependencies installed successfully."
else
  echo "requirements.txt unchanged — skipping pip install."
fi

cat <<'UNITEOF' | sudo tee /etc/systemd/system/{cad_service}.service >/dev/null
{unit_content}
UNITEOF

sudo systemctl daemon-reload
sudo systemctl enable {cad_service} >/dev/null 2>&1
sudo systemctl restart {cad_service}

# Wait up to 20s for FastAPI/OCCT startup
for i in $(seq 1 20); do
  if curl -sf http://127.0.0.1:8000/api/health >/dev/null 2>&1; then
    echo "CAD service {cad_service} is UP and healthy!"
    break
  fi
  sleep 1
done

sudo systemctl is-active --quiet {cad_service}
"""
    run_remote(vps, cmd, timeout=600)


def build_crm_tar_bytes(crm_dir: Path) -> tuple[bytes, str]:
    buf = io.BytesIO()
    req_file = crm_dir / "requirements.txt"
    req_hash = hashlib.sha256(req_file.read_bytes()).hexdigest()
    with tarfile.open(fileobj=buf, mode="w:gz", compresslevel=6) as tar:
        for item in sorted(crm_dir.rglob("*")):
            rel = item.relative_to(crm_dir)
            if any(part in CAD_EXCLUDE_NAMES for part in rel.parts):
                continue
            if item.suffix in {".pyc", ".pyo", ".db", ".db-wal", ".db-shm"}:
                continue
            tar.add(item, arcname=rel.as_posix(), recursive=False)
    return buf.getvalue(), req_hash


def deploy_crm(vps: paramiko.SSHClient, cfg: dict) -> None:
    if not CRM_DIR.exists() or not (CRM_DIR / "app.py").exists():
        log("  [SKIP] _CRM_BACKEND not found locally.")
        return

    vps_cfg = cfg["vps"]
    crm_root = vps_cfg.get("crm_root", "/opt/hubei-crm")
    crm_service = vps_cfg.get("crm_service", "hubei-crm")
    web_root = vps_cfg["web_root"]
    user = vps_cfg["user"]

    log("\n=== [3/4] Packing & uploading CRM / Analytics / SEO backend (_CRM_BACKEND/) ===")
    tar_data, req_hash = build_crm_tar_bytes(CRM_DIR)
    remote_tar = "/tmp/hubei_crm.tar.gz"
    upload_bytes_fast(vps, tar_data, remote_tar)

    unit_content = CRM_SERVICE_UNIT.format(user=user, crm_root=crm_root, web_root=web_root)
    cmd = f"""set -euo pipefail
sudo mkdir -p {crm_root} /var/lib/hubei-crm/uploads /var/lib/hubei-crm/backups
sudo chown -R {user}:{user} {crm_root} /var/lib/hubei-crm

find {crm_root} -maxdepth 1 -type f -name '*.py' -delete
tar -xzf {remote_tar} -C {crm_root}
rm -f {remote_tar}

HASH_FILE="{crm_root}/.requirements.sha256"
NEED_PIP=0
if [ ! -x "{crm_root}/.venv/bin/uvicorn" ]; then
  NEED_PIP=1
elif [ ! -f "$HASH_FILE" ] || [ "$(cat "$HASH_FILE")" != "{req_hash}" ]; then
  NEED_PIP=1
fi

if [ "$NEED_PIP" = "1" ]; then
  echo "Installing/updating lightweight Python venv for CRM backend..."
  if [ ! -d "{crm_root}/.venv" ]; then
    python3 -m venv "{crm_root}/.venv"
  fi
  "{crm_root}/.venv/bin/pip" install --no-cache-dir -r "{crm_root}/requirements.txt" -q
  echo "{req_hash}" > "$HASH_FILE"
  echo "CRM Python dependencies installed."
else
  echo "CRM requirements.txt unchanged — skipping pip install."
fi

cat <<'UNITEOF' | sudo tee /etc/systemd/system/{crm_service}.service >/dev/null
{unit_content}
UNITEOF

sudo systemctl daemon-reload
sudo systemctl enable {crm_service} >/dev/null 2>&1
sudo systemctl restart {crm_service}

for i in $(seq 1 15); do
  if curl -sf http://127.0.0.1:8001/api/crm/health >/dev/null 2>&1; then
    echo "CRM service {crm_service} is UP and healthy!"
    break
  fi
  sleep 1
done

sudo systemctl is-active --quiet {crm_service}

# Re-apply saved SEO settings from CRM DB onto deployed SSG HTML / robots.txt / sitemap.xml and notify IndexNow
if [ -f "{crm_root}/apply_seo_cli.py" ] && [ -d "{web_root}" ]; then
  CRM_DATA_DIR=/var/lib/hubei-crm CRM_WEB_ROOT={web_root} "{crm_root}/.venv/bin/python" "{crm_root}/apply_seo_cli.py" --indexnow || true
fi
"""
    run_remote(vps, cmd, timeout=300)


def verify_vps(vps: paramiko.SSHClient, cfg: dict) -> None:
    domain = cfg.get("domain", "hubeienergy.ru")
    log("\n=== [4/4] Verifying live HTTPS site, Online CAD & CRM API on VPS ===")
    cmd = f"""set -euo pipefail
echo -n "HTTPS / ({domain}): "
curl -s -o /dev/null -w "%{{http_code}}\\n" --resolve {domain}:443:127.0.0.1 https://{domain}/
echo -n "HTTPS /katalog/ (SSG): "
curl -s -o /dev/null -w "%{{http_code}}\\n" --resolve {domain}:443:127.0.0.1 https://{domain}/katalog/
echo -n "HTTPS /robots.txt: "
curl -s -o /dev/null -w "%{{http_code}}\\n" --resolve {domain}:443:127.0.0.1 https://{domain}/robots.txt
echo -n "HTTPS /sitemap.xml: "
curl -s -o /dev/null -w "%{{http_code}}\\n" --resolve {domain}:443:127.0.0.1 https://{domain}/sitemap.xml
echo -n "HTTPS /api/health (CAD): "
curl -sf --resolve {domain}:443:127.0.0.1 https://{domain}/api/health
echo ""
echo -n "HTTPS /api/crm/health (CRM): "
curl -sf --resolve {domain}:443:127.0.0.1 https://{domain}/api/crm/health
echo ""
echo "--- Server resources after deploy ---"
free -h | grep -E "Mem|Swap"
df -h / | tail -n 1
"""
    run_remote(vps, cmd, timeout=60)


def main() -> int:
    parser = argparse.ArgumentParser(description="Deploy hubeienergy.ru + Online CAD + CRM to VPS")
    parser.add_argument("--site-only", action="store_true", help="Deploy only static frontend dist/")
    parser.add_argument("--cad-only", action="store_true", help="Deploy only _ONLINE_CAD backend")
    parser.add_argument("--crm-only", action="store_true", help="Deploy only _CRM_BACKEND")
    args = parser.parse_args()

    deploy_all = not (args.site_only or args.cad_only or args.crm_only)
    cfg = load_config()
    vps, bastion = open_vps_connection(cfg)
    try:
        if deploy_all or args.site_only:
            deploy_site(vps, cfg)
            # Re-apply saved SEO settings if CRM backend is already installed
            if args.site_only:
                run_remote(
                    vps,
                    f"if [ -x /opt/hubei-crm/.venv/bin/python ] && [ -f /opt/hubei-crm/apply_seo_cli.py ]; then "
                    f"CRM_DATA_DIR=/var/lib/hubei-crm CRM_WEB_ROOT={cfg['vps']['web_root']} "
                    f"/opt/hubei-crm/.venv/bin/python /opt/hubei-crm/apply_seo_cli.py || true; fi",
                    timeout=30,
                )
        if deploy_all or args.cad_only:
            deploy_cad(vps, cfg)
        if deploy_all or args.crm_only:
            deploy_crm(vps, cfg)
        verify_vps(vps, cfg)
    finally:
        vps.close()
        if bastion is not None:
            bastion.close()

    log("\n[OK] Deployment to VPS completed successfully!")
    return 0


if __name__ == "__main__":
    try:
        raise SystemExit(main())
    except Exception as exc:
        print(f"\n[ERROR] Deploy failed: {exc}", file=sys.stderr)
        raise SystemExit(1)
