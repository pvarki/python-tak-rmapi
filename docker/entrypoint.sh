#!/bin/bash
# shellcheck disable=SC1091
. /container-init.sh

mkdir -p /ui_files/tak
if [ -d "/ui_build" ]; then
    echo "Copying UI files from /ui_build → /ui_files/tak ..."
    cp -r /ui_build/* /ui_files/tak/
else
    echo "No UI found at /ui_build, skipping copy."
fi

# The UI reads its switches from this file. Auto import makes ATAK download the
# client package itself, which fails when ATAK does not trust the HTTPS
# certificate of the deployment yet.
case "${TI_UI_ATAK_AUTO_IMPORT:=true}" in
  true | false) ;;
  *)
    echo "TI_UI_ATAK_AUTO_IMPORT must be true or false, got '$TI_UI_ATAK_AUTO_IMPORT'" >&2
    exit 1
    ;;
esac
# The UI links to client installers, such as WinTAK, under this address. A
# deployment that cannot reach the public storage points it at its own copy.
: "${TI_DOWNLOADS_BASE_URL:=https://arkipublic.blob.core.windows.net/ohjelmistot}"
base_url='^https?://([a-zA-Z0-9_][a-zA-Z0-9._-]*|\[[a-fA-F0-9:]+\])(:[0-9]+)?(/[^?#"\\[:space:]]*)?$'
if [[ ! $TI_DOWNLOADS_BASE_URL =~ $base_url ]]; then
  echo "TI_DOWNLOADS_BASE_URL needs an HTTP or HTTPS host and an optional path without a query or fragment" >&2
  exit 1
fi
if [[ -n ${TI_DOCS_BASE_URL+x} && ! $TI_DOCS_BASE_URL =~ $base_url ]]; then
  echo "TI_DOCS_BASE_URL needs an HTTP or HTTPS host and an optional path without a query or fragment" >&2
  exit 1
fi
echo "{\"atakAutoImport\": $TI_UI_ATAK_AUTO_IMPORT, \"downloadsBaseUrl\": \"${TI_DOWNLOADS_BASE_URL%/}\"}" \
  >/ui_files/tak/config.json

export TAKRMAPI_SECRET_KEY=${RMAPI_SECRET_KEY:-$(dd if=/dev/random bs=32 count=1 | base64 2>/dev/null)}

if [ "$#" -eq 0 ]; then
  exec gunicorn "takrmapi.app:get_app()" --bind 0.0.0.0:8003 --forwarded-allow-ips='*' -w 2 -k uvicorn.workers.UvicornWorker
else
  exec "$@"
fi
