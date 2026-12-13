#!/usr/bin/env python3
"""Synchronize the Habitat Vue template and deploy only the Hiding flow."""
import argparse
from datetime import datetime, timezone
import json
import os
from pathlib import Path
import subprocess
import sys
import tempfile
import urllib.error
import urllib.parse
import urllib.request


ROOT = Path(__file__).resolve().parents[2]
FLOW = Path("project-hiding/flows/hiding.json")
TAB = "17cd93861a9bb2a6"
BASELINE = "43023d4"
PLACEHOLDER = "ws://ESP32_ADDRESS/ws"
TEMPLATE = "h4_gecko_ui_template"
REF_FIELDS = {
    "z", "g", "clientNode", "client", "server", "ui", "page", "group", "theme",
    "links", "wires", "scope", "nodes", "tab", "tls",
}


class DeployError(Exception):
    pass


def index(nodes):
    by_id = {node["id"]: node for node in nodes}
    if len(by_id) != len(nodes):
        raise DeployError("Duplicate Node-RED node ids")
    return by_id


def sync(root):
    path = root / FLOW
    nodes = json.loads(path.read_text(encoding="utf-8"))
    by_id = index(nodes)
    source = path.with_name("habitat.vue")
    if not source.is_file():
        raise DeployError(f"Missing Vue file: {source.relative_to(root)}")
    if by_id.get(TEMPLATE, {}).get("type") != "ui-template":
        raise DeployError(f"Missing ui-template node: {TEMPLATE}")
    by_id[TEMPLATE]["format"] = source.read_bytes().decode("utf-8")
    rendered = json.dumps(nodes, ensure_ascii=False, indent=2) + "\n"
    if path.read_text(encoding="utf-8") != rendered:
        path.write_text(rendered, encoding="utf-8")
    return nodes


def load_address(root):
    path = root / ".local/hiding-deploy.json"
    if not path.is_file():
        raise DeployError("Missing .local/hiding-deploy.json with esp32_ws")
    config = json.loads(path.read_text(encoding="utf-8"))
    value = config.get("esp32_ws") if isinstance(config, dict) else None
    if isinstance(value, str):
        url = urllib.parse.urlsplit(value)
        if url.scheme in {"ws", "wss"} and url.hostname and url.hostname != "esp32_address":
            return value
    raise DeployError("Configure a valid esp32_ws URL in .local/hiding-deploy.json")


def put_address(nodes, address):
    return [
        dict(node, path=address) if node.get("path") == PLACEHOLDER else node
        for node in nodes
    ]


def request_flows(base, payload=None):
    headers = {"Node-RED-API-Version": "v2", "Accept": "application/json"}
    body = None
    if payload is not None:
        headers.update({
            "Node-RED-Deployment-Type": "nodes",
            "Content-Type": "application/json",
        })
        body = json.dumps(payload, ensure_ascii=False).encode("utf-8")
    request = urllib.request.Request(base.rstrip("/") + "/flows", data=body, headers=headers)
    opener = urllib.request.build_opener(urllib.request.ProxyHandler({}))
    try:
        with opener.open(request, timeout=15) as response:
            return json.loads(response.read() or b"null")
    except urllib.error.HTTPError as error:
        if error.code == 409 and payload is not None:
            raise DeployError("HTTP 409: Node-RED revision changed. Deployment aborted.") from error
        raise DeployError(f"Node-RED /flows returned HTTP {error.code}") from error


def read_flows(url):
    state = request_flows(url)
    if (not isinstance(state, dict) or not isinstance(state.get("flows"), list)
            or not isinstance(state.get("rev"), str)):
        raise DeployError("Node-RED /flows did not return the v2 flows and rev")
    index(state["flows"])
    return state


def write_private(path, data):
    path.parent.mkdir(parents=True, exist_ok=True, mode=0o700)
    fd, temporary = tempfile.mkstemp(prefix=f".{path.name}.", dir=path.parent)
    try:
        with os.fdopen(fd, "w", encoding="utf-8") as output:
            json.dump(data, output, ensure_ascii=False, indent=2)
            output.write("\n")
        os.replace(temporary, path)
    finally:
        Path(temporary).unlink(missing_ok=True)


def belongs(node, owned_ids):
    return node["id"] in owned_ids or node.get("z") == TAB


def node_diff(before, after, ignore_position=False):
    def compare(node):
        if ignore_position:
            node = {key: value for key, value in node.items() if key not in {"x", "y"}}
        return json.dumps(node, sort_keys=True)

    old, new = index(before), index(after)
    changed = {
        node_id for node_id in old.keys() & new.keys()
        if compare(old[node_id]) != compare(new[node_id])
    }
    return sorted(new.keys() - old.keys()), sorted(changed), sorted(old.keys() - new.keys())


def print_diff(diff):
    for label, ids in zip(("added", "changed", "removed"), diff):
        print(f"{label}: {', '.join(ids) if ids else '-'}")


def reference_ids(value):
    if isinstance(value, str) and value:
        yield value
    if isinstance(value, list):
        for item in value:
            yield from reference_ids(item)


def check_refs(nodes, available, *, removed=None):
    missing = sorted({
        f"{node['id']}.{field} -> {ref}"
        for node in nodes
        for field in REF_FIELDS
        for ref in reference_ids(node.get(field))
        if ref not in available and (removed is None or ref in removed)
    })
    if missing:
        raise DeployError("Missing node references:\n" + "\n".join(missing))


def previous_nodes(root, marker, baseline_ref, address):
    if marker.exists():
        return json.loads(marker.read_text(encoding="utf-8"))["nodes"], True
    ref = f"{baseline_ref}:{FLOW.as_posix()}"
    baseline = subprocess.run(
        ["git", "show", "--end-of-options", ref], cwd=root, capture_output=True, check=False
    )
    if baseline.returncode:
        raise DeployError(f"Cannot read baseline flow from Git ref {baseline_ref}")
    return put_address(json.loads(baseline.stdout), address), False


def deploy(root, url, *, dry_run=False, force=False, baseline_ref=BASELINE):
    nodes = sync(root)
    address = load_address(root)
    if not any(node.get("path") == PLACEHOLDER for node in nodes):
        raise DeployError("ESP32 WebSocket placeholder is missing from hiding.json")
    wanted = put_address(nodes, address)
    wanted_ids = index(wanted).keys()
    marker = root / ".local/hiding-deployed.json"

    live = read_flows(url)
    stamp = datetime.now(timezone.utc).strftime("%Y%m%dT%H%M%S.%fZ")
    backup = root / f".local/backups/hiding-{stamp}.json"
    write_private(backup, live)
    print(f"Backup: {backup.relative_to(root)}")

    previous, from_marker = previous_nodes(root, marker, baseline_ref, address)
    expected_ids = wanted_ids | index(previous).keys()
    live_owned = [node for node in live["flows"] if belongs(node, expected_ids)]
    drift = node_diff(previous, live_owned, ignore_position=True)
    if any(drift):
        print("Live Hiding nodes differ from the expected baseline:")
        print_diff(drift)
        if not force:
            raise DeployError("Deployment refused due to live Hiding changes; review the backup")

    owned_ids = expected_ids if from_marker else wanted_ids
    shared = [node for node in live["flows"] if not belongs(node, owned_ids)]
    replaced = [node for node in live["flows"] if belongs(node, owned_ids)]
    merged = shared + wanted
    available = index(merged).keys()
    check_refs(wanted, available)
    removed = (owned_ids | index(replaced).keys()) - available
    if removed:
        check_refs(shared, available, removed=removed)
    print_diff(node_diff(replaced, wanted))
    if dry_run:
        print("Dry run: no flows posted.")
        return

    request_flows(url, {"flows": merged, "rev": live["rev"]})
    after = read_flows(url)
    after_owned = [node for node in after["flows"] if belongs(node, owned_ids)]
    after_shared = [node for node in after["flows"] if not belongs(node, owned_ids)]
    if json.dumps(after_shared) != json.dumps(shared):
        raise DeployError("Read-back differs for nodes outside the Hiding tab")
    verification = node_diff(wanted, after_owned)
    if any(verification):
        print_diff(verification)
        raise DeployError("Read-back differs for deployed Hiding nodes")
    write_private(marker, {"rev": after["rev"], "nodes": after_owned})
    print("Verified the Hiding deployment and all other nodes.")


def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__)
    commands = parser.add_subparsers(dest="command", required=True)
    commands.add_parser("sync", help="Embed habitat.vue in hiding.json")
    deployment = commands.add_parser("deploy", help="Replace only Hiding nodes")
    deployment.add_argument("--node-red", required=True, help="Node-RED admin base URL")
    deployment.add_argument("--dry-run", action="store_true")
    deployment.add_argument("--force", action="store_true")
    deployment.add_argument("--baseline-ref", default=BASELINE)
    args = parser.parse_args(argv)
    try:
        if args.command == "sync":
            sync(ROOT)
            print(f"Synchronized the Habitat Vue template in {FLOW}")
        else:
            deploy(ROOT, args.node_red, dry_run=args.dry_run, force=args.force,
                   baseline_ref=args.baseline_ref)
    except (DeployError, OSError, ValueError, KeyError, TypeError) as error:
        print(f"Error: {error}", file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())
