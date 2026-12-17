#!/usr/bin/env bash
set -e

# SSH deploy for diagnoslab.in (Hostinger)
# Usage: bash deploy.sh [--dry-run]   or, from the repo root, pnpm deploy:website
# Requires: out/ directory (run the Astro build first).
#
# The live site is never emptied: the zip is uploaded and unpacked next to
# public_html first, and only then are the changed files moved into place.
# If the upload is slow or fails, the live site is untouched.
# The password comes only from DEPLOY_SSH_PASSWORD in .env (gitignored);
# never write it into this file.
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

DRY_RUN=false
if [[ "${1:-}" == "--dry-run" ]]; then
  DRY_RUN=true
  echo "[dry-run] Would execute the following (zip only + printed commands)."
fi

if [[ ! -d "out" ]]; then
  echo "Error: out/ not found. Run 'pnpm build' first." >&2
  exit 1
fi
for f in index.html .htaccess; do
  [[ -f "out/$f" ]] || { echo "Error: out/$f is missing; the build looks incomplete." >&2; exit 1; }
done

TS=$(date +%Y-%m-%d_%H-%M-%S)
ZIP_NAME="deploy.zip"
REMOTE_ZIP="$BACKUPS/out_${TS}.zip"
STAGING="${REMOTE_BASE}/deploy_staging_${TS}"

BACKUP_CMD="cd ~/$REMOTE_BASE && zip -qr ~/$PUBLIC_HTML_BACKUPS/public_html_backup_${TS}.zip public_html"
# Unpacks the upload beside the live site; a broken zip stops here.
UNPACK_CMD="mkdir ~/$STAGING && unzip -q ~/$REMOTE_ZIP -d ~/$STAGING && test -f ~/$STAGING/index.html && test -f ~/$STAGING/.htaccess"
# Copies only what changed, puts it all in place at the end, then removes
# files the new build no longer has.
SWITCH_CMD="rsync -a --checksum --delay-updates --delete-delay --exclude=/$KEEP/ ~/$STAGING/ ~/$PUBLIC_HTML/"
CLEANUP_CMD="rm -rf ~/$STAGING"

echo "Creating ${ZIP_NAME} from out/ ..."
rm -f "$ZIP_NAME"
(cd out && zip -qr "../${ZIP_NAME}" .)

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
  echo "[dry-run] ssh -p $PORT $REMOTE \"mkdir -p ~/$PUBLIC_HTML_BACKUPS ~/$BACKUPS ~/$PUBLIC_HTML\""
  echo "[dry-run] scp -P $PORT $ZIP_NAME $REMOTE:~/$REMOTE_ZIP"
  echo "[dry-run] ssh -p $PORT $REMOTE \"$UNPACK_CMD\""
  echo "[dry-run] ssh -p $PORT $REMOTE \"$BACKUP_CMD\""
  echo "[dry-run] ssh -p $PORT $REMOTE \"$SWITCH_CMD\""
  echo "[dry-run] ssh -p $PORT $REMOTE \"$CLEANUP_CMD\""
  echo "[dry-run] Done. deploy.zip created."
  exit 0
fi

echo "Uploading ${ZIP_NAME} (the live site stays up)..."
run_ssh "mkdir -p ~/$PUBLIC_HTML_BACKUPS ~/$BACKUPS ~/$PUBLIC_HTML"
run_scp "$ZIP_NAME" "$REMOTE:~/$REMOTE_ZIP"
rm -f "$ZIP_NAME"

echo "Unpacking next to the live site..."
run_ssh "$UNPACK_CMD" || { run_ssh "$CLEANUP_CMD"; echo "Error: the upload is incomplete. The live site was not changed." >&2; exit 1; }

echo "Backing up the live site..."
run_ssh "$BACKUP_CMD"

echo "Switching to the new version (keeping $KEEP/)..."
run_ssh "$SWITCH_CMD"
run_ssh "$CLEANUP_CMD"

echo "Done. Full backup: public_html_backups/public_html_backup_${TS}.zip, deployed zip: build_backups/out_${TS}.zip"
