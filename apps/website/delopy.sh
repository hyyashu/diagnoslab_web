#!/usr/bin/env bash
set -e

# SSH deploy for diagnoslab.in (Hostinger)
# Usage: ./deploy.sh [--dry-run]   or   pnpm run deploy   or   pnpm run deploy:site
# (Use "pnpm run deploy", not "pnpm deploy" — pnpm reserves "deploy" for its own command.)
# Requires: out/ directory (run pnpm build first).
# Password: set DEPLOY_SSH_PASSWORD in .env (gitignored), or use an SSH key.

HOST="217.21.85.64"
PORT="65002"
USER="u343497435"
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$SCRIPT_DIR"

# Load .env if present ( .env is gitignored)
if [[ -f .env ]]; then
  set -a
  source .env
  set +a
fi

DEPLOY_SSH_PASSWORD="${DEPLOY_SSH_PASSWORD:-}"

if [[ -z "${DEPLOY_DOMAIN:-}" ]]; then
  echo "Error: DEPLOY_DOMAIN is not set. Set it in .env (e.g. ``DEPLOY_DOMAIN=diagnoslab.in``)." >&2
  exit 1
fi

# Path on server after ~/: domains/<domain>
REMOTE_BASE="domains/${DEPLOY_DOMAIN}"
PUBLIC_HTML="${REMOTE_BASE}/public_html"
PUBLIC_HTML_BACKUPS="${REMOTE_BASE}/public_html_backups"
BACKUPS="${REMOTE_BASE}/build_backups"
REMOTE="${USER}@${HOST}"

# Folders inside public_html that belong to other sites and must survive a
# website deploy. app/ is app.diagnoslab.in (the staff dashboard).
KEEP="app"
CLEAR_CMD="find ~/$PUBLIC_HTML -mindepth 1 -maxdepth 1 ! -name $KEEP -exec rm -rf {} +"

DRY_RUN=false
if [[ "${1:-}" == "--dry-run" ]]; then
  DRY_RUN=true
  echo "[dry-run] Would execute the following (zip only + printed commands)."
fi

if [[ ! -d "out" ]]; then
  echo "Error: out/ not found. Run 'pnpm build' first." >&2
  exit 1
fi

TS=$(date +%Y-%m-%d_%H-%M-%S)
ZIP_NAME="deploy.zip"

echo "Creating ${ZIP_NAME} from out/ ..."
(cd out && zip -r "../${ZIP_NAME}" .)

USE_SSHPASS=false
if [[ -n "${DEPLOY_SSH_PASSWORD:-}" ]] && command -v sshpass &>/dev/null; then
  USE_SSHPASS=true
elif [[ -n "${DEPLOY_SSH_PASSWORD:-}" ]]; then
  echo "Note: sshpass not found; you will be prompted for the password. Install with: brew install sshpass" >&2
fi

run_ssh() {
  local cmd="$1"
  if [[ "$USE_SSHPASS" == true ]]; then
    sshpass -p "$DEPLOY_SSH_PASSWORD" ssh -o StrictHostKeyChecking=accept-new -p "$PORT" "$REMOTE" "$cmd"
  else
    ssh -o StrictHostKeyChecking=accept-new -p "$PORT" "$REMOTE" "$cmd"
  fi
}

run_scp() {
  local src="$1"
  local dest="$2"
  if [[ "$USE_SSHPASS" == true ]]; then
    sshpass -p "$DEPLOY_SSH_PASSWORD" scp -o StrictHostKeyChecking=accept-new -P "$PORT" "$src" "$dest"
  else
    scp -o StrictHostKeyChecking=accept-new -P "$PORT" "$src" "$dest"
  fi
}

if [[ "$DRY_RUN" == true ]]; then
  echo "[dry-run] ssh -p $PORT $REMOTE \"mkdir -p ~/$PUBLIC_HTML_BACKUPS ~/$BACKUPS\""
  echo "[dry-run] ssh -p $PORT $REMOTE \"cd ~/$REMOTE_BASE && zip -r ~/$PUBLIC_HTML_BACKUPS/public_html_backup_$TS.zip public_html\""
  echo "[dry-run] ssh -p $PORT $REMOTE \"$CLEAR_CMD\""
  echo "[dry-run] scp -P $PORT $ZIP_NAME $REMOTE:~/$PUBLIC_HTML/"
  echo "[dry-run] ssh -p $PORT $REMOTE \"cd ~/$PUBLIC_HTML && unzip -o $ZIP_NAME\""
  echo "[dry-run] ssh -p $PORT $REMOTE \"mv ~/$PUBLIC_HTML/$ZIP_NAME ~/$BACKUPS/out_$TS.zip\""
  echo "[dry-run] Done. deploy.zip created."
  exit 0
fi

echo "Creating public_html_backups and build_backups, backing up current public_html..."
run_ssh "mkdir -p ~/$PUBLIC_HTML_BACKUPS ~/$BACKUPS ~/$PUBLIC_HTML"
run_ssh "cd ~/$REMOTE_BASE && zip -r ~/$PUBLIC_HTML_BACKUPS/public_html_backup_${TS}.zip public_html"

echo "Clearing public_html (keeping $KEEP/)..."
run_ssh "$CLEAR_CMD"

echo "Uploading ${ZIP_NAME}..."
run_scp "$ZIP_NAME" "$REMOTE:~/$PUBLIC_HTML/"
rm -f "$ZIP_NAME"

echo "Extracting in public_html..."
run_ssh "cd ~/$PUBLIC_HTML && unzip -o $ZIP_NAME"

echo "Moving deploy zip to build_backups as out_${TS}.zip..."
run_ssh "mv ~/$PUBLIC_HTML/$ZIP_NAME ~/$BACKUPS/out_${TS}.zip"

echo "Done. Full backup: public_html_backups/public_html_backup_${TS}.zip, deployed zip: build_backups/out_${TS}.zip"
