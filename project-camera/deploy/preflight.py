"""Read-only checks for the three-camera demo. Run with Python 3 on the lab LAN."""

import http.client
import json
import math
import socket
import time


ROCK = "192.168.1.161"
NODE_RED_PORT = 1880
CAMERAS = ("camera01", "camera02", "camera03")
TIMEOUT_S = 5
LIVE_SAMPLE_S = 3
MIN_DISK_BYTES = 500 * 2**20  # Recorder's default minimum for saving a clip.


def get(path, *, json_body=False):
    connection = http.client.HTTPConnection(ROCK, NODE_RED_PORT, timeout=TIMEOUT_S)
    try:
        connection.request("GET", path)
        with connection.getresponse() as response:
            if response.status != 200:
                return {}, f"HTTP {response.status}"
            if not json_body:
                return {}, None
            data = json.load(response)
            if not isinstance(data, dict):
                return {}, "expected a JSON object"
            return data, None
    except (OSError, http.client.HTTPException, ValueError) as error:
        return {}, str(error)
    finally:
        connection.close()


def object_field(data, key):
    value = data.get(key)
    return value if isinstance(value, dict) else {}


def is_number(value):
    return type(value) in (int, float) and math.isfinite(value)


def camera_checks(camera):
    status, error = get(f"/camera-api/{camera}/status", json_body=True)
    recorder = object_field(status, "recorder")
    board_time, recorder_time = status.get("board_time"), recorder.get("t")
    age = board_time - recorder_time if all(map(is_number, (board_time, recorder_time))) else None
    fresh = age is not None and 0 <= age < 5
    detail = f"{age:.3f} s old (expected 0 to <5 s)" if age is not None else "timestamps unavailable"
    yield f"{camera} recorder status", fresh, error or detail

    for field, expected in (("segmenter_alive", True), ("detector_alive", True), ("trigger", "gecko")):
        value = recorder.get(field)
        matches = value is True if expected is True else value == expected
        detail = f"{value!r}" if value is not None else "unavailable"
        if not fresh and value is not None:
            detail += " (stale status)"
        yield f"{camera} {field}", fresh and matches, error or detail


def collect_checks():
    _, console_error = get("/dashboard/camera")
    try:
        with socket.create_connection((ROCK, 22), timeout=TIMEOUT_S):
            pass
        yield "ROCK reachable", True, "SSH port 22 reachable"
    except OSError as error:
        yield "ROCK reachable", console_error is None, "console reached" if console_error is None else str(error)
    yield "Node-RED console", console_error is None, console_error or "HTTP 200"

    system, error = get("/camera-api/system", json_body=True)
    temp = system.get("temp_c")
    if is_number(temp):
        yield "CPU temperature", temp < 85, f"{temp:g} °C (limit <85 °C)"
    else:
        yield "CPU temperature", False, error or "temperature unavailable"

    counters = {}
    for camera in CAMERAS:
        yield from camera_checks(camera)
        summary, error = get(f"/camera-api/{camera}/summary", json_body=True)
        free = object_field(summary, "disk").get("free_bytes")
        if type(free) is int and free >= 0:
            detail = f"{free / 2**30:,.1f} GiB ({free:,} bytes, minimum 500 MiB)"
            yield f"{camera} disk free", free >= MIN_DISK_BYTES, detail
        else:
            yield f"{camera} disk free", False, error or "free space unavailable"
        database = object_field(summary, "database")
        if "live_written" in database:
            counters[camera] = database["live_written"]
        else:
            yield f"{camera} camera_live write", None, "summary unavailable" if error else "counter not exposed"

    # A positive count can be old. An increase confirms a write during this run.
    if counters:
        time.sleep(LIVE_SAMPLE_S)
    for camera, before in counters.items():
        summary, error = get(f"/camera-api/{camera}/summary", json_body=True)
        after = object_field(summary, "database").get("live_written")
        valid = type(before) is int and type(after) is int and before >= 0 and after >= 0
        detail = f"acknowledged writes {before} -> {after}" if valid else "counter unavailable or invalid"
        yield f"{camera} camera_live write", valid and after > before, error or detail


def main():
    checks = list(collect_checks())
    print(f"ROCK camera demo preflight ({ROCK}:{NODE_RED_PORT})")
    print(f"{'CHECK':<28}  {'RESULT':<6}  DETAILS")
    for name, passed, detail in checks:
        result = "N/A" if passed is None else "PASS" if passed else "FAIL"
        print(f"{name:<28}  {result:<6}  {detail}")
    return int(any(passed is False for _, passed, _ in checks))


if __name__ == "__main__":
    raise SystemExit(main())
