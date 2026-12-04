#!/bin/sh
# Start the recorder and the web page on the ROCK if they are not running.
# Uses config.json next to this script. Logs go to /tmp/recorder.out and /tmp/webview.out.
cd "$(dirname "$0")" || exit 1
started=""
result=$(python3 webview.py --config config.json --recorder-action start) || exit 1
if [ "$result" = "recorder started" ]; then
  started="$started recorder"
else
  echo "$result"
fi
if pgrep -f "webview.py" >/dev/null; then
  echo "web page already running"
else
  setsid nohup python3 webview.py --config config.json </dev/null >>/tmp/webview.out 2>&1 &
  started="$started webview"
fi
sleep 3
if ! python3 webview.py --config config.json --recorder-action status || ! pgrep -f "webview.py" >/dev/null; then
  echo "failed to start recorder or web page (see /tmp/recorder.out, /tmp/webview.out)" >&2
  exit 1
fi
[ -n "$started" ] && echo "started:$started"
exit 0
