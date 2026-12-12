import json
import os
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

import service_ready


class ReadinessTests(unittest.TestCase):
    def test_mounted_writable_output_and_camera_endpoint_are_required(self):
        with tempfile.TemporaryDirectory() as folder:
            disk = Path(folder).resolve()
            output = disk / 'recordings'
            output.mkdir()
            source = disk / 'private.json'
            source.write_text(json.dumps({'uri': 'rtsp://camera.test:8554/private'}))
            cfg = {'output_dir': str(output), 'source_config': str(source)}
            with patch.object(service_ready, 'DISK', disk), \
                    patch.object(service_ready.subprocess, 'run') as mountpoint, \
                    patch.object(service_ready.socket, 'create_connection') as connect:
                mountpoint.return_value.returncode = 1
                with self.assertRaisesRegex(RuntimeError, 'waiting for the recording disk'):
                    service_ready.check_recording(cfg)
                mountpoint.assert_called_with(['/usr/bin/mountpoint', '-q', str(disk)])
                connect.assert_not_called()
                mountpoint.return_value.returncode = 0
                with self.assertRaisesRegex(RuntimeError, 'must already exist'):
                    service_ready.check_recording({**cfg, 'output_dir': str(disk.parent)})
                with patch.object(os, 'access', return_value=False), self.assertRaisesRegex(RuntimeError, 'writable'):
                    service_ready.check_recording(cfg)
                connect.assert_not_called()
                service_ready.check_recording(cfg)
                connect.assert_called_once_with(('camera.test', 8554), timeout=3)
                connect.side_effect = OSError('unreachable')
                with self.assertRaisesRegex(RuntimeError, '^waiting for the camera RTSP port$'):
                    service_ready.check_recording(cfg)

    def test_webview_waits_for_primary_not_optional_address(self):
        cfg = {'web': {'bind': ['192.0.2.10', '192.0.2.11']}}
        with patch.object(service_ready.socket, 'socket') as socket:
            probe = socket.return_value.__enter__.return_value
            service_ready.check_webview(cfg)
            probe.bind.assert_called_once_with(('192.0.2.10', 0))
            probe.bind.side_effect = OSError('address missing')
            with self.assertRaisesRegex(RuntimeError, 'waiting for the primary web address'):
                service_ready.check_webview(cfg)
