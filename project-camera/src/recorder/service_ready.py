"""Check real disk and network readiness before starting a user service."""
import json
import os
import socket
import subprocess
import sys
from pathlib import Path
from urllib.parse import urlsplit

import webview

DISK = Path('/mnt/sd5531-data')


def check_recording(cfg):
    output = Path(cfg['output_dir']).resolve()
    if subprocess.run(['/usr/bin/mountpoint', '-q', str(DISK)]).returncode:
        raise RuntimeError('waiting for the recording disk to mount')
    if DISK not in output.parents or not output.is_dir() or not os.access(output, os.W_OK):
        raise RuntimeError('recording directory must already exist and be writable on the recording disk')
    try:
        uri = urlsplit(json.loads(Path(cfg['source_config']).read_text())['uri'])
        if uri.scheme != 'rtsp' or not uri.hostname:
            raise ValueError
        endpoint = (uri.hostname, uri.port or 554)
    except (OSError, KeyError, ValueError, TypeError) as error:
        raise RuntimeError('cannot read the RTSP endpoint from the private source configuration') from error
    try:
        with socket.create_connection(endpoint, timeout=3):
            pass
    except OSError as error:
        raise RuntimeError('waiting for the camera RTSP port') from error


def check_webview(cfg):
    binds = cfg['web']['bind']
    primary = binds if isinstance(binds, str) else binds[0]
    try:
        with socket.socket() as probe:
            probe.bind((primary, 0))
    except OSError as error:
        raise RuntimeError('waiting for the primary web address') from error


def main(service, config):
    try:
        cfg = webview.load_config(config)
    except (OSError, ValueError, TypeError):
        sys.exit('cannot load the service configuration')
    try:
        {'recorder': check_recording, 'webview': check_webview}[service](cfg)
    except RuntimeError as error:
        sys.exit(str(error))


if __name__ == '__main__':
    main(*sys.argv[1:])
