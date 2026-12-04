"""python3 -m unittest project-camera/deploy/test_gecko_rock.py"""
import sys, unittest
from pathlib import Path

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


if __name__ == '__main__':
    unittest.main()
