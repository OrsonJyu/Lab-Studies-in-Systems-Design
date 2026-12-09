"""Stubbed-response tests for the demo preflight."""

import contextlib
import io
import json
import sys
import unittest
from pathlib import Path
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parent))
import preflight


class PreflightTests(unittest.TestCase):
    def run_fixture(self, *, age=1, temp=72, free=2**30, live_counts=(4, 7), status_code=200):
        counts = {camera: iter(live_counts) for camera in preflight.CAMERAS}

        def request(method, path):
            self.assertEqual(method, "GET")
            code, body = 200, {}
            if path == "/camera-api/system":
                body = {"temp_c": temp}
            elif path.endswith("/status"):
                code = status_code
                body = {"board_time": 100, "recorder": {
                    "t": 100 - age, "segmenter_alive": True, "detector_alive": True, "trigger": "gecko",
                }}
            elif path.endswith("/summary"):
                counter = next(counts[path.split("/")[2]])
                body = {"disk": {"free_bytes": free}}
                if counter is not None:
                    body["database"] = {"live_written": counter}
            else:
                self.assertEqual(path, "/dashboard/camera")
            response = io.BytesIO(json.dumps(body).encode())
            response.status = code
            connection.getresponse.return_value = response

        output = io.StringIO()
        with (
            patch.object(preflight.http.client, "HTTPConnection") as http,
            patch.object(preflight.socket, "create_connection"),
            patch.object(preflight.time, "sleep"),
            contextlib.redirect_stdout(output),
        ):
            connection = http.return_value
            connection.request.side_effect = request
            code = preflight.main()
        return code, output.getvalue()

    def test_healthy_with_acknowledged_writes(self):
        code, output = self.run_fixture()
        self.assertEqual(code, 0)
        self.assertNotIn("FAIL", output)
        self.assertEqual(output.count("acknowledged writes 4 -> 7"), 3)

    def test_stale_status_hot_cpu_full_disk_and_stalled_database_fail(self):
        code, output = self.run_fixture(age=5, temp=85, free=0, live_counts=(7, 7))
        self.assertEqual(code, 1)
        self.assertEqual(output.count("(stale status)"), 9)
        self.assertRegex(output, r"CPU temperature\s+FAIL\s+85 °C")
        self.assertRegex(output, r"camera03 disk free\s+FAIL\s+0.0 GiB")
        self.assertRegex(output, r"camera03 camera_live write\s+FAIL\s+acknowledged writes 7 -> 7")

    def test_optional_counter_and_http_error(self):
        code, output = self.run_fixture(live_counts=(None,))
        self.assertEqual(code, 0)
        self.assertEqual(output.count("counter not exposed"), 3)
        code, output = self.run_fixture(status_code=502)
        self.assertEqual(code, 1)
        self.assertRegex(output, r"camera01 recorder status\s+FAIL\s+HTTP 502")
        self.assertRegex(output, r"camera01 disk free\s+PASS")


if __name__ == "__main__":
    unittest.main()
