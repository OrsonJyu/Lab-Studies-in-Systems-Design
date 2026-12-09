#!/usr/bin/env python3
"""Replace only the Camera console page's interface on a running Node-RED.

    python3 project-camera/deploy/update_console.py http://<ROCK>:1880          # print what would change
    python3 project-camera/deploy/update_console.py http://<ROCK>:1880 --apply  # back up all flows, then update

Changes one field, `format` of the template node c5531ca000000014, taken from camera-recorder.json.
Every other node keeps exactly what the server has (other teams' tabs, page order, CAMERAS addresses).
Deploys in 'modified nodes' mode with the current revision, so a concurrent edit makes Node-RED refuse.
"""
import json, os, sys, time, urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
FLOW = ROOT / 'project-camera' / 'flows' / 'camera-recorder.json'
BACKUPS = ROOT / '.local' / 'backups'
NODE = 'c5531ca000000014'
HEADERS = {'Node-RED-API-Version': 'v2', 'Content-Type': 'application/json', 'Accept': 'application/json'}
DIRECT = urllib.request.build_opener(urllib.request.ProxyHandler({}))   # LAN: never via a proxy


def flows(base, body=None):
    req = urllib.request.Request(base + '/flows', None if body is None else json.dumps(body).encode(),
                                 dict(HEADERS, **({'Node-RED-Deployment-Type': 'nodes'} if body else {})),
                                 method='POST' if body else 'GET')
    with DIRECT.open(req, timeout=15) as r:
        return json.loads(r.read() or b'null')


def main(base, apply):
    state = flows(base)
    want = next(n for n in json.loads(FLOW.read_text()) if n['id'] == NODE)['format']
    if not any(n['id'] == NODE for n in state['flows']):
        sys.exit(f'{base} 上没有节点 {NODE}；先用 gecko_rock.py 安装摄像头标签。')
    new = [dict(n, format=want) if n['id'] == NODE else n for n in state['flows']]
    changed = [a['id'] for a, b in zip(state['flows'], new) if a != b]
    print(f'{len(new)} 个节点，要改的：{changed or "无（已是最新）"}')
    if not changed or not apply:
        return
    BACKUPS.mkdir(mode=0o700, parents=True, exist_ok=True)
    backup = BACKUPS / f"node-red-flows-{time.strftime('%Y%m%d%H%M%S')}.json"
    backup.write_text(json.dumps(state, indent=1))
    os.chmod(backup, 0o600)
    flows(base, {'flows': new, 'rev': state['rev']})
    after = flows(base)['flows']
    ok = len(after) == len(new) and next(n for n in after if n['id'] == NODE)['format'] == want
    print(f"回读{'一致' if ok else '不一致，请在编辑器里检查'}（部署前备份：{backup}）")
    sys.exit(0 if ok else 1)


if __name__ == '__main__':
    if len(sys.argv) < 2:
        sys.exit(__doc__)
    main(sys.argv[1].rstrip('/'), '--apply' in sys.argv[2:])
