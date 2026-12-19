"""Check for a watch-like BLE advertisement. No connections, reads, or writes."""
import argparse
import asyncio
import json
import logging
import re
import sys


def identifies(names):
    # Deliberately conservative: names are hints, never a hardware identifier.
    text = " ".join(str(n or "").lower().replace("_", " ") for n in names)
    if re.search(r"\bd39[68]\b|watch[\s_-]*pro[\s_-]*(?:2|ii|3)\b", text):
        return False
    return bool(re.search(r"\bd395\b|\bcmf[ _-]*watch[ _-]*pro\b|\bwatch[ _-]*pro\b", text))


def report(names_seen):
    # Return only counts/status. No raw name, address, manufacturer bytes or RSSI.
    count = sum(1 for names in names_seen if identifies(names))
    return {"mode": "scan-only", "candidate_count": count,
            "result": "candidate_seen" if count else "no_matching_name",
            "hardware_model_verified": False, "connected": False}


async def scan(seconds, discover=None):
    if discover is None:
        from bleak import BleakScanner
        discover = BleakScanner.discover
    rows = await discover(timeout=seconds, return_adv=True)
    return report((getattr(device, "name", None), getattr(adv, "local_name", None))
                  for device, adv in rows.values())


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--seconds", type=int, default=15, choices=range(3, 61),
                        metavar="3-60", help="scan duration (default 15 seconds)")
    parser.add_argument("--demo", action="store_true", help="synthetic fixture; no radio needed")
    args = parser.parse_args()
    logging.disable(logging.CRITICAL)
    try:
        if args.demo:
            data = report([("CMF Watch Pro", None), ("CMF Watch Pro 2", None)])
            data["mode"] = "fixture-only"
        else:
            data = asyncio.run(scan(args.seconds))
    except ModuleNotFoundError:
        print("Bluetooth dependency is missing. Install requirements.txt from the repository.", file=sys.stderr)
        return 2
    except KeyboardInterrupt:
        print("Scan cancelled.", file=sys.stderr)
        return 130
    except Exception:
        # Driver exceptions sometimes embed identifiers. Do not dump them to a shared report.
        print("Scan could not run. Check Windows Bluetooth, adapter access and permissions.", file=sys.stderr)
        return 2
    print(json.dumps(data, indent=2))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
