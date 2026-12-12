#!/bin/sh
# Stop only the recorder (SIGINT saves an open event as partial).
cd "$(dirname "$0")" || exit 1
exec python3 webview.py --config "${1:-config.json}" --recorder-action stop
