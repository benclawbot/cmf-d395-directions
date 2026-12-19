![Vela: a full-screen turn arrow and distance](docs/hero.svg)

# CMF Watch Pro D395 · Directions lab

A left, straight or right arrow and the distance to the next turn. **Try the screen on a computer today.** The optional Bluetooth check only listens for watch advertisements. **No directions are delivered to a physical watch**, no launcher entry is installed, and this project contains no stock or modified firmware. Keep your watch paired to your phone.

### First: see the arrows (Windows, no Bluetooth required)
1. Install [Node.js 22 or newer](https://nodejs.org/en/download). On GitHub, choose **Code → Download ZIP**, extract it, then open the extracted folder. Or clone this repository.
2. Double-click **Start Directions.cmd**. Alternatively, in PowerShell inside the project folder run:
   ```powershell
   node desktop/bridge.mjs
   ```
3. Open the **Computer display** and **Sender** links printed in the terminal in two browser tabs. Select **Start sender**. Set **320** and choose **Left**, then send **Right / 45**. Watch the other tab. It should show the turn and metres, and stop showing an old arrow after 12 seconds without a new cue.
4. Press Ctrl+C to stop. The temporary code is local; don't post it. No account or npm install. This is a simulator, not a watch test.

### Then: check whether Windows sees a watch advertisement
Use Windows 11 (build 22000 or newer), Bluetooth LE, and [Python 3.11+](https://www.python.org/downloads/windows/) with the `py` launcher. Open PowerShell in the extracted folder. **No administrator mode or re-pairing needed.**
```powershell
py -3 -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe tools\scan_watch.py --seconds 20
```
- **candidate_seen:** Windows saw one or more names consistent with the watch. This does not authenticate the model, establish a GATT connection, or prove a navigation receiver exists.
- **no_matching_name:** inconclusive. Wake the watch, keep it nearby and retry once. Already-connected watches may not advertise a matching name. No need to disable the phone's Bluetooth or unpair. Names differing from `Watch Pro`/`D395` can be missed.
- **Scan could not run:** enable Windows Bluetooth, check the adapter/permissions and try again. No adapter? Run `py -3 tools\scan_watch.py --demo` to check only the reporting path, with no dependencies.
- To share a result, copy the short JSON only. It contains no Bluetooth address, device name, serial number, location or manufacturer data. No BLE connection, service query, characteristic read/write, pairing, firmware operation or file upload occurs. The OS may issue normal advertisement scan requests.

### Other experiments (separate paths)
| Folder | What it does | What it does **not** do |
| --- | --- | --- |
| [desktop](desktop/) | Displays the original host-only 410 × 502 renderer. Manual cues, or optional cue sheet/GPS in the sender. [Guide](docs/desktop.md). | Not the stock watch OS or a navigation service. |
| [android](android/) | Optional Android Studio source: filters an ongoing Google Maps notification **on the phone** with permission. Sends just turn + distance over USB localhost to the desktop. [Setup and privacy](docs/android.md). | Does not post notification alerts or transmit to a watch; no APK bundled. |
| [virtual-ble](virtual-ble/) | Runs a [Bumble](https://github.com/google/bumble) link between two **virtual** controllers, end-to-end to the same display renderer. [Run it](docs/virtual.md). | Uses a project-defined service, not a CMF service; never opens a Bluetooth radio. |
| [tools](tools/) | Scans normal advertisements via [BleakScanner](https://bleak.readthedocs.io/en/stable/api/scanner.html). | Not a protocol probe or firmware updater. |

### Why not port the Watch Pro 2 commands?
The [Pro 2 reference](https://github.com/joshuapassos/CMF-Watch-Pro-2-BLE-Protocol) documents a different model, not a contract for the D395. We don't send those commands to a first-generation watch. A matching advertised name or even a similar service list wouldn't prove a custom-app receiver. The [community D395 app interface](https://cmf.arnv.dev/devices/cmf-watch-pro/apps/) does not establish a supported phone-to-app channel for the installed stock OS. The missing link is **an authorized D395 receiver and launcher on actual hardware**. The virtual service and local mailbox aren't substitutes.

### Tests & credits
```powershell
py -3 -m unittest discover -s tools -p "test_*.py" -v
node --test desktop/tests/test.mjs
node --experimental-vm-modules desktop/tests/ui.mjs
```
No watch is required. See [test coverage and remaining gaps](docs/verification.md). This is a development prototype, not a safety-critical navigation aid. No Nothing/CMF affiliation. Original app interface notice retained in [desktop/LICENSE](desktop/LICENSE); other project sources and new artwork under [MIT](LICENSE). Upstream links are references, not bundled proprietary code.
