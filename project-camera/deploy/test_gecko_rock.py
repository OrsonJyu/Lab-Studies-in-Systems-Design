"""python3 -m unittest project-camera/deploy/test_gecko_rock.py"""
import contextlib, io, json, os, stat, subprocess, sys, tempfile, unittest
from pathlib import Path
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parent))
import gecko_rock

LEGACY = {'rock_ip': '10.0.0.5', 'camera_ip': '10.0.0.10'}
SITE = {**LEGACY, 'cameras': [
    {'id': 'camera01', 'ip': '10.0.0.10', 'port': 8080, 'config': 'config.json'},
    {'id': 'camera02', 'ip': '10.0.0.11', 'port': 8081, 'config': 'config-camera02.json'},
]}


class MergedConfigTests(unittest.TestCase):
    cfg = LEGACY
    primary, secondary = gecko_rock.camera_list(SITE)

    def test_forces_disk_and_address_keeps_tuning(self):
        current = {'output_dir': '~/sd5531/events', 'pre_roll_s': 3.0,
                   'motion': {'enabled': True, 'trigger': 'change', 'pixel_threshold': 20},
                   'web': {'bind': '10.0.0.9', 'port': 9000}, 'segment_seconds': 2}
        new = gecko_rock.merged_config(current, self.cfg, self.primary)
        self.assertEqual(new['output_dir'], gecko_rock.RECORDINGS)
        self.assertEqual(new['web'], {'bind': '10.0.0.5', 'port': 8080})
        self.assertEqual(new['motion']['trigger'], 'change')       # deliberate choice kept
        self.assertEqual(new['motion']['pixel_threshold'], 20)
        self.assertFalse(new['motion']['size_filter'])             # missing key filled
        self.assertEqual(new['pre_roll_s'], 3.0)
        self.assertEqual(new['segment_seconds'], 2)                # unknown keys kept
        self.assertEqual(current['web']['bind'], '10.0.0.9')       # input not modified

    def test_web_listens_on_tailscale_too_when_the_rock_has_it(self):
        current = {'web': {'bind': '10.0.0.5', 'port': 8080, 'live_fps': 5}}
        new = gecko_rock.merged_config(current, {**self.cfg, 'tailscale_ip': '100.64.0.7'}, self.secondary)
        self.assertEqual(new['web'], {'bind': ['10.0.0.5', '100.64.0.7'], 'port': 8081, 'live_fps': 5})
        self.assertEqual(gecko_rock.merged_config(new, {**self.cfg, 'tailscale_ip': ''}, self.secondary)['web']['bind'],
                         '10.0.0.5')

    def test_empty_config_gets_gecko_defaults(self):
        new = gecko_rock.merged_config({}, self.cfg, self.primary)
        self.assertEqual(new['motion']['trigger'], 'gecko')
        self.assertEqual(new['still_s'], 5.0)
        self.assertEqual(new['camera_id'], 'camera01')
        self.assertEqual(gecko_rock.merged_config(new, self.cfg, self.primary), new)

    def test_primary_keeps_existing_paths_and_camera_id(self):
        current = {'camera_id': 'cam-01', 'ring_dir': '/dev/shm/sd5531-ring',
                   'source_config': '~/sd5531/private/camera_source.json',
                   'motion': {'roi_file': '~/sd5531/roi.json'}}
        new = gecko_rock.merged_config(current, self.cfg, self.primary)
        self.assertEqual(new['camera_id'], current['camera_id'])
        self.assertEqual(new['ring_dir'], current['ring_dir'])
        self.assertEqual(new['source_config'], current['source_config'])
        self.assertEqual(new['motion']['roi_file'], current['motion']['roi_file'])

    def test_secondary_forces_isolated_paths_and_keeps_tuning(self):
        new = gecko_rock.merged_config({'ring_dir': '/dev/shm/sd5531-ring',
                                       'motion': {'trigger': 'change', 'roi_file': '~/sd5531/roi.json'}},
                                      self.cfg, self.secondary)
        self.assertEqual(new['camera_id'], 'camera02')
        self.assertEqual(new['ring_dir'], '/dev/shm/sd5531-ring-camera02')
        self.assertEqual(new['output_dir'], '/mnt/sd5531-data/camera/camera02/recordings')
        self.assertEqual(new['source_config'], '~/sd5531/private/camera02_source.json')
        self.assertEqual(new['motion']['source_config'], '~/sd5531/private/camera02_substream.json')
        self.assertEqual(new['motion']['roi_file'], '~/sd5531/roi-camera02.json')
        self.assertEqual(new['motion']['trigger'], 'change')
        self.assertEqual(new['web'], {'bind': '10.0.0.5', 'port': 8081})
        self.assertEqual(gecko_rock.merged_config(new, self.cfg, self.secondary), new)


class CameraListTests(unittest.TestCase):
    def test_legacy_config_uses_camera_ip(self):
        self.assertEqual(gecko_rock.camera_list(LEGACY), [
            {'id': 'camera01', 'ip': LEGACY['camera_ip'], 'port': 8080,
             'config': 'config.json', 'base': 'http://10.0.0.5:8080'}])

    def test_explicit_list_works_without_legacy_ip_and_selects_one(self):
        cameras = gecko_rock.camera_list({'rock_ip': SITE['rock_ip'], 'cameras': SITE['cameras'][::-1]})
        self.assertEqual([cam['id'] for cam in cameras], ['camera01', 'camera02'])
        self.assertEqual(gecko_rock.selected_cameras({'cameras': cameras}, 'camera02'), [cameras[1]])
        self.assertEqual(gecko_rock.selected_cameras({'cameras': cameras}, None), cameras)
        with patch.object(gecko_rock, 'say'), self.assertRaises(SystemExit):
            gecko_rock.selected_cameras({'cameras': cameras}, 'camera03')

    def test_rejects_conflicts_and_invalid_instance_names(self):
        first, second = SITE['cameras']
        for overrides in ({'id': 'camera01', 'config': 'config.json'}, {'port': 8080},
                          {'ip': first['ip']}, {'config': 'config.json'}, {'config': '../camera02.json'},
                          {'port': True}, {'id': 'other'}):
            with self.subTest(overrides=overrides), self.assertRaises(ValueError):
                gecko_rock.camera_list({**SITE, 'cameras': [first, {**second, **overrides}]})
        with self.assertRaises(ValueError):
            gecko_rock.camera_list({**SITE, 'cameras': []})

    def test_creates_only_missing_private_sources_with_same_credentials(self):
        secondary = gecko_rock.camera_list(SITE)[1]
        with tempfile.TemporaryDirectory() as tmp:
            private = Path(tmp) / 'sd5531/private'
            private.mkdir(parents=True)
            fixtures = {
                'source': ('rtsp://10.0.0.10:554/user=test_password=mock@_channel=0_stream=0.sdp?real_stream',
                           'rtsp://10.0.0.11:554/user=test_password=mock@_channel=0_stream=0.sdp?real_stream'),
                'substream': ('rtsp://test:p%40ss@10.0.0.10:554/sub?s=1',
                              'rtsp://test:p%40ss@10.0.0.11:554/sub?s=1'),
            }
            for stream, (uri, _) in fixtures.items():
                (private / f'camera_{stream}.json').write_text(json.dumps({'profile': stream, 'uri': uri}))

            def local_rock(cfg, command, **kwargs):
                return subprocess.run(['sh', '-c', command], env={**os.environ, 'HOME': tmp}, capture_output=True)

            with patch.object(gecko_rock, 'rock', side_effect=local_rock), contextlib.redirect_stdout(io.StringIO()) as out:
                gecko_rock.ensure_camera_files(SITE, secondary)
                for stream, (uri, expected) in fixtures.items():
                    target = private / f'camera02_{stream}.json'
                    self.assertEqual(json.loads(target.read_text()), {'profile': stream, 'uri': expected})
                    self.assertEqual(stat.S_IMODE(target.stat().st_mode), 0o600)
                    self.assertEqual(json.loads((private / f'camera_{stream}.json').read_text())['uri'], uri)
                    self.assertNotIn(expected, out.getvalue())
                target.write_text('{}')
                gecko_rock.ensure_camera_files(SITE, secondary)
                self.assertEqual(target.read_text(), '{}')


class CameraConsoleTests(unittest.TestCase):
    def test_wanted_flow_configures_every_camera_base(self):
        for cfg, second_base in ((LEGACY, ''), (SITE, 'http://10.0.0.5:8081')):
            flow = gecko_rock.wanted_flow({'cameras': gecko_rock.camera_list(cfg)})
            tab = next(n for n in flow if n['id'] == gecko_rock.TAB)
            setting = next(e for e in tab['env'] if e['name'] == 'CAMERAS')
            self.assertEqual(setting['type'], 'json')
            self.assertEqual([(c['id'], c['base']) for c in json.loads(setting['value'])],
                             [('camera01', 'http://10.0.0.5:8080'), ('camera02', second_base), ('camera03', '')])

    def test_database_counts_are_per_camera(self):
        context = {'camera_camera01_synced': {'event': 'v3:record', 'unsynced': None},
                   'camera_camera01_live_written': 4, 'camera_camera02_live_written': 10}
        with patch.object(gecko_rock, 'flow_context', return_value=context):
            self.assertEqual(gecko_rock.database_counts({}, {'id': 'camera01'}), (1, 4))
            self.assertEqual(gecko_rock.database_counts({}, {'id': 'camera02'}), (0, 10))

    def test_targeted_stop_only_sends_the_selected_config(self):
        cfg = {**SITE, 'cameras': gecko_rock.camera_list(SITE)}
        ok = subprocess.CompletedProcess([], 0, stdout=b'', stderr=b'')
        with contextlib.ExitStack() as stack:
            stack.enter_context(patch.object(gecko_rock, 'load_config', return_value=cfg))
            stack.enter_context(patch.object(gecko_rock, 'ensure_ssh'))
            stack.enter_context(patch.object(gecko_rock, 'say'))
            remote = stack.enter_context(patch.object(gecko_rock, 'rock', return_value=ok))
            gecko_rock.main(['stop', '--camera', 'camera02'])
        remote.assert_called_once_with(cfg, 'sh ~/sd5531/recorder/stop.sh config-camera02.json',
                                       check=False, timeout=60)

    def test_revision_reload_is_scoped_and_repeatable(self):
        cam = gecko_rock.camera_list(SITE)[1]
        state = {'recorder': {}}
        digest = {'recorder.py': 'code'}
        stored = {}

        def read(cfg, command, **kwargs):
            if command.startswith('cat '):
                return stored.get(command.split()[1], '')
            return 'started'

        def write(cfg, command, **kwargs):
            if command.startswith('cat > '):
                stored[command.split()[-1]] = kwargs['data'].decode()

        with contextlib.ExitStack() as stack:
            stack.enter_context(patch.object(gecko_rock, 'rock_text', side_effect=read))
            stack.enter_context(patch.object(gecko_rock, 'wait_running', return_value=state))
            stack.enter_context(patch.object(gecko_rock, 'say'))
            remote = stack.enter_context(patch.object(gecko_rock, 'rock', side_effect=write))
            self.assertEqual(gecko_rock.restart_recorder(SITE, cam, digest, {}), state)
            self.assertEqual(gecko_rock.restart_recorder(SITE, cam, digest, {}), state)
        first, marker, repeat = (call.args[1] for call in remote.call_args_list)
        units = 'sd5531-recorder@config-camera02.json.service sd5531-webview@config-camera02.json.service'
        self.assertIn('if [ ! -L ', first)
        self.assertIn('python3 webview.py --config config-camera02.json --stop-webview && sh stop.sh config-camera02.json',
                      first)
        self.assertTrue(first.endswith(f'systemctl --user enable {units} && systemctl --user restart {units}'))
        self.assertEqual(marker, 'cat > ~/sd5531/recorder/config-camera02.json.applied')
        self.assertTrue(repeat.endswith(f'systemctl --user enable {units} && systemctl --user start {units}'))
        self.assertEqual(set(stored), {'~/sd5531/recorder/config-camera02.json.applied'})

    def test_recorder_only_start_does_not_reconfigure_the_site(self):
        cfg = {**SITE, 'cameras': gecko_rock.camera_list(SITE)}
        with contextlib.ExitStack() as stack:
            functions = {}
            for name in ('load_config', 'ensure_ssh', 'rock_prereqs', 'check_user_manager', 'rock_text',
                         'code_digest', 'deploy', 'install_user_units', 'restart_recorder', 'say',
                         'ensure_flow', 'check_database', 'ensure_rock_config', 'check_disk',
                         'camera_clock', 'board_clock', 'copy_old_clips'):
                functions[name] = stack.enter_context(patch.object(gecko_rock, name))
            functions['load_config'].return_value = cfg
            functions['rock_text'].return_value = '{"pre_roll_s":3}'
            functions['code_digest'].return_value = {'recorder.py': 'code'}
            gecko_rock.main(['start', '--camera', 'camera02', '--recorder-only'])
            self.assertTrue(cfg['recorder_only'])
            functions['install_user_units'].assert_called_once_with(cfg)
            functions['restart_recorder'].assert_called_once_with(
                cfg, cfg['cameras'][1], {'recorder.py': 'code'}, {'pre_roll_s': 3})
            for name in ('ensure_flow', 'check_database', 'ensure_rock_config', 'check_disk',
                         'camera_clock', 'board_clock', 'copy_old_clips'):
                functions[name].assert_not_called()

    def test_recorder_only_ssh_never_falls_back_to_new_connection(self):
        cfg = {**SITE, 'ssh_user': 'radxa', 'ssh_host_key_alias': SITE['rock_ip'], 'recorder_only': True}
        command = gecko_rock.ssh_base(cfg)
        self.assertIn('BatchMode=yes', command)
        self.assertIn('ProxyCommand=/usr/bin/false', command)
        with patch.object(gecko_rock, 'ssh_alive', return_value=False), \
                patch.object(gecko_rock.subprocess, 'run') as run, patch.object(gecko_rock, 'say'):
            with self.assertRaises(SystemExit):
                gecko_rock.ensure_ssh(cfg)
            run.assert_not_called()

    def test_camera_clock_sets_a_slow_camera_with_its_own_source(self):
        cam = gecko_rock.camera_list(SITE)[1]
        replies = iter(['{"camera_minus_board_s": -2174266.1}', '{"camera_minus_board_s": 0.2}'])
        with patch.object(gecko_rock, 'rock_text', side_effect=lambda *a, **k: next(replies)) as remote, \
                contextlib.redirect_stdout(io.StringIO()) as out:
            gecko_rock.camera_clock({'onvif_port': 8899}, cam)
        self.assertEqual([call.args[1].split()[-2:] for call in remote.call_args_list],
                         [['check', '~/sd5531/private/camera02_source.json'],
                          ['set', '~/sd5531/private/camera02_source.json']])
        self.assertIn('已按 ROCK 校准', out.getvalue())


if __name__ == '__main__':
    unittest.main()
