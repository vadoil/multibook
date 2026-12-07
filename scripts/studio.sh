#!/bin/sh
set -eu
case "${1:-}" in
 products|create|list|submit|attach) args="$1";;
 get) case "${2:-}" in ''|*[!0-9]*) exit 2;; esac; args="get $2";;
 *) echo 'products | create | list | get ID | submit < result.json | attach < media.json' >&2; exit 2;;
esac
# Only editorial records. The remote command has no general SQL or publication operation.
ssh -T -o BatchMode=yes -o StrictHostKeyChecking=yes "${MULTIBOOK_SSH:-root@31.129.99.195}" "cd /srv/multibook-preview/current && runuser -u multibook-preview -- env DATABASE_PATH=/srv/multibook-preview/shared/data/multibook.db /usr/local/bin/node scripts/editorial-agent.cjs $args"
