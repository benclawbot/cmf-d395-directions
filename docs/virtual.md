# Virtual Bluetooth test

The public [Bumble project](https://github.com/google/bumble) provides an in-memory Bluetooth link. This lab creates both ends locally, sends synthetic direction frames through a project-owned GATT service, and checks the glyphs drawn by the desktop renderer. No system radio, real address, physical watch or vendor BLE message is used.

From the repository root on Windows with Python 3.12 and Node 22+:
```powershell
py -3.12 -m venv .venv-lab
.\.venv-lab\Scripts\python.exe -m pip install -r virtual-ble\requirements.txt
.\.venv-lab\Scripts\python.exe virtual-ble\virtual_gatt.py
```
Use ordinary Python (without `-O`) so the fixture assertions run. Expected rendered examples: left 350 m, straight 210 m, right 78 m and a new left 52 m after reconnection. These prove an application-level contract only. The project's UUIDs are not a CMF receiver and must not be sent to a stock watch.
