# IP cam · Software environment

Install the recorder on **Debian 12 (Bookworm), ARM64**, on the ROCK 4C+. The course's Ubuntu instructions are a platform reference. This module uses Python 3.9+ and its standard library, FFmpeg and ffprobe on the Debian host. Node-RED runs separately in Docker. The flow's reference versions are Node-RED 5.0.10, FlowFuse Dashboard 1.37.0 and `node-red-contrib-mongodb4` 3.4.0. [Recorder setup](../../../deploy/README.md) · [Node-RED import](../../../flows/README.md)

On a fresh test ROCK, install the tools and verify that FFmpeg offers the current detection filter.

```sh
sudo apt update
sudo apt install python3 ffmpeg
python3 --version
ffmpeg -version
ffprobe -version
ffmpeg -hide_banner -h filter=convolution
findmnt --mountpoint /mnt/sd5531-data
```

Use an authorized computer on the team LAN with OpenSSH, Python 3.9+ and the release checkout. Verify the SSH host key with the maintainer. Create the ignored `.local/rock-deploy.json`, mode 0600. Substitute the actual values locally.

```json
{
  "rock_ip": "<ROCK_IP>",
  "ssh_user": "<ROCK_USER>",
  "ssh_host_key_alias": "<TRUSTED_HOST_KEY_ALIAS>",
  "rtsp_port": 554,
  "onvif_port": 8899,
  "cameras": [
    {"id": "camera01", "ip": "<CAMERA_01_IP>", "port": 8080, "config": "config.json"},
    {"id": "camera02", "ip": "<CAMERA_02_IP>", "port": 8081, "config": "config-camera02.json"},
    {"id": "camera03", "ip": "<CAMERA_03_IP>", "port": 8082, "config": "config-camera03.json"}
  ]
}
```

On first setup, the installer can prompt for camera01 credentials and write `camera_source.json` and `camera_substream.json` in `~/sd5531/private/` with mode 0600. Each file has `profile` and `uri` keys. Use `camera02_` and `camera03_` prefixes for the other instances. Supply those files explicitly if login details or profiles differ. Otherwise the installer can derive missing files from camera01 by changing the host. Keep credentialed URIs on the ROCK.

| Instance | Config under `~/sd5531/recorder/` | Ring under `/dev/shm/` | ROI under `~/sd5531/` | Output under `/mnt/sd5531-data/` |
| --- | --- | --- | --- | --- |
| camera01 · 8080 | `config.json` | `sd5531-ring` | `roi.json` | `camera/recordings` |
| camera02 · 8081 | `config-camera02.json` | `sd5531-ring-camera02` | `roi-camera02.json` | `camera/camera02/recordings` |
| camera03 · 8082 | `config-camera03.json` | `sd5531-ring-camera03` | `roi-camera03.json` | `camera/camera03/recordings` |

In an approved deployment window, run `python3 project-camera/deploy/gecko_rock.py start` from the release checkout. Use `--camera camera02` to scope recorder operations to one registered instance. The installer still updates the shared camera tab against the whole registered list. It checks the HDD mount, backs up configuration, checks or adjusts time, syncs source by hash and verifies the recorders and flow. Recorder processes need a manual start after a ROCK reboot under the documented setup. [Deployment source](../../../deploy/gecko_rock.py)

For manual import on a test instance, install the two palette packages above, import [`camera-recorder.json`](../../../flows/camera-recorder.json) as a new tab and select the target Dashboard base and theme on the Camera page node. On the shared instance use the existing tab and original node IDs. Set tab variable `CAMERAS` (type JSON) to entries of shape `{"id":"camera01","name":"IP camera 01","base":"http://<ROCK_IP>:8080"}` and corresponding entries for the other instances. An empty base means unconfigured. Verify the MongoDB client can reach host loopback, then deploy the camera tab and open `http://<ROCK_IP>:1880/dashboard/camera`. Browser media also needs access to ports 8080–8082.

**Attach — A5 `images/screens/nodered-editor.png`.** Crop to the camera tab and remove private endpoint and device details.
