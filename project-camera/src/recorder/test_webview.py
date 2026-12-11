"""Tests for webview.py. Range parsing needs nothing; the server test needs ffmpeg."""
import json, os, shutil, urllib.error, subprocess, sys, tempfile, threading, time, unittest, urllib.request
from pathlib import Path
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parent))
import recorder, webview
from webview import EVENT_NAME, parse_range


class RangeTests(unittest.TestCase):
    def test_ranges(self):
        self.assertEqual(parse_range('bytes=0-99', 1000), (0, 99))
        self.assertEqual(parse_range('bytes=900-', 1000), (900, 999))
        self.assertEqual(parse_range('bytes=-100', 1000), (900, 999))
        self.assertEqual(parse_range('bytes=0-5000', 1000), (0, 999))
        self.assertIsNone(parse_range('bytes=1000-', 1000))
        self.assertIsNone(parse_range('bytes=5-1', 1000))
        self.assertIsNone(parse_range('items=0-1', 1000))
        self.assertIsNone(parse_range(None, 1000))

    def test_only_event_files_are_served(self):
        self.assertTrue(EVENT_NAME.match('20261105-033359-ccd8fb.mp4'))
        for bad in ['../config.json', '20261105-033359-ccd8fb.json', 'a/20261105-033359-ccd8fb.mp4', '%2e%2e%2fx.mp4']:
            self.assertFalse(EVENT_NAME.match(bad), bad)


class RecorderControlTests(unittest.TestCase):
    def test_process_matches_script_subcommand_and_config(self):
        with tempfile.TemporaryDirectory() as temp:
            proc_dir = Path(temp).resolve()
            folder = webview.RECORDER.parent
            config = folder / 'config.json'
            cases = [
                ('ssh', 'remote', 'recorder.py run --config config.json'),
                ('python3', 'recorder.py', 'trigger', '--config', 'config.json'),
                ('python3', 'recorder.py', 'run', '--config', 'other.json'),
                ('python3', 'recorder.py', 'run', '--config', 'config.json'),
            ]
            for pid, args in enumerate(cases, start=100):
                proc = proc_dir / str(pid)
                proc.mkdir()
                (proc / 'cmdline').write_bytes(b'\0'.join(a.encode() for a in args) + b'\0')
                (proc / 'cwd').symlink_to(folder)
                (proc / 'exe').symlink_to('/usr/bin/python3.11')
                (proc / 'stat').write_text(f'{pid} (python3) S' + ' 0' * 18 + ' 1234')
            self.assertEqual(webview.find_process(config, proc_dir=proc_dir), (103, 1234))
            self.assertEqual(webview.find_process(folder / 'other.json', proc_dir=proc_dir), (102, 1234))
            (proc_dir / '103' / 'stat').write_text('103 (python3) Z' + ' 0' * 18 + ' 1234')
            self.assertIsNone(webview.find_process(config, proc_dir=proc_dir))
            self.assertEqual(webview.find_process(folder / 'other.json', proc_dir=proc_dir), (102, 1234))

    def test_stop_signals_only_the_matched_recorder_and_waits(self):
        process = (123, 456)
        with patch.object(webview.os, 'kill') as kill, patch.object(webview.time, 'sleep') as sleep:
            webview.stop_process(iter([process, process, None]).__next__, process, webview.signal.SIGINT)
            kill.assert_called_once_with(123, webview.signal.SIGINT)
            sleep.assert_called_once()
        with patch.object(webview.os, 'kill'), patch.object(webview, 'STOP_TIMEOUT', 0):
            with self.assertRaises(TimeoutError):
                webview.stop_process(lambda: process, process, webview.signal.SIGINT)

    def test_recorder_locks_are_per_config(self):
        with tempfile.TemporaryDirectory() as tmp, patch.object(webview.Path, 'is_dir', return_value=True):
            primary, secondary = (Path(tmp) / name for name in ('config.json', 'config-camera02.json'))
            with webview.control_lock(primary, 'recorder'), webview.control_lock(secondary, 'recorder'):
                with self.assertRaisesRegex(RuntimeError, 'recorder transition in progress'):
                    with webview.control_lock(primary, 'recorder'):
                        self.fail('lock acquired twice')

    def test_webview_start_and_stop_match_only_its_config(self):
        config = Path('/tmp/config-camera02.json')
        process = (123, 456)
        with patch.object(webview, 'control_lock'), \
                patch.object(webview, 'find_process', side_effect=[None, process, process]) as find, \
                patch.object(webview, 'launch_service') as launch, patch.object(webview, 'stop_process') as stop:
            self.assertEqual(webview.control_webview(config, True), 'web page started')
            self.assertEqual(webview.control_webview(config, True), 'web page already running')
            webview.control_webview(config, False)
            script = Path(webview.__file__).resolve()
            launch.assert_called_once_with([sys.executable, str(script), '--config', str(config)], 'webview', config)
            find.assert_called_with(config, script=script, subcommand=())
            self.assertEqual(stop.call_args.args[1:], (process, webview.signal.SIGTERM))

    def test_recorder_controls_use_systemd_even_between_restart_attempts(self):
        config = webview.RECORDER.parent / 'config-camera02.json'
        with tempfile.TemporaryDirectory() as folder, patch.dict(os.environ, {'XDG_CONFIG_HOME': folder}):
            wants = Path(folder) / 'systemd/user/default.target.wants'
            wants.mkdir(parents=True)
            (wants / 'sd5531-webview@config-camera02.json.service').symlink_to('../sd5531-webview@.service')
            self.assertTrue(webview.managed_instance(config))
            self.assertFalse(webview.managed_instance(config.with_name('config.json')))
            with patch.object(webview, 'control_lock'), patch.object(webview, 'find_process', return_value=None), \
                    patch.object(webview.subprocess, 'run') as systemctl, patch.object(webview, 'launch_service') as launch:
                systemctl.return_value.returncode = 0
                webview.control_recorder(config, 'stop')
                webview.control_recorder(config, 'start')
                prefix = ['/usr/bin/systemctl', '--user']
                suffix = ['--now', 'sd5531-recorder@config-camera02.json.service']
                self.assertEqual([call.args[0] for call in systemctl.call_args_list],
                                 [prefix + ['disable'] + suffix, prefix + ['enable'] + suffix])
                launch.assert_not_called()

    def test_process_logs_are_per_config(self):
        for service in ('recorder', 'webview'):
            with patch.object(webview, 'open', create=True) as log, patch.object(webview.subprocess, 'Popen'):
                for name, suffix in (('config.json', ''), ('config-camera02.json', '-config-camera02')):
                    with self.assertRaisesRegex(RuntimeError, f'{service} failed to start'):
                        webview.launch_service(['python3'], service, Path(name))
                    log.assert_called_with(f'/tmp/{service}{suffix}.out', 'a')

    def test_shell_commands_forward_default_and_explicit_config(self):
        with tempfile.TemporaryDirectory() as tmp:
            folder = Path(tmp)
            for script in ('start.sh', 'stop.sh'):
                shutil.copyfile(Path(webview.__file__).with_name(script), folder / script)
            python = folder / 'python3'
            python.write_text('#!/bin/sh\nprintf "%s\\n" "$*"\n')
            python.chmod(0o700)
            env = {**os.environ, 'PATH': f"{folder}:{os.environ['PATH']}"}
            for extra, config in (([], 'config.json'), (['config-camera02.json'], 'config-camera02.json')):
                prefix = f'webview.py --config {config}'
                start = subprocess.check_output(['sh', str(folder / 'start.sh'), *extra], env=env, text=True)
                self.assertEqual(start.splitlines(), [prefix + ' --recorder-action start',
                                                      prefix + ' --start-webview',
                                                      prefix + ' --recorder-action status'])
                stop = subprocess.check_output(['sh', str(folder / 'stop.sh'), *extra], env=env, text=True)
                self.assertEqual(stop.strip(), prefix + ' --recorder-action stop')


@unittest.skipUnless(shutil.which('ffmpeg'), 'ffmpeg not installed')

class LoadEventsTest(unittest.TestCase):
    def test_marks_clips_moved_off_the_board(self):
        with tempfile.TemporaryDirectory() as d:
            for name, keep in (('20261105-010000-aaaaaa', True), ('20261105-020000-bbbbbb', False)):
                Path(d, name + '.json').write_text(json.dumps({'event_id': name, 'file': name + '.mp4'}))
                if keep:
                    Path(d, name + '.mp4').write_bytes(b'x')
            Path(d, '20261105-030000-cccccc.json').write_text(json.dumps({'event_id': 'c', 'file': None}))
            got = {r['event_id']: r['on_board'] for r in webview.load_events(d)}
        self.assertEqual(got, {'20261105-010000-aaaaaa': True, '20261105-020000-bbbbbb': False, 'c': False})

class BindTests(unittest.TestCase):
    def test_listens_on_every_address_and_skips_one_that_is_missing(self):
        cfg = webview.load_config(None)
        # port 0: each address gets its own free port; 192.0.2.1 (TEST-NET) is on no interface
        cfg['web'].update(bind=['127.0.0.1', '192.0.2.1', 'localhost'], port=0)
        with patch('sys.stderr') as err:
            servers, feed = webview.serve(cfg)
        try:
            self.assertEqual(len(servers), 2)
            for s in servers:
                threading.Thread(target=s.serve_forever, daemon=True).start()
                with urllib.request.urlopen(f'http://127.0.0.1:{s.server_address[1]}/api/summary', timeout=5) as r:
                    self.assertEqual(r.status, 200)
            self.assertIn('192.0.2.1', ''.join(str(c.args[0]) for c in err.write.call_args_list))
        finally:
            for s in servers:
                s.shutdown()
                s.server_close()
        cfg['web']['bind'] = ['192.0.2.1']
        with self.assertRaises(OSError):
            webview.serve(cfg)

    def test_serves_an_address_that_comes_up_after_start(self):
        # On 11 Dec the pages started before Tailscale had its address and never listened on it
        cfg = webview.load_config(None)
        cfg['web'].update(bind=['127.0.0.1', '192.0.2.1'], port=0)
        real, late = webview.Server, []

        def server(address, handler):
            if address[0] != '192.0.2.1':
                return real(address, handler)
            late.append(None)
            if len(late) < 3:
                raise OSError(99, 'Cannot assign requested address')
            late[-1] = real(('127.0.0.1', 0), handler)   # the address exists now
            return late[-1]

        with patch.object(webview, 'Server', server), patch.object(webview, 'BIND_RETRY_S', 0.05), \
                patch('sys.stderr'), patch('sys.stdout') as out:
            servers, feed = webview.serve(cfg)
            deadline = time.time() + 5
            while not late[-1] and time.time() < deadline:
                time.sleep(0.05)
            self.assertTrue(late[-1], 'the late address was never bound')
            try:
                with urllib.request.urlopen(f'http://127.0.0.1:{late[-1].server_address[1]}/api/summary', timeout=5) as r:
                    self.assertEqual(r.status, 200)
                self.assertIn('now listening on http://192.0.2.1:', ''.join(str(c.args[0]) for c in out.write.call_args_list))
            finally:
                late[-1].shutdown()   # the 127.0.0.1 server was never started, so only close it
                for s in servers + late[-1:]:
                    s.server_close()
        self.assertEqual(len(late), 3)   # stops retrying once bound


class ServerTest(unittest.TestCase):
    def setUp(self):
        self.tmp = Path(tempfile.mkdtemp())
        events = self.tmp / 'events'
        events.mkdir()
        (self.tmp / 'ring').mkdir()
        self.clip = events / '20261105-033359-ccd8fb.mp4'
        self.clip.write_bytes(bytes(range(256)) * 40)
        (events / '20261105-033359-ccd8fb.json').write_text(json.dumps(
            {'event_id': '20261105-033359-ccd8fb', 'file': self.clip.name, 'status': 'ok'}))
        (self.tmp / 'ring' / 'state.json').write_text(json.dumps({'t': time.time(), 'open_event': None}))
        cfg_path = self.tmp / 'config.json'
        cfg_path.write_text(json.dumps({
            'ring_dir': str(self.tmp / 'ring'), 'output_dir': str(events),
            'motion': {'roi_file': str(self.tmp / 'roi.json')},
            'web': {'port': 0, 'idle_stop_s': 1,
                    'input_args': ['-re', '-f', 'lavfi', '-i', 'testsrc2=s=320x180:r=20']}}))
        self.cfg_path = cfg_path.resolve()
        servers, self.feed = webview.serve(webview.load_config(cfg_path), self.cfg_path)
        self.server, = servers
        threading.Thread(target=self.server.serve_forever, daemon=True).start()
        self.base = f'http://127.0.0.1:{self.server.server_address[1]}'

    def tearDown(self):
        self.server.shutdown()
        self.server.server_close()
        if self.feed.proc:
            proc = self.feed.proc
            proc.terminate()
            proc.wait(timeout=5)
            proc.stdout.close()
        shutil.rmtree(self.tmp)

    def get(self, path, headers=None):
        return urllib.request.urlopen(urllib.request.Request(self.base + path, headers=headers or {}), timeout=5)

    def test_pages_and_api(self):
        self.assertIn('Timeline', self.get('/').read().decode())
        status = json.load(self.get('/api/status'))
        self.assertIn('board_time', status)
        self.assertIsNone(status['recorder']['open_event'])
        [event] = json.load(self.get('/api/events'))
        self.assertEqual(event['event_id'], '20261105-033359-ccd8fb')

    def post(self, path, obj):
        req = urllib.request.Request(self.base + path, json.dumps(obj).encode(),
                                     {'Content-Type': 'application/json'})
        return urllib.request.urlopen(req, timeout=5)

    def test_roi_is_saved_validated_and_cleared(self):
        quad = [[0.1, 0.2], [0.9, 0.25], [0.85, 0.9], [0.15, 0.95]]
        self.assertEqual(json.load(self.post('/api/roi', {'points': quad}))['points'], quad)
        self.assertEqual(json.loads((self.tmp / 'roi.json').read_text())['points'], quad)
        m = dict(recorder.DEFAULTS['motion'], roi_file=str(self.tmp / 'roi.json'))
        self.assertEqual(recorder.load_roi(m), quad)
        with self.assertRaises(urllib.error.HTTPError) as bad:
            self.post('/api/roi', {'points': [[0, 0], [2, 0], [1, 1]]})
        self.assertEqual(bad.exception.code, 400)
        self.assertEqual(json.loads((self.tmp / 'roi.json').read_text())['points'], quad)  # unchanged
        self.assertIsNone(json.load(self.post('/api/roi', {'points': None}))['points'])
        self.assertIsNone(recorder.load_roi(m))

    def test_summary_reports_disk_and_current_process(self):
        with patch.object(webview, 'find_process', return_value=None):
            summary = json.load(self.get('/api/summary'))
        self.assertEqual(summary['recorder'], {'running': False, 'fresh': False, 'since': None, 'pid': None})
        disk = summary['disk']
        self.assertEqual(disk['clips'], 1)
        self.assertEqual(disk['path'], str(self.clip.parent))
        self.assertGreater(disk['total_bytes'], 0)
        with patch.object(webview, 'find_process', return_value=(123, 10000)), \
                patch.object(webview.Path, 'read_text', autospec=True,
                             side_effect=lambda p: '200.00 0.00' if p == Path('/proc/uptime')
                             else p.read_bytes().decode()), \
                patch.object(webview.os, 'sysconf', return_value=100):
            process = json.load(self.get('/api/summary'))['recorder']
            (self.tmp / 'ring' / 'state.json').write_text('{"t": 1}')
            stale = json.load(self.get('/api/summary'))['recorder']
        self.assertTrue(process['running'])
        self.assertTrue(process['fresh'])
        self.assertEqual(process['pid'], 123)
        self.assertAlmostEqual(process['since'], time.time() - 100, delta=2)
        self.assertFalse(stale['fresh'])

    def test_recorder_start_stop_and_conflict(self):
        proc = (123, 456)
        with patch.object(webview.Path, 'is_dir', return_value=True), \
                patch.object(webview, 'find_process', side_effect=[None, proc, proc, None, proc]), \
                patch.object(webview, 'open', create=True), \
                patch.object(webview.subprocess, 'Popen') as launch, \
                patch.object(webview, 'stop_process') as stop:
            launch.return_value.wait.side_effect = [subprocess.TimeoutExpired('recorder.py', 0.25), 0]
            for action, running, changed in [('start', True, True), ('start', True, False),
                                               ('stop', False, True), ('stop', False, False)]:
                response = self.post('/api/recorder', {'action': action})
                self.assertEqual(response.headers['Cache-Control'], 'no-store')
                result = json.load(response)
                self.assertEqual((result['running'], result['changed']), (running, changed))
                self.assertIsInstance(result['message'], str)
            launch.assert_called_once()
            self.assertTrue(launch.call_args.kwargs['start_new_session'])
            self.assertEqual(launch.call_args.args[0][2:], ['run', '--config', str(self.cfg_path)])
            stop.assert_called_once()
            self.assertEqual(stop.call_args.args[1:], (proc, webview.signal.SIGINT))

            stop.side_effect = TimeoutError('still running')
            with self.assertRaises(urllib.error.HTTPError) as conflict:
                self.post('/api/recorder', {'action': 'stop'})
            self.assertEqual(conflict.exception.code, 409)
            self.assertEqual(json.load(conflict.exception), {'error': 'still running'})
        with self.assertRaises(urllib.error.HTTPError) as bad:
            self.post('/api/recorder', {'action': 'restart'})
        self.assertEqual(bad.exception.code, 400)
        self.assertEqual(self.get('/').status, 200)

    def test_snapshot_and_scenes(self):
        jpg = self.get('/snapshot.jpg').read()
        self.assertTrue(jpg.startswith(b'\xff\xd8') and jpg.endswith(b'\xff\xd9'))
        self.assertEqual(json.load(self.get('/api/scenes')), [])
        (self.tmp / 'events' / 'scene_changes.jsonl').write_text('{"t": 1, "global_share": 0.6}\nbad\n')
        self.assertEqual(json.load(self.get('/api/scenes')), [{'t': 1, 'global_share': 0.6}])

    def test_clip_range(self):
        r = self.get('/clips/' + self.clip.name, {'Range': 'bytes=10-19'})
        self.assertEqual(r.status, 206)
        self.assertEqual(r.headers['Content-Range'], f'bytes 10-19/{self.clip.stat().st_size}')
        self.assertEqual(r.read(), self.clip.read_bytes()[10:20])

    def test_live_mjpeg_streams_frames(self):
        r = self.get('/live.mjpg')
        self.assertTrue(r.headers['Content-Type'].startswith('multipart/x-mixed-replace'))
        frames, t0 = 0, time.time()
        while time.time() - t0 < 3:
            frames += r.read1(65536).count(b'Content-Type: image/jpeg')
        r.close()
        self.assertGreaterEqual(frames, 10)   # about 10 fps


if __name__ == '__main__':
    unittest.main()
