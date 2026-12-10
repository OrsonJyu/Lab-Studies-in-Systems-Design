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
  - enables and (re)starts the recorder and its web page as systemd user services,
    then installs or updates the Node-RED tab
    "SD5531 · Camera recorder" (live view page, events into sd5531.camera_events, one live
    status document per second into sd5531.camera_live) and checks that MongoDB took them.

Site values (addresses, login user) live in the git-ignored .local/rock-deploy.json; camera
credentials only on the ROCK in ~/sd5531/private (0600). Passwords are typed at prompts and
never stored or printed.

Use start/stop --recorder-only with an existing SSH control connection to leave
the site configuration, clocks, existing clips, Node-RED and MongoDB untouched.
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
UNITS = ['sd5531-recorder@.service', 'sd5531-webview@.service']
CODE = ['recorder.py', 'tracker.py', 'webview.py', 'webview.html', 'cam_time.py',
        'start.sh', 'stop.sh', 'service_ready.py', 'test_recorder.py', 'test_tracker.py',
        'test_webview.py', 'test_service_ready.py', *UNITS]
SELF_TEST = ['test_recorder.AnalyzerTests', 'test_recorder.RulesTests', 'test_recorder.TrackerTests',
             'test_tracker.TrackerTests', 'test_tracker.ColourTests',
             'test_webview.RecorderControlTests', 'test_service_ready']
REMOTE = '~/sd5531'
DISK = '/mnt/sd5531-data'
RECORDINGS = DISK + '/camera/recordings'
OLD_EVENTS = REMOTE + '/events'
SOCKET = '/tmp/sd5531-lab-ssh.sock'
TAB = 'c5531ca000000001'                     # Node-RED tab id in camera-recorder.json
OUR_NODE = re.compile(r'^c5531ca[0-9a-f]{9}$')
DIRECT = urllib.request.build_opener(urllib.request.ProxyHandler({}))   # LAN: never via a proxy
# Recorder settings this deployment needs; everything else in config.json is kept.
TEMPLATE = {'pre_roll_s': 4.0, 'still_s': 5.0,
            'motion': {'enabled': True, 'trigger': 'gecko', 'size_filter': False, 'pixel_threshold': 15}}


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


def camera_list(cfg):
    entries = cfg.get('cameras', [{'id': 'camera01', 'ip': cfg.get('camera_ip'),
                                   'port': 8080, 'config': 'config.json'}])
    if not isinstance(entries, list) or not entries:
        raise ValueError('cameras 必须是非空列表。')
    cameras = []
    for entry in entries:
        if not isinstance(entry, dict):
            raise ValueError('cameras 的每项必须是 JSON 对象。')
        cam_id, ip, port, name = (entry.get(k) for k in ('id', 'ip', 'port', 'config'))
        if cam_id not in ('camera01', 'camera02', 'camera03'):
            raise ValueError('摄像头 id 必须是 camera01、camera02 或 camera03。')
        if not isinstance(ip, str) or not is_ip(ip) or type(port) is not int or not 1 <= port <= 65535:
            raise ValueError(f'{cam_id} 的 ip 或网页 port 不合法。')
        if (not isinstance(name, str) or not re.fullmatch(r'[a-zA-Z0-9_-]+\.json', name)
                or (cam_id == 'camera01') != (name == 'config.json')):
            raise ValueError('config 必须是 recorder 目录内的 JSON 文件名，config.json 专用于 camera01。')
        cameras.append({'id': cam_id, 'ip': str(ipaddress.ip_address(ip)), 'port': port, 'config': name,
                        'base': f"http://{cfg['rock_ip']}:{port}"})
    for field in ('id', 'ip', 'port', 'config'):
        if len({camera[field] for camera in cameras}) != len(cameras):
            raise ValueError(f'摄像头的 {field} 必须各不相同。')
    return sorted(cameras, key=lambda camera: camera['id'])


def selected_cameras(cfg, camera_id):
    cameras = [cam for cam in cfg['cameras'] if camera_id is None or cam['id'] == camera_id]
    if not cameras:
        fail(f'现场配置里没有 {camera_id}。')
    return cameras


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
    if not is_ip(c.get('rock_ip', '')):
        fail(f'{CONFIG.relative_to(ROOT)} 里的 rock_ip 不是地址。')
    c.setdefault('ssh_user', 'radxa')
    c.setdefault('ssh_host_key_alias', c['rock_ip'])
    c.setdefault('rtsp_port', 554)
    c.setdefault('onvif_port', 8899)
    try:
        c['cameras'] = camera_list(c)
    except ValueError as e:
        fail(f'{CONFIG.relative_to(ROOT)}：{e}')
    c['node_red'] = f"http://{c['rock_ip']}:1880"
    return c


# ---------------------------------------------------------------- SSH

def ssh_base(cfg, strict='yes'):
    cmd = ['ssh', '-S', SOCKET, '-o', 'HostKeyAlias=' + cfg['ssh_host_key_alias'],
           '-o', 'StrictHostKeyChecking=' + strict, '-o', 'ConnectTimeout=8']
    if cfg.get('recorder_only'):
        cmd += ['-o', 'BatchMode=yes', '-o', 'ProxyCommand=/usr/bin/false']
    return cmd + [f"{cfg['ssh_user']}@{cfg['rock_ip']}"]


def ssh_alive(cfg):
    return subprocess.run(ssh_base(cfg)[:3] + ['-O', 'check', ssh_base(cfg)[-1]],
                          capture_output=True).returncode == 0


def ensure_ssh(cfg):
    """One password prompt opens a shared connection kept for 4 hours."""
    if ssh_alive(cfg):
        return
    if cfg.get('recorder_only'):
        fail('仅录制程序模式须使用已打开的 SSH 控制连接，不会重新登录。')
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


def check_network(cfg, cameras):
    ok = True
    ports = [('ROCK SSH', cfg['rock_ip'], 22), ('Node-RED', cfg['rock_ip'], 1880)]
    for cam in cameras:
        ports.extend((f"{cam['id']} {label}", cam['ip'], cfg[key])
                     for label, key in (('RTSP', 'rtsp_port'), ('ONVIF', 'onvif_port')))
    for what, ip, port in ports:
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


def tailscale_ip(cfg):
    """The ROCK's Tailscale IPv4 address, or '' when Tailscale is not installed or not up."""
    out = rock_text(cfg, 'tailscale ip -4 2>/dev/null', check=False).split()
    ip = out[0] if out and is_ip(out[0]) else ''
    say(f'  ✓ 录制网页也在 Tailscale 地址 {ip} 上开放（远程打开控制台也能看画面）' if ip
        else '  · ROCK 没有 Tailscale 地址，录制网页只在实验室地址上开放')
    return ip


def check_disk(cfg, sudo, cameras):
    """Recordings go to the 2 TB disk only. If it is not mounted the directory would be
    created on the microSD instead, so stop here."""
    if rock(cfg, f'findmnt -n --mountpoint {DISK} >/dev/null', check=False).returncode:
        fail(f'机械硬盘没有挂载在 {DISK}。接好硬盘后在 ROCK 上运行 sudo mount -a，再重试。')
    free_gb = int(rock_text(cfg, f'df -Pk {DISK} | tail -1').split()[3]) / 2**20
    user = shlex.quote(cfg['ssh_user'])
    for cam in cameras:
        path = recording_dir(cam)
        if rock(cfg, f'test -d {path} && test -w {path}', check=False).returncode:
            sudo.run(f'findmnt -n --mountpoint {DISK} >/dev/null && '
                     f'install -d -o {user} -g {user} -m 0755 {path}',
                     f'让 {cfg["ssh_user"]} 能写 {path}')
        rock(cfg, f'test -w {path}')
        say(f"  ✓ {cam['id']} 录像目录 {path} 可写，硬盘剩余 {free_gb:.0f} GB")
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


def camera_clock(cfg, cam):
    """The camera forgets a manually set time on power loss; set it from the ROCK."""
    def offset(mode):
        source, _ = source_paths(cam)
        out = rock_text(cfg, f"python3 {REMOTE}/recorder/cam_time.py {cfg['onvif_port']} {mode} {source}",
                        check=False).strip()
        try:
            return json.loads(out.splitlines()[-1])['camera_minus_board_s']
        except (ValueError, IndexError, KeyError):
            return None
    before = offset('check')
    if before is None:
        say('  ! 读不到摄像头时间（不影响录制，只影响画面上的时间）')
    elif abs(before) > 1:
        after = offset('set')
        say(f'  ✓ 摄像头画面时间已按 ROCK 校准（原差 {before:+.0f} 秒）' if after is not None and abs(after) <= 1
            else f'  ! 摄像头时间校准未成功（读回 {after}）')
    else:
        say(f'  ✓ 摄像头画面时间正常（差 {before:+.1f} 秒）')


# ---------------------------------------------------------------- recorder on the ROCK

def code_digest():
    return {f: hashlib.sha256((SRC / f).read_bytes()).hexdigest() for f in CODE}


def remote_digest(cfg):
    out = rock_text(cfg, f'cd {REMOTE}/recorder 2>/dev/null && sha256sum ' + ' '.join(CODE), check=False)
    return {line.split()[1]: line.split()[0] for line in out.splitlines() if len(line.split()) == 2}


def deploy(cfg, digest):
    """Test a staged copy before publishing code; leave configuration in place."""
    if remote_digest(cfg) == digest:
        say('  ✓ ROCK 上的程序与本仓库一致')
        return
    buf = io.BytesIO()
    with tarfile.open(fileobj=buf, mode='w:gz') as tar:
        for f in CODE:
            tar.add(SRC / f, arcname=f)
    destination = f'{REMOTE}/recorder'
    suite = ' '.join(SELF_TEST)
    files = ' '.join(CODE)
    code = (
        f'mkdir -p {destination} && stage=$(mktemp -d {destination}/.deploy.XXXXXX) || exit 1; '
        'trap \'rm -rf -- "$stage"\' EXIT; tar xzf - -C "$stage" && '
        f'(cd "$stage" && python3 -m unittest -q {suite}) && '
        f'(cd "$stage" && mv -f {files} ..)'
    )
    rock(cfg, code, data=buf.getvalue(), timeout=300)
    if remote_digest(cfg) != digest:
        fail('部署后 ROCK 上的文件校验不一致。')
    say('  ✓ ROCK 上的暂存副本自检通过；部署后 SHA-256 核对一致')


USER_UNITS = '"${XDG_CONFIG_HOME:-$HOME/.config}/systemd/user"'


def check_user_manager(cfg):
    command = (
        'if [ "$(loginctl show-user "$(id -un)" -p Linger --value)" != yes ]; then '
        'loginctl --no-ask-password enable-linger || exit; fi; '
        'systemctl --user show-environment >/dev/null'
    )
    result = rock(cfg, command, check=False)
    if result.returncode:
        fail('不能启用 systemd 用户服务。请让管理员运行 sudo loginctl enable-linger <登录用户名>，'
             '再核对 systemctl --user 是否可用。\n' + result.stderr.decode(errors='replace').strip())


def install_user_units(cfg):
    units = ' '.join(UNITS)
    rock(cfg, f'cd {REMOTE}/recorder && systemd-analyze --user verify {units} && mkdir -p {USER_UNITS} && '
              f'install -m 0644 {units} {USER_UNITS} && systemctl --user daemon-reload')


def recording_dir(cam):
    return RECORDINGS if cam['id'] == 'camera01' else f"{DISK}/camera/{cam['id']}/recordings"


def source_paths(cam):
    prefix = 'camera' if cam['id'] == 'camera01' else cam['id']
    return (f'{REMOTE}/private/{prefix}_source.json', f'{REMOTE}/private/{prefix}_substream.json')


def merged_config(current, cfg, cam):
    new = copy.deepcopy(current)
    new.setdefault('pre_roll_s', TEMPLATE['pre_roll_s'])
    new.setdefault('still_s', TEMPLATE['still_s'])
    new['motion'] = {**TEMPLATE['motion'], **new.get('motion', {})}
    # lab address, plus Tailscale when the ROCK has it; never 0.0.0.0 (the control API has no login)
    binds = [cfg['rock_ip']] + ([cfg['tailscale_ip']] if cfg.get('tailscale_ip') else [])
    new.setdefault('web', {}).update(bind=binds if len(binds) > 1 else binds[0], port=cam['port'])
    new['output_dir'] = recording_dir(cam)
    new.setdefault('camera_id', cam['id'])
    if cam['id'] != 'camera01':
        source, substream = source_paths(cam)
        new.update(camera_id=cam['id'], source_config=source, ring_dir=f"/dev/shm/sd5531-ring-{cam['id']}")
        new['motion'].update(source_config=substream, roi_file=f"{REMOTE}/roi-{cam['id']}.json")
    return new


def ensure_rock_config(cfg, cam):
    """Point the recorder at the disk and the ROCK's current address. Backs up before a change."""
    path = f"{REMOTE}/recorder/{cam['config']}"
    raw = rock_text(cfg, f'cat {path} 2>/dev/null', check=False)
    current = json.loads(raw) if raw.strip() else {}
    new = merged_config(current, cfg, cam)
    if new == current:
        say(f"  ✓ 录制配置：存到硬盘，触发方式 {new['motion']['trigger']}，网页 {cam['base']}")
        return new
    stamp = time.strftime('%Y%m%d%H%M%S')
    if current:
        rock(cfg, f'cp -p {path} {path}.bak-{stamp}')
    rock(cfg, f'umask 077 && tmp=$(mktemp {path}.XXXXXX) && '
              f'cat > "$tmp" && mv -f "$tmp" {path}', data=(json.dumps(new, indent=2) + '\n').encode())
    changed = sorted(k for k in set(new) | set(current) if new.get(k) != current.get(k))
    say(f"  ✓ 录制配置已更新（{', '.join(changed)}）" + (f"，原文件备份为 {cam['config']}.bak-{stamp}" if current else ''))
    return new


COPY_SOURCE = """\
import ipaddress, json, os, sys, tempfile
from pathlib import Path
from urllib.parse import urlsplit

source, target = map(Path, sys.argv[1:3])
host = ipaddress.ip_address(sys.argv[3])
if not target.exists():
    data = json.loads(source.read_text())
    uri = urlsplit(data['uri'])
    userinfo, separator, _ = uri.netloc.rpartition('@')
    address = f'[{host}]' if host.version == 6 else str(host)
    port = f':{uri.port}' if uri.port is not None else ''
    data['uri'] = uri._replace(netloc=userinfo + separator + address + port).geturl()
    with tempfile.NamedTemporaryFile(mode='w', dir=target.parent) as tmp:
        json.dump(data, tmp)
        tmp.flush()
        try:
            os.link(tmp.name, target)
        except FileExistsError:
            pass
"""


def ensure_camera_files(cfg, cam):
    """Stream URIs (with camera credentials) only ever exist on the ROCK, mode 0600."""
    paths = source_paths(cam)
    missing = [path for path in paths if rock(cfg, f'test -f {path}', check=False).returncode]
    if not missing:
        say('  ✓ ROCK 上已有摄像头码流配置')
        return
    if cam['id'] != 'camera01':
        for source, path in zip(source_paths({'id': 'camera01'}), paths):
            if path in missing:
                command = f"python3 -c {shlex.quote(COPY_SOURCE)} {source} {path} {shlex.quote(cam['ip'])}"
                if rock(cfg, command, check=False).returncode:
                    fail(f"无法为 {cam['id']} 创建码流配置。请检查 ROCK 上 camera01 的私有码流文件。")
        say('  ✓ 摄像头码流配置已写到 ROCK')
        return
    say('\nROCK 上还没有摄像头码流配置。请输入摄像头的 RTSP 登录信息（只写到 ROCK 上，权限 0600）。')
    user = input('摄像头用户名 [admin]：').strip() or 'admin'
    password = getpass.getpass('摄像头密码（输入时不显示；没有就直接回车）：')
    for stream, (path, profile) in enumerate(zip(paths, ('main', 'sub'))):
        if path not in missing:
            continue
        # This camera (GK7205V200 firmware) takes the credentials in the RTSP path.
        ip = cam['ip']
        host = f'[{ip}]' if ':' in ip else ip
        uri = (f"rtsp://{host}:{cfg['rtsp_port']}/user={user}_password={password}"
               f"_channel=0_stream={stream}&onvif=0.sdp?real_stream")
        if rock(cfg, f'umask 077 && mkdir -p {REMOTE}/private && set -C && cat > {path}',
                data=json.dumps({'profile': profile, 'uri': uri}).encode(), check=False).returncode:
            fail('无法在 ROCK 上写入 camera01 的码流配置。')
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


def api(cam, path, timeout=4):
    with DIRECT.open(cam['base'] + path, timeout=timeout) as r:
        return r.read()


def status_json(cam):
    try:
        return json.loads(api(cam, '/api/status'))
    except (OSError, ValueError):
        return None


def wait_running(cam, seconds=25):
    end = time.time() + seconds
    while time.time() < end:
        s = status_json(cam)
        r = s and s.get('recorder')
        if r and 0 <= s['board_time'] - r['t'] < 5 and r['segmenter_alive'] and r['detector_alive']:
            try:
                if json.loads(api(cam, '/api/summary'))['recorder']['fresh']:
                    return s
            except (OSError, ValueError, KeyError, TypeError):
                pass
        time.sleep(1)
    return None


def restart_recorder(cfg, cam, digest, config):
    name = cam['config']
    # A targeted deploy updates shared files, but only the selected instances reload.
    revision = hashlib.sha256(json.dumps([digest, config], sort_keys=True).encode()).hexdigest()
    marker = f'{REMOTE}/recorder/{name}.applied'
    restart = rock_text(cfg, f'cat {marker} 2>/dev/null', check=False).strip() != revision
    recorder_unit, web_unit = (f'sd5531-{service}@{name}.service' for service in ('recorder', 'webview'))
    enabled_web = f'{USER_UNITS}/default.target.wants/{web_unit}'
    transition = 'restart' if restart else 'start'
    rock(cfg, f'cd {REMOTE}/recorder && '
              f'if [ ! -L {enabled_web} ]; then '
              f'python3 webview.py --config {name} --stop-webview && sh stop.sh {name} || exit; fi; '
              f'systemctl --user enable {recorder_unit} {web_unit} && '
              f'systemctl --user {transition} {recorder_unit} {web_unit}', timeout=120)
    s = wait_running(cam)
    if not s:
        fail(f'录制程序没有正常运行。查看 ROCK 上的 journalctl --user -u {recorder_unit} -u {web_unit}。')
    if restart:
        rock(cfg, f'cat > {marker}', data=(revision + '\n').encode())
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
    bases = {cam['id']: cam['base'] for cam in cfg['cameras']}
    for n in nodes:
        if n['id'] == TAB:
            setting = next(e for e in n['env'] if e['name'] == 'CAMERAS')
            cameras = json.loads(setting['value'])
            for cam in cameras:
                cam['base'] = bases.get(cam['id'], '')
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


def database_counts(cfg, cam):
    context = flow_context(cfg)
    prefix = f"camera_{cam['id']}"
    synced = sum(bool(v) for v in (context.get(prefix + '_synced') or {}).values())
    return synced, context.get(prefix + '_live_written') or 0


def check_database(cfg, cam, seconds=45):
    """MongoDB is only reachable on the ROCK itself; read what the flow confirmed it wrote."""
    events = len(json.loads(api(cam, '/api/events', timeout=10)))
    end = time.time() + seconds
    while True:
        synced, live = database_counts(cfg, cam)
        if (synced >= events and live > 0) or time.time() > end:
            break
        time.sleep(3)
    say(f"  {'✓' if synced >= events else '!'} {cam['id']} 事件记录：{synced}/{events} 条已写入 sd5531.camera_events")
    say(f"  {'✓' if live else '!'} {cam['id']} 实时数据：本次启动后已写入 {live} 条到 sd5531.camera_live（每秒 1 条）")
    return synced >= events and live > 0


# ---------------------------------------------------------------- commands

def start_camera(cfg, cam, digest):
    say(f"  {cam['id']}")
    ensure_camera_files(cfg, cam)
    config = ensure_rock_config(cfg, cam)
    if cam['id'] == 'camera01':
        copy_old_clips(cfg)
    camera_clock(cfg, cam)
    r = restart_recorder(cfg, cam, digest, config)['recorder']
    say(f"  ✓ 运行中：缓存 {r['ring_seconds']} 秒，触发方式 {'守宫移动' if r.get('trigger') == 'gecko' else '画面变化'}，"
        f"检测区域 {'已设置' if r.get('roi') else '未设置（整幅画面）'}")
    try:
        frame = api(cam, '/snapshot.jpg', timeout=10)[:2] == b'\xff\xd8'
    except OSError:
        frame = False
    say(f"  {'✓' if frame else '✗'} 实时画面")
    return frame


def cmd_start(args):
    say('== SD5531 守宫录像：部署到 ROCK ==\n')
    if sys.version_info < (3, 9) or not shutil.which('ssh'):
        fail('本机需要 Python 3.9+ 和 ssh。')
    cfg = load_config()
    cfg['recorder_only'] = args.recorder_only
    cameras = selected_cameras(cfg, args.camera)
    if args.recorder_only:
        ensure_ssh(cfg)
        rock_prereqs(cfg)
        check_user_manager(cfg)
        configs = [json.loads(rock_text(cfg, f"cat {REMOTE}/recorder/{cam['config']}")) for cam in cameras]
        digest = code_digest()
        deploy(cfg, digest)
        install_user_units(cfg)
        for cam, config in zip(cameras, configs):
            restart_recorder(cfg, cam, digest, config)
            say(f"  ✓ {cam['id']} 录制和网页已运行，开机自启已启用")
        return
    say('1. 网络（只检查，不修改）')
    if not check_network(cfg, cameras):
        fail('有设备连不上：确认本机连着团队路由器、ROCK 和摄像头已通电。')
    say('\n2. ROCK')
    ensure_ssh(cfg)
    sudo = Sudo(cfg)
    rock_prereqs(cfg)
    check_user_manager(cfg)
    cfg['tailscale_ip'] = tailscale_ip(cfg)
    check_disk(cfg, sudo, cameras)
    board_clock(cfg, sudo)
    say('\n3. 录制程序')
    digest = code_digest()
    deploy(cfg, digest)
    install_user_units(cfg)
    frames = [start_camera(cfg, cam, digest) for cam in cameras]
    say('\n4. Node-RED 与 MongoDB')
    ensure_flow(cfg)
    checks = [check_database(cfg, cam) for cam in cameras]
    dashboard = cfg['node_red'] + '/dashboard/camera'
    say(f"\n{'✓ 部署完成' if all(checks) and all(frames) else '! 部署完成，但上面有 ! 或 ✗ 项'}")
    for cam in cameras:
        say(f"  {cam['id']} 录制网页：{cam['base']}/；录像存放：ROCK 的 {recording_dir(cam)}")
    say(f'  Node-RED 页面：{dashboard}')
    if not args.no_browser:
        webbrowser.open(dashboard)


def camera_status(cfg, cam):
    say(cam['id'])
    s = status_json(cam)
    try:
        summary = json.loads(api(cam, '/api/summary'))
    except (OSError, ValueError):
        summary = None
    if not s or not summary:
        say('  ✗ 录制网页没有响应（运行 start）。')
        return False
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
    synced, live = database_counts(cfg, cam)
    say(f'  MongoDB：camera_events 已同步 {synced} 条；camera_live 本次 Node-RED 启动后 {live} 条')
    return True


def cmd_status(args):
    cfg = load_config()
    results = [camera_status(cfg, cam) for cam in selected_cameras(cfg, args.camera)]
    if not all(results):
        sys.exit(1)


def cmd_stop(args):
    cfg = load_config()
    cfg['recorder_only'] = args.recorder_only
    cameras = selected_cameras(cfg, args.camera)
    ensure_ssh(cfg)
    failed = []
    for cam in cameras:
        result = rock(cfg, f"sh {REMOTE}/recorder/stop.sh {cam['config']}", check=False, timeout=60)
        if result.returncode:
            say(f"✗ {cam['id']} 停止失败：{result.stderr.decode(errors='replace').strip()}")
            failed.append(cam['id'])
        else:
            say(f"✓ {cam['id']} 已停止录制。网页和实时画面继续运行，录像和数据库记录都保留。")
    if failed:
        sys.exit(1)


def main(argv=None):
    p = argparse.ArgumentParser(description='SD5531 gecko recorder on the shared ROCK')
    p.add_argument('command', nargs='?', default='start', choices=['start', 'status', 'stop'])
    p.add_argument('--camera', metavar='ID', help='limit to one configured camera')
    p.add_argument('--no-browser', action='store_true', help='start: do not open the dashboard page')
    p.add_argument('--recorder-only', action='store_true',
                   help='start/stop: use existing SSH; do not update site config, clocks, clips or Node-RED')
    args = p.parse_args(argv)
    if args.recorder_only and args.command == 'status':
        p.error('--recorder-only applies to start and stop')
    {'start': cmd_start, 'status': cmd_status, 'stop': cmd_stop}[args.command](args)


if __name__ == '__main__':
    main()
