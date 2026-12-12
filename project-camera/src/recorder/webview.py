#!/usr/bin/env python3
"""Local web page for the SD5531 recorder (Python 3.9+, stdlib only).

  /               live view, recorder status and a timeline with one marker per
                  recorded event; click a marker to play that clip
  /live.mjpg      live substream as MJPEG; one FFmpeg process shared by all
                  viewers, started on demand and stopped when nobody watches
  /api/status     recorder state.json plus board time
  /api/summary    recorder process and recording disk usage
  /api/recorder   POST {"action": "start"|"stop"} controls recording
  /api/events     saved event records (newest first)
  /api/scenes     recent scene changes (lights, exposure) that were not counted as motion
  /api/roi        POST {"points": [[x, y], ...]} (frame fractions) sets the detection
                  area; {"points": null} clears it (whole frame). The recorder picks
                  the change up within about a second.
  /snapshot.jpg   one current frame, for drawing the detection area
  /clips/NAME     saved MP4 with HTTP Range support for seeking

Reads the same config as recorder.py. The recording controls and detection
area are unauthenticated: bind it only to the isolated lab network, the team's
Tailscale address or localhost (web.bind takes one address or a list), never 0.0.0.0.

  webview.py --config CONFIG
"""
import argparse, json, re, socketserver, subprocess, sys, threading, time
import fcntl, math, os, shutil, signal
from contextlib import contextmanager
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import recorder

WEB_DEFAULTS = {
    'bind': '127.0.0.1',
    'port': 8080,
    'live_fps': 10,
    'live_width': 800,
    'live_quality': 5,      # MJPEG q:v, 2 (best) .. 31
    'idle_stop_s': 10,
    'input_args': None,     # a list overrides the substream source (tests)
}
EVENT_NAME = re.compile(r'^\d{8}-\d{6}-[0-9a-f]{6}\.mp4$')
PAGE = Path(__file__).resolve().parent / 'webview.html'
RECORDER = PAGE.with_name('recorder.py')
STOP_TIMEOUT = 30
BIND_RETRY_S = 10


def find_process(config_path, script=RECORDER, subcommand=('run',), proc_dir=Path('/proc')):
    """Match a Linux Python process by script, subcommand and resolved config path."""
    if not proc_dir.is_dir():
        return None
    for path in proc_dir.iterdir():
        if not path.name.isdecimal():
            continue
        try:
            argv = os.fsdecode((path / 'cmdline').read_bytes()).rstrip('\0').split('\0')
            if len(argv) < 2 or Path(argv[1]).name != script.name:
                continue
            args = argv[2:]
            expected = list(subcommand)
            cwd = (path / 'cwd').readlink()
            if (cwd / argv[1]).resolve() != script:
                continue
            if config_path is None:
                if args != expected:
                    continue
            elif (args[:-2] != expected or args[-2:-1] != ['--config']
                  or (cwd / args[-1]).resolve() != config_path):
                continue
            if not re.fullmatch(r'python(?:3(?:\.\d+)?)?', (path / 'exe').readlink().name):
                continue
            stat = (path / 'stat').read_text().rsplit(')', 1)[1].split()
            if stat[0] not in ('Z', 'X'):
                return int(path.name), int(stat[19])
        except (OSError, IndexError, ValueError, RuntimeError):
            continue
    return None


def stop_process(find, proc, sig):
    if find() != proc:
        return
    try:
        os.kill(proc[0], sig)
    except ProcessLookupError:
        return
    deadline = time.monotonic() + STOP_TIMEOUT
    while find() == proc:
        remaining = deadline - time.monotonic()
        if remaining <= 0:
            raise TimeoutError(f'process {proc[0]} still running after {STOP_TIMEOUT} s')
        time.sleep(min(0.1, remaining))


@contextmanager
def control_lock(config_path, service):
    lock_path = (config_path or RECORDER).with_suffix(f'.{service}.lock')
    with lock_path.open('a') as lock:
        try:
            fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
        except BlockingIOError:
            raise RuntimeError(f'{service} transition in progress')
        if not Path('/proc').is_dir():
            raise RuntimeError(f'{service} control requires Linux /proc')
        yield


def launch_service(command, service, config_path):
    suffix = '' if config_path is None or config_path.name == 'config.json' else f'-{config_path.stem}'
    log_path = f'/tmp/{service}{suffix}.out'
    with open(log_path, 'a') as log:
        child = subprocess.Popen(command, start_new_session=True,
                                 stdin=subprocess.DEVNULL, stdout=log, stderr=subprocess.STDOUT)
    try:
        child.wait(timeout=0.25 if service == 'recorder' else 1)
    except subprocess.TimeoutExpired:
        threading.Thread(target=child.wait, daemon=True).start()
    else:
        raise RuntimeError(f'{service} failed to start (see {log_path})')


def managed_instance(config_path):
    if (config_path is None or config_path.parent != RECORDER.parent
            or not re.fullmatch(r'[a-zA-Z0-9_-]+\.json', config_path.name)):
        return False
    wants = Path(os.environ.get('XDG_CONFIG_HOME') or Path.home() / '.config') / 'systemd/user/default.target.wants'
    return (wants / f'sd5531-webview@{config_path.name}.service').is_symlink()


def user_service(config_path, service, *action):
    unit = f'sd5531-{service}@{config_path.name}.service'
    try:
        result = subprocess.run(['/usr/bin/systemctl', '--user', *action, unit],
                                capture_output=True, text=True, timeout=55)
    except subprocess.TimeoutExpired as error:
        raise RuntimeError(f'{unit}: systemd transition timed out') from error
    if result.returncode:
        raise RuntimeError(f'{unit}: {result.stderr.strip()}')


def control_recorder(config_path, action):
    # Serialize requests from the web service and the shell scripts.
    with control_lock(config_path, 'recorder'):
        proc = find_process(config_path)
        if managed_instance(config_path):
            user_service(config_path, 'recorder', 'enable' if action == 'start' else 'disable', '--now')
            running = action == 'start' and bool(find_process(config_path))
            return {'running': running, 'changed': bool(proc) != running,
                    'message': f'recorder {action} requested via systemd'}
        if action == 'start':
            if proc:
                return {'running': True, 'changed': False, 'message': 'recorder already running'}
            command = [sys.executable, str(RECORDER), 'run']
            if config_path is not None:
                command += ['--config', str(config_path)]
            launch_service(command, 'recorder', config_path)
            return {'running': True, 'changed': True, 'message': 'recorder started'}
        if proc:
            stop_process(lambda: find_process(config_path), proc, signal.SIGINT)
        return {'running': False, 'changed': proc is not None,
                'message': 'recorder stopped' if proc else 'recorder already stopped'}


def control_webview(config_path, start):
    script = Path(__file__).resolve()

    def find_webview():
        return find_process(config_path, script=script, subcommand=())

    with control_lock(config_path, 'webview'):
        proc = find_webview()
        if managed_instance(config_path):
            user_service(config_path, 'webview', 'start' if start else 'stop')
            return 'web page started' if start else None
        if not start:
            if proc:
                stop_process(find_webview, proc, signal.SIGTERM)
            return None
        if proc:
            return 'web page already running'
        command = [sys.executable, str(script)]
        if config_path is not None:
            command += ['--config', str(config_path)]
        launch_service(command, 'webview', config_path)
        return 'web page started'


def recorder_summary(config_path, state, now):
    proc = find_process(config_path)
    if not proc:
        return {'running': False, 'fresh': False, 'since': None, 'pid': None}
    pid, started = proc
    uptime = float(Path('/proc/uptime').read_text().split()[0])
    since = now - uptime + started / os.sysconf('SC_CLK_TCK')
    updated = state.get('t') if isinstance(state, dict) else None
    fresh = (isinstance(updated, (int, float)) and math.isfinite(updated)
             and since - 0.1 <= updated and 0 <= now - updated < 5)
    return {'running': True, 'fresh': fresh, 'since': since, 'pid': pid}


def load_config(path):
    cfg = recorder.load_config(path)
    user = json.loads(Path(path).read_text()).get('web', {}) if path else {}
    cfg['web'] = {**WEB_DEFAULTS, **user}
    return cfg


def parse_range(header, size):
    """Return (start, end) inclusive for a single 'bytes=' range, or None."""
    m = re.fullmatch(r'bytes=(\d*)-(\d*)', (header or '').strip())
    if not m or (m[1] == '' and m[2] == ''):
        return None
    if m[1] == '':
        start, end = max(0, size - int(m[2])), size - 1
    else:
        start = int(m[1])
        end = min(int(m[2]), size - 1) if m[2] else size - 1
    return (start, end) if start <= end < size else None


def load_events(output_dir, limit=500):
    records = []
    for js in sorted(Path(output_dir).glob('*.json'), reverse=True)[:limit]:
        try:
            rec = json.loads(js.read_text())
        except (OSError, ValueError):
            continue
        # The Mac's sync deletes the MP4 here once its own copy is verified; the record stays.
        rec['on_board'] = bool(rec.get('file')) and (Path(output_dir) / rec['file']).is_file()
        records.append(rec)
    return records


def load_scenes(output_dir, limit=500):
    path = Path(output_dir) / 'scene_changes.jsonl'
    try:
        lines = path.read_text().splitlines()[-limit:]
    except OSError:
        return []
    out = []
    for line in lines:
        try:
            out.append(json.loads(line))
        except ValueError:
            continue
    return out


def save_roi(path, points):
    """Validate and write the detection area atomically; returns the saved points."""
    roi = None if points is None else recorder.valid_roi(points)
    if points is not None and roi is None:
        raise ValueError('need 3-12 [x, y] points between 0 and 1 enclosing an area')
    path = Path(path)
    path.parent.mkdir(parents=True, exist_ok=True)
    tmp = path.with_suffix('.part')
    tmp.write_text(json.dumps({'points': roi, 'saved_at': round(time.time(), 3)}))
    tmp.replace(path)
    return roi


class LiveFeed:
    """One FFmpeg MJPEG process; viewers wait on a condition for each new frame."""

    def __init__(self, cfg):
        self.cfg = cfg
        self.cond = threading.Condition()
        self.frame, self.seq = None, 0
        self.viewers, self.last_viewer = 0, 0.0
        self.proc = None

    def args(self):
        w = self.cfg['web']
        if w['input_args'] is not None:
            src = list(w['input_args'])
        else:
            uri = json.loads(Path(self.cfg['motion']['source_config']).read_text())['uri']
            src = ['-rtsp_transport', 'tcp', '-timeout', '10000000', '-i', uri]
        return ['ffmpeg', '-hide_banner', '-nostdin', '-loglevel', 'error'] + src + \
               ['-an', '-vf', f"fps={w['live_fps']},scale={w['live_width']}:-2",
                '-q:v', str(w['live_quality']), '-f', 'mjpeg', '-flush_packets', '1', 'pipe:1']

    def join(self):
        with self.cond:
            self.viewers += 1
            if self.proc is None or self.proc.poll() is not None:
                self.proc = subprocess.Popen(self.args(), stdin=subprocess.DEVNULL,
                                             stdout=subprocess.PIPE, stderr=subprocess.DEVNULL)
                threading.Thread(target=self._read, args=(self.proc,), daemon=True).start()

    def leave(self):
        with self.cond:
            self.viewers -= 1
            self.last_viewer = time.time()

    def _read(self, proc):
        buf = b''
        while True:
            chunk = proc.stdout.read1(65536)   # read() would wait for a full 64 KiB
            if not chunk:
                break
            buf += chunk
            while True:
                start = buf.find(b'\xff\xd8')
                end = buf.find(b'\xff\xd9', start + 2) if start >= 0 else -1
                if end < 0:
                    break
                with self.cond:
                    self.frame, self.seq = buf[start:end + 2], self.seq + 1
                    self.cond.notify_all()
                buf = buf[end + 2:]
        with self.cond:
            self.cond.notify_all()

    def next_frame(self, after, timeout=5):
        with self.cond:
            self.cond.wait_for(lambda: self.seq != after, timeout)
            return self.frame, self.seq

    def reap_idle(self):
        """Stop FFmpeg when nobody has watched for idle_stop_s seconds."""
        while True:
            time.sleep(1)
            with self.cond:
                idle = self.viewers == 0 and time.time() - self.last_viewer > self.cfg['web']['idle_stop_s']
                if idle and self.proc and self.proc.poll() is None:
                    self.proc.terminate()
                    self.proc = None


def make_handler(cfg, feed, config_path=None):
    out_dir = Path(cfg['output_dir'])
    state_path = Path(cfg['ring_dir']) / 'state.json'

    class Handler(BaseHTTPRequestHandler):
        server_version = 'sd5531-webview/0.1'

        def log_message(self, *_):
            pass

        def send_json(self, obj, status=200):
            body = json.dumps(obj).encode()
            self.send_response(status)
            self.send_header('Content-Type', 'application/json')
            self.send_header('Cache-Control', 'no-store')
            self.send_header('Content-Length', str(len(body)))
            self.end_headers()
            self.wfile.write(body)

        def do_GET(self):
            path = self.path.split('?', 1)[0]
            if path == '/':
                body = PAGE.read_bytes()
                self.send_response(200)
                self.send_header('Content-Type', 'text/html; charset=utf-8')
                self.send_header('Content-Length', str(len(body)))
                self.end_headers()
                self.wfile.write(body)
            elif path in ('/api/status', '/api/summary'):
                try:
                    state = json.loads(state_path.read_text())
                except (OSError, ValueError):
                    state = None
                now = time.time()
                if path == '/api/status':
                    self.send_json({'board_time': now, 'recorder': state})
                    return
                summary = recorder_summary(config_path, state, now)
                try:
                    usage = shutil.disk_usage(out_dir)
                    free, total = usage.free, usage.total
                except OSError:
                    free = total = 0
                clips = sum(1 for p in out_dir.glob('*.mp4') if p.is_file())
                self.send_json({'recorder': summary, 'disk': {
                    'path': str(out_dir), 'free_bytes': free, 'total_bytes': total, 'clips': clips,
                }})
            elif path == '/api/events':
                self.send_json(load_events(out_dir))
            elif path == '/api/scenes':
                self.send_json(load_scenes(out_dir))
            elif path == '/live.mjpg':
                self.live()
            elif path == '/snapshot.jpg':
                self.snapshot()
            elif path.startswith('/clips/') and EVENT_NAME.match(path[7:]):
                self.clip(out_dir / path[7:])
            else:
                self.send_error(404)

        def do_POST(self):
            path = self.path.split('?', 1)[0]
            if path not in ('/api/roi', '/api/recorder'):
                self.send_error(404)
                return
            try:
                length = int(self.headers.get('Content-Length') or 0)
                if not 0 <= length <= 4096:
                    raise ValueError('request too large')
                body = json.loads(self.rfile.read(length) or b'{}')
                if path == '/api/roi':
                    self.send_json({'points': save_roi(cfg['motion']['roi_file'], body.get('points'))})
                else:
                    action = body.get('action')
                    if action not in ('start', 'stop'):
                        raise ValueError('action must be start or stop')
                    self.send_json(control_recorder(config_path, action))
            except (ValueError, AttributeError) as e:
                self.send_json({'error': str(e)}, 400)
            except (OSError, RuntimeError) as e:
                if path != '/api/recorder':
                    raise
                self.send_json({'error': str(e)}, 409)

        def snapshot(self):
            feed.join()
            try:
                frame, _ = feed.next_frame(feed.seq)   # wait for a fresh frame
            finally:
                feed.leave()
            if frame is None:
                self.send_error(503, 'no frame from the camera')
                return
            self.send_response(200)
            self.send_header('Content-Type', 'image/jpeg')
            self.send_header('Cache-Control', 'no-store')
            self.send_header('Content-Length', str(len(frame)))
            self.end_headers()
            self.wfile.write(frame)

        def live(self):
            self.send_response(200)
            self.send_header('Content-Type', 'multipart/x-mixed-replace; boundary=frame')
            self.send_header('Cache-Control', 'no-store')
            self.end_headers()
            feed.join()
            seq = 0
            try:
                while True:
                    frame, seq = feed.next_frame(seq)
                    if frame is None:
                        continue
                    self.wfile.write(b'--frame\r\nContent-Type: image/jpeg\r\nContent-Length: '
                                     + str(len(frame)).encode() + b'\r\n\r\n' + frame + b'\r\n')
            except OSError:   # viewer gone: closed, reset, or left the network (EHOSTUNREACH)
                pass
            finally:
                feed.leave()

        def clip(self, mp4):
            if not mp4.is_file():
                self.send_error(404)
                return
            size = mp4.stat().st_size
            rng = parse_range(self.headers.get('Range'), size)
            start, end = rng or (0, size - 1)
            self.send_response(206 if rng else 200)
            self.send_header('Content-Type', 'video/mp4')
            self.send_header('Accept-Ranges', 'bytes')
            self.send_header('Content-Length', str(end - start + 1))
            if rng:
                self.send_header('Content-Range', f'bytes {start}-{end}/{size}')
            self.end_headers()
            with open(mp4, 'rb') as f:
                f.seek(start)
                left = end - start + 1
                while left > 0:
                    chunk = f.read(min(left, 1 << 20))
                    if not chunk:
                        break
                    try:
                        self.wfile.write(chunk)
                    except OSError:   # viewer gone; a disk read error above still surfaces
                        break
                    left -= len(chunk)

    return Handler


class Server(ThreadingHTTPServer):
    def server_bind(self):
        # HTTPServer.server_bind looks up the host's FQDN, which blocks on the
        # isolated lab network (no DNS). The name is only used in logs.
        socketserver.TCPServer.server_bind(self)
        self.server_name, self.server_port = self.server_address[:2]


def serve(cfg, config_path=None):
    """One server per address in web.bind (a string or a list), all sharing one live feed.
    An address that cannot be bound yet (e.g. Tailscale comes up after boot) is retried in the
    background and served once it binds, as long as another address works now."""
    feed = LiveFeed(cfg)
    threading.Thread(target=feed.reap_idle, daemon=True).start()
    handler = make_handler(cfg, feed, config_path)
    binds = cfg['web']['bind']
    servers, missing, errors = [], [], []
    for bind in [binds] if isinstance(binds, str) else binds:
        try:
            servers.append(Server((bind, cfg['web']['port']), handler))
        except OSError as e:
            missing.append(bind)
            errors.append(f'{bind}: {e}')
    if not servers:
        raise OSError('cannot listen on ' + '; '.join(errors))
    for server in servers:
        server.daemon_threads = True
    for error in errors:
        print(f'not listening on {error}; retrying every {BIND_RETRY_S} s', file=sys.stderr, flush=True)
    if missing:
        threading.Thread(target=bind_later, args=(missing, cfg['web']['port'], handler), daemon=True).start()
    return servers, feed


def bind_later(binds, port, handler):
    """Retry the addresses that were not up at start; serve each one as soon as it binds."""
    while binds:
        time.sleep(BIND_RETRY_S)
        for bind in list(binds):
            try:
                server = Server((bind, port), handler)
            except OSError:
                continue
            server.daemon_threads = True
            print(f'now listening on http://{bind}:{server.server_address[1]}/', flush=True)
            threading.Thread(target=server.serve_forever, daemon=True).start()
            binds.remove(bind)


def main(argv=None):
    p = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    p.add_argument('--config')
    mode = p.add_mutually_exclusive_group()
    mode.add_argument('--recorder-action', choices=('start', 'stop', 'status'))
    mode.add_argument('--start-webview', action='store_true', help=argparse.SUPPRESS)
    mode.add_argument('--stop-webview', action='store_true', help=argparse.SUPPRESS)
    args = p.parse_args(argv)
    config_path = Path(args.config).expanduser().resolve() if args.config else None
    if args.recorder_action == 'status':
        return 0 if find_process(config_path) else 1
    if args.recorder_action or args.start_webview or args.stop_webview:
        try:
            if args.recorder_action:
                print(control_recorder(config_path, args.recorder_action)['message'])
            else:
                message = control_webview(config_path, args.start_webview)
                if message:
                    print(message)
        except (OSError, RuntimeError) as e:
            print(e, file=sys.stderr)
            return 1
        return 0
    cfg = load_config(config_path)
    servers, _ = serve(cfg, config_path)
    for server in servers[1:]:
        threading.Thread(target=server.serve_forever, daemon=True).start()
    print('serving on ' + ', '.join(f'http://{s.server_address[0]}:{s.server_address[1]}/' for s in servers), flush=True)
    try:
        servers[0].serve_forever()
    except KeyboardInterrupt:
        pass


if __name__ == '__main__':
    sys.exit(main())
