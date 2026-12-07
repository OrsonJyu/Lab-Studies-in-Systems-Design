#!/bin/sh
# Start the recorder and the web page on the ROCK if they are not running.
# An optional config path is relative to this script (or absolute).
cd "$(dirname "$0")" || exit 1
config=${1:-config.json}
python3 webview.py --config "$config" --recorder-action start || exit 1
python3 webview.py --config "$config" --start-webview || exit 1
if ! python3 webview.py --config "$config" --recorder-action status; then
  echo "recorder exited during startup (see /tmp/recorder*.out)" >&2
  exit 1
fi
