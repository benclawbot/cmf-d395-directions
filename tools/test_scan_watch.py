import asyncio
import unittest
from types import SimpleNamespace as Item
from unittest.mock import AsyncMock
from scan_watch import identifies, report, scan


class ScanTest(unittest.TestCase):
    def test_families(self):
        for name in ["CMF Watch Pro", "D395", "watch pro_1234", "CMF-Watch-Pro"]:
            self.assertTrue(identifies([name]))
        for name in [None, "", "CMF Watch Pro 2", "WATCH PRO II", "D398", "Desk speaker", "Phone Pro"]:
            self.assertFalse(identifies([name]))
    def test_reject_disagreement(self):
        self.assertFalse(identifies(["CMF Watch Pro", "CMF Watch Pro 2"]))
    def test_zero_is_inconclusive(self):
        self.assertEqual(report([])["result"], "no_matching_name")
        self.assertFalse(report([])["hardware_model_verified"])
    def test_adapter_call_and_redaction(self):
        device=Item(name=None)
        adv=Item(local_name="CMF Watch Pro confidential nickname", manufacturer_data={1:b"private"})
        reader=AsyncMock(return_value={"AA:00:00:00:00:12": (device,adv)})
        result=asyncio.run(scan(12,reader))
        reader.assert_awaited_once_with(timeout=12,return_adv=True)
        self.assertEqual(result, {"mode":"scan-only","candidate_count":1,"result":"candidate_seen",
                                  "hardware_model_verified":False,"connected":False})
        for private in ("confidential","AA:00","private","nickname"):
            self.assertNotIn(private,str(result))
    def test_multiple_candidates_not_identified(self):
        self.assertEqual(report([("D395",),("Watch Pro",)])["candidate_count"],2)
        self.assertFalse(report([("D395",),("Watch Pro",)])["hardware_model_verified"])

if __name__ == "__main__":
    unittest.main()
