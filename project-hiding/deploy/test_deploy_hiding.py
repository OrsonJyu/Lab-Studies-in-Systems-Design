import contextlib
import copy
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
import io
import json
from pathlib import Path
import subprocess
import tempfile
import threading
import unittest
from unittest import mock

import deploy_hiding as hiding


class FakeNodeRed(ThreadingHTTPServer):
    def __init__(self, flows):
        super().__init__(("127.0.0.1", 0), Handler)
        self.state = {"rev": "before", "flows": flows}
        self.gets = []
        self.posts = []
        self.reject_revision = False
        self.after_post = None

    @property
    def url(self):
        return f"http://127.0.0.1:{self.server_port}"


class Handler(BaseHTTPRequestHandler):
    def log_message(self, *_args):
        pass

    def answer(self, status, body):
        encoded = json.dumps(body).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(encoded)))
        self.end_headers()
        self.wfile.write(encoded)

    def do_GET(self):
        self.server.gets.append((self.path, self.headers.get("Node-RED-API-Version")))
        self.answer(200, self.server.state)

    def do_POST(self):
        body = json.loads(self.rfile.read(int(self.headers["Content-Length"])))
        self.server.posts.append((self.path, self.headers, body))
        if self.server.reject_revision or body["rev"] != self.server.state["rev"]:
            self.answer(409, {"code": "version_mismatch"})
            return
        self.server.state = {"rev": "after", "flows": copy.deepcopy(body["flows"])}
        if self.server.after_post:
            self.server.after_post(self.server.state["flows"])
        self.answer(200, {"rev": "after"})


class DeployHidingTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.baseline = json.loads(subprocess.check_output(
            ["git", "show", f"{hiding.BASELINE}:{hiding.FLOW.as_posix()}"], cwd=hiding.ROOT,
        ))
        cls.source = (hiding.ROOT / hiding.FLOW).read_text(encoding="utf-8")

    def setUp(self):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.root = Path(temp.name)
        self.flow = self.root / hiding.FLOW
        self.flow.parent.mkdir(parents=True)
        self.flow.write_text(self.source, encoding="utf-8")
        self.habitat = self.flow.with_name("habitat.vue")
        self.history = self.flow.with_name("history.vue")
        self.habitat.write_text("<template>habitat\N{DEGREE SIGN}</template>\n", encoding="utf-8")
        self.history.write_text("<template>history</template>\n", encoding="utf-8")
        self.address = "ws://esp32.example.invalid/ws"
        self.config = self.root / ".local/hiding-deploy.json"
        self.config.parent.mkdir()
        self.config.write_text(json.dumps({"esp32_ws": self.address}), encoding="utf-8")
        self.marker = self.root / ".local/hiding-deployed.json"
        self.shared = [
            {"id": "other", "type": "tab", "label": "Other"},
            {"id": "other-node", "type": "function", "z": "other", "func": "return msg;\n\n"},
            {"id": "51a2db29c2d2116c", "type": "link out", "z": "other", "links": ["h4_thermal_in"]},
            {"id": "e3736a6d6bf994a8", "type": "ui-base"},
            {"id": "6b3fe996d1ae085f", "type": "mongodb4-client"},
        ]
        owned = hiding.put_address(copy.deepcopy(self.baseline), self.address)
        self.server = FakeNodeRed(copy.deepcopy(self.shared[:2]) + owned + copy.deepcopy(self.shared[2:]))
        self.worker = threading.Thread(
            target=self.server.serve_forever, kwargs={"poll_interval": 0.01}, daemon=True
        )
        self.worker.start()
        self.addCleanup(self.close_server)
        original = subprocess.run

        def baseline_from_existing_repo(args, **kwargs):
            self.assertEqual(kwargs["cwd"], self.root)
            return original(args, **{**kwargs, "cwd": hiding.ROOT})

        git = mock.patch.object(hiding.subprocess, "run", side_effect=baseline_from_existing_repo)
        self.git = git.start()
        self.addCleanup(git.stop)
        self.output = io.StringIO()

    def close_server(self):
        self.server.shutdown()
        self.worker.join()
        self.server.server_close()

    def deploy(self, **kwargs):
        with contextlib.redirect_stdout(self.output):
            hiding.deploy(self.root, self.server.url, **kwargs)

    def backups(self):
        return sorted((self.root / ".local/backups").glob("hiding-*.json"))

    def test_sync_embeds_both_vue_files_and_rejects_a_missing_file(self):
        result = hiding.index(hiding.sync(self.root))
        self.assertEqual(result["h4_gecko_ui_template"]["format"], self.habitat.read_text())
        self.assertEqual(result["h4_history_template"]["format"], self.history.read_text())
        unchanged = self.flow.read_bytes()
        self.history.unlink()
        with self.assertRaisesRegex(hiding.DeployError, r"Missing Vue file: .*history\.vue"):
            hiding.sync(self.root)
        self.assertEqual(self.flow.read_bytes(), unchanged)

    def test_deploy_only_replaces_owned_nodes_and_records_verified_result(self):
        before = copy.deepcopy(self.server.state)
        self.deploy()
        self.assertEqual(self.server.gets, [("/flows", "v2"), ("/flows", "v2")])
        [(path, headers, post)] = self.server.posts
        self.assertEqual(path, "/flows")
        self.assertEqual(headers["Node-RED-API-Version"], "v2")
        self.assertEqual(headers["Node-RED-Deployment-Type"], "nodes")
        self.assertEqual(post["rev"], "before")
        self.assertEqual(json.dumps(post["flows"][:len(self.shared)]), json.dumps(self.shared))
        want = json.loads(self.flow.read_text())
        deployed = post["flows"][len(self.shared):]
        self.assertEqual(deployed, hiding.put_address(want, self.address))
        self.assertEqual(deployed[1]["path"], self.address)
        self.assertNotIn(self.address, self.flow.read_text())
        [backup] = self.backups()
        self.assertEqual(json.loads(backup.read_text()), before)
        self.assertEqual(backup.stat().st_mode & 0o777, 0o600)
        self.assertEqual(json.loads(self.marker.read_text()), {"rev": "after", "nodes": deployed})
        self.git.assert_called_once()

        self.deploy()
        self.git.assert_called_once()
        self.assertEqual(len(self.server.posts), 2)
        self.assertEqual(len(self.backups()), 2)

    def test_dry_run_reports_node_changes_but_never_posts(self):
        self.deploy(dry_run=True)
        self.assertEqual(len(self.server.gets), 1)
        self.assertFalse(self.server.posts)
        self.assertFalse(self.marker.exists())
        self.assertEqual(len(self.backups()), 1)
        self.assertIn("added: h4_", self.output.getvalue())
        self.assertIn("h4_gecko_command", self.output.getvalue())
        self.assertIn("Dry run: no flows posted.", self.output.getvalue())

    def test_live_drift_checks_template_and_function_whitespace_and_force_removes_orphan(self):
        before = hiding.index(self.server.state["flows"])
        before["h4_gecko_ui_template"]["format"] += "\n"
        before["h4_gecko_command"]["func"] += "\n"
        self.server.state["flows"].append({
            "id": "h4_old_extra", "type": "inject", "z": hiding.TAB
        })
        with self.assertRaisesRegex(hiding.DeployError, "live Hiding changes"):
            self.deploy()
        self.assertFalse(self.server.posts)
        self.assertIn("h4_gecko_ui_template", self.output.getvalue())
        self.assertIn("h4_gecko_command", self.output.getvalue())
        self.assertIn("h4_old_extra", self.output.getvalue())

        self.deploy(force=True)
        self.assertEqual(len(self.server.posts), 1)
        self.assertNotIn("h4_old_extra", hiding.index(self.server.state["flows"]))
        self.assertIn("removed: h4_old_extra", self.output.getvalue())

    def test_positions_are_ignored_only_in_live_guard(self):
        live = hiding.index(self.server.state["flows"])
        live["h4_gecko_command"]["x"] += 15
        live["h4_gecko_command"]["y"] += 15
        self.deploy()
        self.assertEqual(len(self.server.posts), 1)

    def test_conflicting_revision_aborts_immediately(self):
        self.server.reject_revision = True
        before = copy.deepcopy(self.server.state)
        with self.assertRaisesRegex(hiding.DeployError, "HTTP 409"):
            self.deploy()
        self.assertEqual(len(self.server.gets), 1)
        self.assertEqual(len(self.server.posts), 1)
        self.assertEqual(self.server.state, before)
        self.assertFalse(self.marker.exists())
        self.assertEqual(len(self.backups()), 1)

    def test_missing_reference_refuses_even_with_force(self):
        self.server.state["flows"] = [node for node in self.server.state["flows"]
                                      if node["id"] != "6b3fe996d1ae085f"]
        with self.assertRaisesRegex(hiding.DeployError, r"(?s)Missing node references:.*clientNode"):
            self.deploy(force=True)
        self.assertFalse(self.server.posts)

    def test_ref_to_a_live_orphan_about_to_be_removed_also_refuses(self):
        self.server.state["flows"].append({"id": "h4_orphan", "type": "debug", "z": hiding.TAB})
        nodes = json.loads(self.flow.read_text())
        hiding.index(nodes)["h4_hiding_response"]["wires"] = [["h4_orphan"]]
        self.flow.write_text(json.dumps(nodes), encoding="utf-8")
        with self.assertRaisesRegex(hiding.DeployError, r"(?s)Missing node references:.*wires -> h4_orphan"):
            self.deploy(force=True)
        self.assertFalse(self.server.posts)

    def test_missing_esp32_setting_refuses_without_contacting_server(self):
        self.config.write_text("{}", encoding="utf-8")
        with self.assertRaisesRegex(hiding.DeployError, "esp32_ws"):
            self.deploy()
        self.assertFalse(self.server.gets)
        self.assertFalse(self.server.posts)

    def test_different_baseline_ref_is_respected(self):
        with self.assertRaisesRegex(hiding.DeployError, "Cannot read baseline flow"):
            self.deploy(baseline_ref="missing-revision")
        self.assertFalse(self.server.posts)
        self.assertIn("missing-revision", self.git.call_args.args[0][-1])

    def test_readback_rejects_a_modified_shared_node(self):
        self.server.after_post = lambda flows: flows[1].update(func="changed")
        with self.assertRaisesRegex(hiding.DeployError, "Read-back differs.*outside"):
            self.deploy()
        self.assertFalse(self.marker.exists())

    def test_readback_rejects_a_modified_hiding_node(self):
        def replace(flows):
            hiding.index(flows)["h4_gecko_command"]["func"] += "\n"

        self.server.after_post = replace
        with self.assertRaisesRegex(hiding.DeployError, "Read-back differs.*Hiding"):
            self.deploy()
        self.assertFalse(self.marker.exists())


if __name__ == "__main__":
    unittest.main()
