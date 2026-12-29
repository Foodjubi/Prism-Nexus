#!/usr/bin/env bash
set -euo pipefail
umask 077
: "${PRISM_BACKUP_PASSPHRASE:?Configure encryption passphrase}"
archive="${1:?Encrypted backup path}";tmp="$(mktemp -d)";trap 'rm -rf "$tmp"' EXIT
printf '%s' "$PRISM_BACKUP_PASSPHRASE" | gpg --batch --pinentry-mode loopback --passphrase-fd 0 --decrypt "$archive" > "$tmp/backup.tar.gz"
tar -xzf "$tmp/backup.tar.gz" -C "$tmp"
pg_restore --list "$tmp/prism.dump" > /dev/null
if [[ -n "${PRISM_RESTORE_TEST_URL:-}" ]];then
  [[ "${PRISM_CONFIRM_TEST_RESTORE:-}" == YES ]] || { echo "Refus: expliciter la restauration vers une base de test vide."; exit 1; }
  pg_restore --no-owner --no-acl --exit-on-error --dbname="$PRISM_RESTORE_TEST_URL" "$tmp/prism.dump"
fi
echo "Archive déchiffrée et catalogue pg_restore validés."
