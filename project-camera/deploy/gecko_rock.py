#!/usr/bin/env python3
"""Deploy and run the SD5531 gecko recorder on the shared ROCK 4C+ (Python 3.9+, stdlib only).

Runs on a computer on the team router, next to the ROCK and the IP camera. Everything on
the ROCK is done over SSH; Node-RED is updated through its admin API. Nothing here changes
any network configuration.

  python3 project-camera/deploy/gecko_rock.py           start (default): check, deploy, record
  python3 project-camera/deploy/gecko_rock.py status    what is running and what was stored
  python3 project-camera/deploy/gecko_rock.py stop      stop recording (an open event is kept)

`start` is safe to repeat. It
  - checks the ROCK, the camera and the 2 TB disk at /mnt/sd5531-data (never records to the
    microSD when the disk is missing);
  - deploys project-camera/src/recorder by SHA-256 and runs its self-test after a change;
  - points the recorder at the disk (camera/recordings), keeps gecko-movement triggering,
    copies earlier clips from ~/sd5531/events (originals stay);
  - sets the ROCK clock from this computer and the camera clock from the ROCK;
  - (re)starts the recorder and its web page, then installs or updates the Node-RED tab
    "SD5531 · Camera recorder" (live view page, events into sd5531.camera_events, one live
    status document per second into sd5531.camera_live) and checks that MongoDB took them.

Site values (addresses, login user) live in the git-ignored .local/rock-deploy.json; camera
credentials only on the ROCK in ~/sd5531/private (0600). Passwords are typed at prompts and
never stored or printed.
"""
import argparse, copy, getpass, hashlib, io, ipaddress, json, os, re, shlex, shutil, socket
import subprocess, sys, tarfile, time, urllib.error, urllib.request, webbrowser
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]                       # repository root
CONFIG = ROOT / '.local' / 'rock-deploy.json'
BACKUPS = ROOT / '.local' / 'backups'
SRC = ROOT / 'project-camera' / 'src' / 'recorder'
FLOW = ROOT / 'project-camera' / 'flows' / 'camera-recorder.json'
CODE = ['recorder.py', 'tracker.py', 'webview.py', 'webview.html', 'cam_time.py',
        'start.sh', 'stop.sh', 'test_recorder.py', 'test_tracker.py', 'test_webview.py']
SELF_TEST = ['test_recorder.AnalyzerTests', 'test_recorder.RulesTests', 'test_recorder.TrackerTests',
             'test_tracker.TrackerTests', 'test_tracker.ColourTests']
REMOTE = '~/sd5531'
DISK = '/mnt/sd5531-data'
RECORDINGS = DISK + '/camera/recordings'
OLD_EVENTS = REMOTE + '/events'
SOCKET = '/tmp/sd5531-lab-ssh.sock'
TAB = 'c5531ca000000001'                     # Node-RED tab id in camera-recorder.json
OUR_NODE = re.compile(r'^c5531ca[0-9a-f]{9}$')
DIRECT = urllib.request.build_opener(urllib.request.ProxyHandler({}))   # LAN: never via a proxy
# Recorder settings this deployment needs; everything else in config.json is kept.
TEMPLATE = {'output_dir': RECORDINGS, 'pre_roll_s': 4.0, 'still_s': 5.0,
            'motion': {'enabled': True, 'trigger': 'gecko', 'size_filter': False, 'pixel_threshold': 15},
            'web': {'port': 8080}}


def say(msg=''):
    print(msg, flush=True)


def fail(msg):
    say('✗ ' + msg)
    sys.exit(1)


# ---------------------------------------------------------------- site configuration

def ask(prompt, default=None, check=None):
    while True:
        v = input(f'{prompt}' + (f' [{default}]' if default else '') + '：').strip() or (default or '')
        if v and (check is None or check(v)):
            return v
        say('  格式不对，请重新输入。')


def is_ip(v):
    try:
        ipaddress.ip_address(v)
        return True
    except ValueError:
        return False


def load_config():
    if not CONFIG.exists():
        say(f'还没有 {CONFIG.relative_to(ROOT)}（只存本机，不进 Git）。按现场填写：')
        c = {'rock_ip': ask('ROCK 在团队路由器上的地址', check=is_ip),
             'ssh_user': ask('ROCK 登录用户名', 'radxa', check=lambda v: re.fullmatch(r'[A-Za-z_][A-Za-z0-9_.-]*', v)),
             'ssh_host_key_alias': ask('已信任的主机密钥别名（没有就直接回车，用 ROCK 地址）', '-'),
             'camera_ip': ask('摄像头地址', check=is_ip), 'rtsp_port': 554, 'onvif_port': 8899}
        if c['ssh_host_key_alias'] == '-':
            c['ssh_host_key_alias'] = c['rock_ip']
        CONFIG.parent.mkdir(mode=0o700, exist_ok=True)
        CONFIG.write_text(json.dumps(c, indent=2) + '\n')
        os.chmod(CONFIG, 0o600)
        say(f'✓ 已写入 {CONFIG.relative_to(ROOT)}')
    c = json.loads(CONFIG.read_text())
    for key in ('rock_ip', 'camera_ip'):
        if not is_ip(c.get(key, '')):
            fail(f'{CONFIG.relative_to(ROOT)} 里的 {key} 不是地址。')
    c.setdefault('ssh_user', 'radxa')
    c.setdefault('ssh_host_key_alias', c['rock_ip'])
    c.setdefault('rtsp_port', 554)
    c.setdefault('onvif_port', 8899)
    c['base'] = f"http://{c['rock_ip']}:8080"
    c['node_red'] = f"http://{c['rock_ip']}:1880"
    return c


# ---------------------------------------------------------------- SSH

def ssh_base(cfg, strict='yes'):
    return ['ssh', '-S', SOCKET, '-o', 'HostKeyAlias=' + cfg['ssh_host_key_alias'],
            '-o', 'StrictHostKeyChecking=' + strict, '-o', 'ConnectTimeout=8',
            f"{cfg['ssh_user']}@{cfg['rock_ip']}"]


def ssh_alive(cfg):
    return subprocess.run(ssh_base(cfg)[:3] + ['-O', 'check', ssh_base(cfg)[-1]],
                          capture_output=True).returncode == 0


def ensure_ssh(cfg):
    """One password prompt opens a shared connection kept for 4 hours."""
    if ssh_alive(cfg):
        return
    if os.path.exists(SOCKET):
        os.remove(SOCKET)
    say('连接 ROCK。出现 password 提示时，输入 ROCK 的登录密码。')
    say('（首次连接会显示主机密钥指纹：在 ROCK 上运行 ssh-keygen -lf /etc/ssh/ssh_host_ed25519_key.pub 核对一致才输入 yes）')
    cmd = ssh_base(cfg, 'ask')
    r = subprocess.run(cmd[:-1] + ['-f', '-N', '-M', '-o', 'ControlPersist=4h', cmd[-1]])
    if r.returncode or not ssh_alive(cfg):
        fail('无法登录 ROCK：检查 ROCK 电源、地址和密码。')


def rock(cfg, command, data=None, check=True, timeout=120):
    r = subprocess.run(ssh_base(cfg) + [command], input=data, capture_output=True, timeout=timeout)
    if check and r.returncode:
        fail(f'ROCK 上执行失败：{command[:60]}…\n{r.stderr.decode(errors="replace")[-400:]}')
    return r


def rock_text(cfg, command, **kw):
    return rock(cfg, command, **kw).stdout.decode(errors='replace')


class Sudo:
    """Asks for the ROCK password once per run, only when a step needs root."""
    def __init__(self, cfg):
        self.cfg, self.password = cfg, None

    def run(self, command, why):
        if self.password is None:
            say(f'需要 ROCK 的 sudo 权限：{why}')
            self.password = getpass.getpass('请输入 ROCK 登录密码（输入时不显示，不保存）：')
        r = rock(self.cfg, "sudo -S -p '' sh -c " + shlex.quote(command),
                 data=(self.password + '\n').encode(), check=False)
        if r.returncode:
            self.password = None
            fail(f'sudo 失败（密码不对或被拒绝）：{why}')
        return r


# ---------------------------------------------------------------- checks

def port_open(ip, port, timeout=3):
    try:
        with socket.create_connection((ip, port), timeout):
            return True
    except OSError:
        return False


def check_network(cfg):
    ok = True
    for what, ip, port in [('ROCK SSH', cfg['rock_ip'], 22), ('Node-RED', cfg['rock_ip'], 1880),
                           ('摄像头 RTSP', cfg['camera_ip'], cfg['rtsp_port']),
                           ('摄像头 ONVIF', cfg['camera_ip'], cfg['onvif_port'])]:
        up = port_open(ip, port)
        say(f'  ✓ {what} 可达' if up else f'  ✗ {what} 连不上（{ip}:{port}）')
        ok &= up
    return ok


def rock_prereqs(cfg):
    out = rock_text(cfg, 'python3 -c "import sys;print(sys.version_info[:2] >= (3, 9))"; '
                         'command -v ffmpeg >/dev/null && echo ffmpeg; command -v ffprobe >/dev/null && echo ffprobe',
                    check=False)
    missing = [n for n, ok in (('Python 3.9+', 'True' in out), ('ffmpeg', 'ffmpeg' in out.split()),
                               ('ffprobe', 'ffprobe' in out.split())) if not ok]
    if missing:
        fail('ROCK 缺少：' + '、'.join(missing) + '。在 ROCK 上运行：sudo apt install -y ffmpeg python3')
    say('  ✓ ROCK 上有 Python 3.9+、ffmpeg、ffprobe')


def check_disk(cfg, sudo):
    """Recordings go to the 2 TB disk only. If it is not mounted the directory would be
    created on the microSD instead, so stop here."""
    if rock(cfg, f'findmnt -n --mountpoint {DISK} >/dev/null', check=False).returncode:
        fail(f'机械硬盘没有挂载在 {DISK}。接好硬盘后在 ROCK 上运行 sudo mount -a，再重试。')
    free_gb = int(rock_text(cfg, f'df -Pk {DISK} | tail -1').split()[3]) / 2**20
    if rock(cfg, f'test -d {RECORDINGS} && test -w {RECORDINGS}', check=False).returncode:
        sudo.run(f'install -d -o {cfg["ssh_user"]} -g {cfg["ssh_user"]} -m 0755 {RECORDINGS}',
                 f'让 {cfg["ssh_user"]} 能写 {RECORDINGS}')
    rock(cfg, f'test -w {RECORDINGS}')
    say(f'  ✓ 机械硬盘已挂载，录像目录 {RECORDINGS} 可写，剩余 {free_gb:.0f} GB')
    if free_gb < 20:
        say('  ! 硬盘剩余不到 20 GB')


def clock_offset(cfg, samples=5):
    """This computer minus ROCK clock in seconds, from the lowest round-trip sample."""
    best = None
    for _ in range(samples):
        t0 = time.time()
        out = rock_text(cfg, 'date +%s.%N')
        t1 = time.time()
        if best is None or t1 - t0 < best[1]:
            best = ((t0 + t1) / 2 - float(out), t1 - t0)
    return best[0]


def board_clock(cfg, sudo):
    off = clock_offset(cfg)
    if abs(off) <= 1:
        say(f'  ✓ ROCK 时间正常（差 {off * 1000:.0f} 毫秒）')
        return
    # The offset is applied after sudo accepts the password, so typing time does not matter.
    apply = ("import subprocess,time;"
             f"subprocess.run(['date','-u','-s','@%.6f'%(time.time()+{off!r})],check=True,stdout=subprocess.DEVNULL)")
    sudo.run('python3 -c ' + shlex.quote(apply), f'ROCK 时间与本机差 {off:+.2f} 秒，录像时间戳用 ROCK 时间')
    say(f'  ✓ ROCK 时间已校准（剩余偏差 {clock_offset(cfg) * 1000:.0f} 毫秒）')


def camera_clock(cfg):
    """The camera forgets a manually set time on power loss; set it from the ROCK."""
    def offset(mode):
        out = rock_text(cfg, f"python3 {REMOTE}/recorder/cam_time.py {cfg['onvif_port']} {mode}", check=False).strip()
        try:
            return json.loads(out.splitlines()[-1])['camera_minus_board_s']
        except (ValueError, IndexError, KeyError):
            return None
    cam = offset('check')
    if cam is None:
        say('  ! 读不到摄像头时间（不影响录制，只影响画面上的时间）')
    elif abs(cam) > 1:
        after = offset('set')
        say(f'  ✓ 摄像头画面时间已按 ROCK 校准（原差 {cam:+.0f} 秒）' if after is not None and abs(after) <= 1
            else f'  ! 摄像头时间校准未成功（读回 {after}）')
    else:
        say(f'  ✓ 摄像头画面时间正常（差 {cam:+.1f} 秒）')


# ---------------------------------------------------------------- recorder on the ROCK

def code_digest():
    return {f: hashlib.sha256((SRC / f).read_bytes()).hexdigest() for f in CODE}


def remote_digest(cfg):
    out = rock_text(cfg, f'cd {REMOTE}/recorder 2>/dev/null && sha256sum ' + ' '.join(CODE), check=False)
    return {line.split()[1]: line.split()[0] for line in out.splitlines() if len(line.split()) == 2}


def deploy(cfg):
    """Copy the recorder code (the ROCK has no rsync); keeps config.json and the detection area."""
    if remote_digest(cfg) == code_digest():
        say('  ✓ ROCK 上的程序与本仓库一致')
        return False
    buf = io.BytesIO()
    with tarfile.open(fileobj=buf, mode='w:gz') as tar:
        for f in CODE:
            tar.add(SRC / f, arcname=f)
    rock(cfg, f'mkdir -p {REMOTE}/recorder && tar xzf - -C {REMOTE}/recorder', data=buf.getvalue())
    if remote_digest(cfg) != code_digest():
        fail('部署后 ROCK 上的文件校验不一致。')
    say('  ✓ 程序已部署到 ROCK（SHA-256 核对一致）')
    r = rock(cfg, f'cd {REMOTE}/recorder && python3 -m unittest -q ' + ' '.join(SELF_TEST), check=False, timeout=300)
    tail = (r.stderr.decode(errors='replace').strip().splitlines() or [''])[-1]
    if r.returncode:
        fail(f'ROCK 上的自检没通过：{tail}')
    say(f'  ✓ 自检：{tail}')
    return True


def merged_config(current, cfg):
    new = copy.deepcopy(current)
    for key, value in TEMPLATE.items():
        if isinstance(value, dict):
            new.setdefault(key, {})
            for k, v in value.items():
                # keep a deliberately chosen trigger/threshold; only the storage and address are forced
                if k not in new[key] or key == 'web':
                    new[key][k] = v
        elif key == 'output_dir' or key not in new:
            new[key] = value
    new['web']['bind'] = cfg['rock_ip']
    return new


def ensure_rock_config(cfg):
    """Point the recorder at the disk and the ROCK's current address. Backs up before a change."""
    path = f'{REMOTE}/recorder/config.json'
    raw = rock_text(cfg, f'cat {path} 2>/dev/null', check=False)
    current = json.loads(raw) if raw.strip() else {}
    new = merged_config(current, cfg)
    if new == current:
        say(f"  ✓ 录制配置：存到硬盘，触发方式 {new['motion']['trigger']}，网页 {cfg['base']}")
        return False
    stamp = time.strftime('%Y%m%d%H%M%S')
    if current:
        rock(cfg, f'cp -p {path} {path}.bak-{stamp}')
    rock(cfg, f'cat > {path}', data=(json.dumps(new, indent=2) + '\n').encode())
    changed = sorted(k for k in set(new) | set(current) if new.get(k) != current.get(k))
    say(f"  ✓ 录制配置已更新（{', '.join(changed)}）" + (f'，原文件备份为 config.json.bak-{stamp}' if current else ''))
    return True


def ensure_camera_files(cfg):
    """Stream URIs (with camera credentials) only ever exist on the ROCK, mode 0600."""
    if rock(cfg, f'test -f {REMOTE}/private/camera_source.json && test -f {REMOTE}/private/camera_substream.json',
            check=False).returncode == 0:
        say('  ✓ ROCK 上已有摄像头码流配置')
        return
    say('\nROCK 上还没有摄像头码流配置。请输入摄像头的 RTSP 登录信息（只写到 ROCK 上，权限 0600）。')
    user = input('摄像头用户名 [admin]：').strip() or 'admin'
    password = getpass.getpass('摄像头密码（输入时不显示；没有就直接回车）：')
    for name, stream, profile in (('camera_source.json', 0, 'main'), ('camera_substream.json', 1, 'sub')):
        # This camera (GK7205V200 firmware) takes the credentials in the RTSP path.
        uri = (f"rtsp://{cfg['camera_ip']}:{cfg['rtsp_port']}/user={user}_password={password}"
               f"_channel=0_stream={stream}&onvif=0.sdp?real_stream")
        rock(cfg, f'umask 077 && mkdir -p {REMOTE}/private && cat > {REMOTE}/private/{name}',
             data=json.dumps({'profile': profile, 'uri': uri}).encode())
    del password
    say('  ✓ 摄像头码流配置已写到 ROCK')


def copy_old_clips(cfg):
    """Copy earlier event records and clips from the microSD to the disk; originals stay."""
    script = (
        "import os,re,shutil;from pathlib import Path\n"
        f"src=Path(os.path.expanduser('{OLD_EVENTS}'));dst=Path('{RECORDINGS}')\n"
        "name=re.compile(r'^[0-9]{8}-[0-9]{6}-[0-9a-f]{6}\\.(json|mp4)$')\n"
        "n=0\n"
        "for p in (sorted(src.iterdir()) if src.is_dir() else []):\n"
        "    if name.match(p.name) and not (dst/p.name).exists():\n"
        "        shutil.copy2(p,dst/(p.name+'.part'));os.replace(dst/(p.name+'.part'),dst/p.name);n+=1\n"
        "print(n)")
    n = int(rock_text(cfg, 'python3 -c ' + shlex.quote(script), timeout=600).strip() or 0)
    if n:
        say(f'  ✓ 从 microSD 复制了 {n} 个早期记录/片段到硬盘（原文件保留在 {OLD_EVENTS}）')


def api(cfg, path, timeout=4):
    with DIRECT.open(cfg['base'] + path, timeout=timeout) as r:
        return r.read()


def status_json(cfg):
    try:
        return json.loads(api(cfg, '/api/status'))
    except (OSError, ValueError):
        return None


def wait_running(cfg, seconds=25):
    end = time.time() + seconds
    while time.time() < end:
        s = status_json(cfg)
        r = s and s.get('recorder')
        if r and s['board_time'] - r['t'] < 5 and r['segmenter_alive'] and r['detector_alive']:
            return s
        time.sleep(1)
    return None


def restart_recorder(cfg, restart):
    if restart:
        rock(cfg, f'sh {REMOTE}/recorder/stop.sh', timeout=60)
        # An updated webview or config needs a reload during deployment.
        rock(cfg, f'cd {REMOTE}/recorder && python3 webview.py --config config.json --stop-webview',
             timeout=60)
    out = rock_text(cfg, f'sh {REMOTE}/recorder/start.sh </dev/null').strip()
    say('  ' + (out or '已在运行'))
    s = wait_running(cfg)
    if not s:
        fail('录制程序没有正常运行。查看 ROCK 上的 /tmp/recorder.out 和 /tmp/webview.out。')
    return s


# ---------------------------------------------------------------- Node-RED and MongoDB

def node_red(cfg, path, body=None, headers=None, timeout=15):
    req = urllib.request.Request(cfg['node_red'] + path, method='POST' if body is not None else 'GET',
                                 data=None if body is None else json.dumps(body).encode(),
                                 headers={'Node-RED-API-Version': 'v2', 'Content-Type': 'application/json',
                                          'Accept': 'application/json', **(headers or {})})
    try:
        with DIRECT.open(req, timeout=timeout) as r:
            return json.loads(r.read() or b'null')
    except urllib.error.HTTPError as e:
        if e.code in (401, 403):
            fail('Node-RED 编辑器需要登录，脚本不能自动更新。请在编辑器里导入 project-camera/flows/camera-recorder.json。')
        raise


def wanted_flow(cfg):
    nodes = json.loads(FLOW.read_text())
    for n in nodes:
        if n['id'] == TAB:
            setting = next(e for e in n['env'] if e['name'] == 'CAMERAS')
            cameras = json.loads(setting['value'])
            cameras[0]['base'] = cfg['base']
            setting['value'] = json.dumps(cameras, separators=(',', ':'))
    return nodes


def ensure_flow(cfg):
    """Install or update only our nodes (ids c5531ca…); other teams' flows are left as they are.
    Deploys with the editor's 'modified nodes' mode and the current revision, so a concurrent
    edit makes Node-RED refuse instead of overwriting it."""
    state = node_red(cfg, '/flows')
    flows, rev = state['flows'], state['rev']
    ids = {n['id'] for n in flows}
    for need, what in (('e3736a6d6bf994a8', 'Dashboard（ui-base）'), ('59c360dc8dbec0ac', 'Dashboard 主题')):
        if need not in ids:
            fail(f'Node-RED 上找不到现有的 {what}。摄像头页面挂在它下面；请先在编辑器里导入 flow 并选好 UI。')
    modules = {m['module'] for m in node_red(cfg, '/nodes')}
    for m in ('@flowfuse/node-red-dashboard', 'node-red-contrib-mongodb4'):
        if m not in modules:
            fail(f'Node-RED 缺少插件 {m}，在编辑器的 Manage palette 里安装后重试。')
    want = wanted_flow(cfg)
    have = {n['id']: n for n in flows if OUR_NODE.match(n['id'])}
    if {n['id']: n for n in want} == have:
        say('  ✓ Node-RED 摄像头标签已是最新')
        return False
    BACKUPS.mkdir(mode=0o700, parents=True, exist_ok=True)
    backup = BACKUPS / f"node-red-flows-{time.strftime('%Y%m%d%H%M%S')}.json"
    backup.write_text(json.dumps(state, indent=1))
    os.chmod(backup, 0o600)
    merged = [n for n in flows if not OUR_NODE.match(n['id'])] + want
    try:
        node_red(cfg, '/flows', {'flows': merged, 'rev': rev}, {'Node-RED-Deployment-Type': 'nodes'})
    except urllib.error.HTTPError as e:
        fail(f'Node-RED 拒绝更新（HTTP {e.code}{"：有人刚改过 flow，重新运行即可" if e.code == 409 else ""}）。')
    after = node_red(cfg, '/flows')['flows']
    if len(after) != len(merged):
        fail('Node-RED 更新后节点数不符，请在编辑器里检查。')
    say(f"  ✓ Node-RED 摄像头标签已{'更新' if have else '安装'}（其他标签未动；部署前备份：{backup}）")
    return True


def flow_context(cfg):
    try:
        mem = node_red(cfg, f'/context/flow/{TAB}', timeout=8).get('memory', {})
    except (OSError, ValueError, AttributeError):
        return {}
    out = {}
    for k, v in mem.items():
        try:
            out[k] = json.loads(v.get('msg', 'null'))
        except ValueError:
            out[k] = v.get('msg')
    return out


def database_counts(cfg):
    context = flow_context(cfg)
    synced = sum(bool(v) for v in (context.get('camera_camera01_synced') or {}).values())
    return synced, context.get('camera_camera01_live_written') or 0


def check_database(cfg, seconds=45):
    """MongoDB is only reachable on the ROCK itself; read what the flow confirmed it wrote."""
    events = len(json.loads(api(cfg, '/api/events', timeout=10)))
    end = time.time() + seconds
    while True:
        synced, live = database_counts(cfg)
        if (synced >= events and live > 0) or time.time() > end:
            break
        time.sleep(3)
    say(f"  {'✓' if synced >= events else '!'} 事件记录：{synced}/{events} 条已写入 sd5531.camera_events")
    say(f"  {'✓' if live else '!'} 实时数据：本次启动后已写入 {live} 条到 sd5531.camera_live（每秒 1 条）")
    return synced >= events and live > 0


# ---------------------------------------------------------------- commands

def cmd_start(args):
    say('== SD5531 守宫录像：部署到 ROCK ==\n')
    if sys.version_info < (3, 9) or not shutil.which('ssh'):
        fail('本机需要 Python 3.9+ 和 ssh。')
    cfg = load_config()
    say('1. 网络（只检查，不修改）')
    if not check_network(cfg):
        fail('有设备连不上：确认本机连着团队路由器、ROCK 和摄像头已通电。')
    say('\n2. ROCK')
    ensure_ssh(cfg)
    sudo = Sudo(cfg)
    rock_prereqs(cfg)
    check_disk(cfg, sudo)
    board_clock(cfg, sudo)
    say('\n3. 录制程序')
    restart = deploy(cfg)
    restart |= ensure_rock_config(cfg)
    ensure_camera_files(cfg)
    copy_old_clips(cfg)
    camera_clock(cfg)
    s = restart_recorder(cfg, restart)
    r = s['recorder']
    say(f"  ✓ 运行中：缓存 {r['ring_seconds']} 秒，触发方式 {'守宫移动' if r.get('trigger') == 'gecko' else '画面变化'}，"
        f"检测区域 {'已设置' if r.get('roi') else '未设置（整幅画面）'}")
    try:
        frame = api(cfg, '/snapshot.jpg', timeout=10)[:2] == b'\xff\xd8'
    except OSError:
        frame = False
    say(f"  {'✓' if frame else '✗'} 实时画面")
    say('\n4. Node-RED 与 MongoDB')
    ensure_flow(cfg)
    ok = check_database(cfg)
    dashboard = cfg['node_red'] + '/dashboard/camera'
    say(f"\n{'✓ 部署完成' if ok and frame else '! 部署完成，但上面有 ! 或 ✗ 项'}")
    say(f'  录制网页（画检测区域、时间轴、回放）：{cfg["base"]}/')
    say(f'  Node-RED 页面：{dashboard}')
    say(f'  录像存放：ROCK 的 {RECORDINGS}')
    if not args.no_browser:
        webbrowser.open(cfg['base'] + '/')
        webbrowser.open(dashboard)


def cmd_status(args):
    cfg = load_config()
    s = status_json(cfg)
    try:
        summary = json.loads(api(cfg, '/api/summary'))
    except (OSError, ValueError):
        summary = None
    if not s or not summary:
        fail('录制网页没有响应（运行 start）。')
    process, disk = summary['recorder'], summary['disk']
    r = s.get('recorder')
    if not process['running']:
        say('录制程序已停止。实时画面仍可访问。')
    elif not process['fresh'] or not r:
        say(f"✗ 录制程序 PID {process['pid']} 没有更新状态")
    else:
        tr = r.get('tracker') or {}
        labels = {'learning': '正在生成背景', 'searching': '未锁定（等它第一次移动）', 'moving': '移动中',
                  'still': '静止', 'lost': '丢失'}
        say(f"✓ 录制程序运行中；缓存 {r['ring_seconds']} 秒；"
            f"切片 {'正常' if r['segmenter_alive'] else '停止'}；检测 {'正常' if r['detector_alive'] else '停止'}")
        say(f"  守宫：{labels.get(tr.get('state'), tr.get('state', '—'))}"
            + (f"，位置 ({tr['x']:.2f}, {tr['y']:.2f})" if tr.get('x') is not None else '')
            + f"；正在录制：{'是' if r.get('open_event') else '否'}")
    say(f"  硬盘：剩余 {disk['free_bytes'] / 2**30:.0f} GB，{disk['clips']} 段录像")
    synced, live = database_counts(cfg)
    say(f'  MongoDB：camera_events 已同步 {synced} 条；camera_live 本次 Node-RED 启动后 {live} 条')


def cmd_stop(args):
    cfg = load_config()
    ensure_ssh(cfg)
    rock(cfg, f'sh {REMOTE}/recorder/stop.sh', timeout=60)
    say('已停止录制。网页和实时画面继续运行，录像和数据库记录都保留。')


def main(argv=None):
    p = argparse.ArgumentParser(description='SD5531 gecko recorder on the shared ROCK')
    p.add_argument('command', nargs='?', default='start', choices=['start', 'status', 'stop'])
    p.add_argument('--no-browser', action='store_true', help='start: do not open the pages')
    args = p.parse_args(argv)
    {'start': cmd_start, 'status': cmd_status, 'stop': cmd_stop}[args.command](args)


if __name__ == '__main__':
    main()
