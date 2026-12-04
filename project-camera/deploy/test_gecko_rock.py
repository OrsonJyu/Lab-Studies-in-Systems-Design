"""python3 -m unittest project-camera/deploy/test_gecko_rock.py"""
import json, sys, unittest
from pathlib import Path
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parent))
import gecko_rock


class MergedConfigTests(unittest.TestCase):
    cfg = {'rock_ip': '10.0.0.5'}

    def test_forces_disk_and_address_keeps_tuning(self):
        current = {'output_dir': '~/sd5531/events', 'pre_roll_s': 3.0,
                   'motion': {'enabled': True, 'trigger': 'change', 'pixel_threshold': 20},
                   'web': {'bind': '10.0.0.9', 'port': 9000}, 'segment_seconds': 2}
        new = gecko_rock.merged_config(current, self.cfg)
        self.assertEqual(new['output_dir'], gecko_rock.RECORDINGS)
        self.assertEqual(new['web'], {'bind': '10.0.0.5', 'port': 8080})
        self.assertEqual(new['motion']['trigger'], 'change')       # deliberate choice kept
        self.assertEqual(new['motion']['pixel_threshold'], 20)
        self.assertFalse(new['motion']['size_filter'])             # missing key filled
        self.assertEqual(new['pre_roll_s'], 3.0)
        self.assertEqual(new['segment_seconds'], 2)                # unknown keys kept
        self.assertEqual(current['web']['bind'], '10.0.0.9')       # input not modified

    def test_empty_config_gets_gecko_defaults(self):
        new = gecko_rock.merged_config({}, self.cfg)
        self.assertEqual(new['motion']['trigger'], 'gecko')
        self.assertEqual(new['still_s'], 5.0)
        self.assertEqual(gecko_rock.merged_config(new, self.cfg), new)   # second run: no change


class CameraConsoleTests(unittest.TestCase):
    def test_wanted_flow_configures_only_first_camera(self):
        base = 'http://127.0.0.1:18082'
        flow = gecko_rock.wanted_flow({'base': base})
        tab = next(n for n in flow if n['id'] == gecko_rock.TAB)
        setting = next(e for e in tab['env'] if e['name'] == 'CAMERAS')
        self.assertEqual(setting['type'], 'json')
        self.assertEqual([(c['id'], c['base']) for c in json.loads(setting['value'])],
                         [('camera01', base), ('camera02', ''), ('camera03', '')])

    def test_database_counts_are_for_camera01(self):
        context = {'camera_camera01_synced': {'event': 'v3:record', 'unsynced': None},
                   'camera_camera01_live_written': 4, 'camera_camera02_live_written': 10}
        with patch.object(gecko_rock, 'flow_context', return_value=context):
            self.assertEqual(gecko_rock.database_counts({}), (1, 4))


if __name__ == '__main__':
    unittest.main()
