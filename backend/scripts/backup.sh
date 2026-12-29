#!/usr/bin/env bash
# Execute under a trusted private account; never commit secrets or dumps.
set -euo pipefail
umask 077
: "${SUPABASE_DB_URL:?Configure the private database URL}"
: "${PRISM_BACKUP_DIR:?Configure a private off-device backup directory}"
: "${PRISM_BACKUP_PASSPHRASE:?Configure encryption passphrase}"
mkdir -p "$PRISM_BACKUP_DIR"
stamp="$(date -u +%Y%m%dT%H%M%SZ)"; tmp="$(mktemp -d)"
trap 'rm -rf "$tmp"' EXIT
pg_dump --format=custom --no-owner --no-acl "$SUPABASE_DB_URL" > "$tmp/prism.dump"
pg_restore --list "$tmp/prism.dump" > "$tmp/manifest.txt"
tar -C "$tmp" -czf "$tmp/prism.tar.gz" prism.dump manifest.txt
printf '%s' "$PRISM_BACKUP_PASSPHRASE" | gpg --batch --yes --pinentry-mode loopback --passphrase-fd 0 --symmetric --cipher-algo AES256 --output "$PRISM_BACKUP_DIR/$stamp.tar.gz.gpg.tmp" "$tmp/prism.tar.gz"
mv "$PRISM_BACKUP_DIR/$stamp.tar.gz.gpg.tmp" "$PRISM_BACKUP_DIR/$stamp.tar.gz.gpg"
sha256sum "$PRISM_BACKUP_DIR/$stamp.tar.gz.gpg" > "$PRISM_BACKUP_DIR/$stamp.sha256"
printf '%s\n' "$stamp" > "$PRISM_BACKUP_DIR/last-success.txt"
# 7-day rolling encrypted retention; keep periodic archival copies separately.
find "$PRISM_BACKUP_DIR" -type f \( -name '*.tar.gz.gpg' -o -name '*.sha256' \) -mtime +7 -delete
