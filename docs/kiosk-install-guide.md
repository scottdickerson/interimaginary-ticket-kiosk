# Kiosk install guide (Windows 10 or 11)

How to put the ticket kiosk on a PC and lock the PC down so visitors only ever see the kiosk screen.

The kiosk is two programs:

| Program | What it does | How it starts |
|---|---|---|
| **Ticket Kiosk** (Electron app) | Shows the kiosk screen fullscreen | Windows starts it when the kiosk account signs in |
| **Ticket API** (`node server.js`) | Talks to the Arduino and the ticket printer on port 3002 | A scheduled task starts it at boot, under the admin account |

The API is not inside the Electron app because its `serialport` native module does not build against Electron.

> **Not yet proven on Windows 10.** The app build and the scripts were checked on a Mac only. On Windows 10, step 5 is the one to watch: Windows must accept the empty Start layout the script sends. If it reports an error there, see [Troubleshooting](#troubleshooting).

## 1. Check the PC

Open PowerShell and run:

```powershell
Get-ComputerInfo | select WindowsProductName, WindowsVersion, OsBuildNumber
```

| Need | Why |
|---|---|
| Windows 10 **Pro, Enterprise or Education**, or Windows 11 | Windows 10 Home cannot lock a PC down to a desktop app |
| Windows 10 version **1809 or later** | Auto-launch and the automatic kiosk account arrived in 1809 |

You also need on the PC:

- An administrator account (called `admin` below).
- [Node.js](https://nodejs.org/) and this repository, with `npm install` run in it, for the Ticket API. The scheduled task expects the repository at `C:\Users\admin\Documents\GitHub\interimaginary-ticket-kiosk` and Node at `C:\Program Files\nodejs\node.exe`.
- [PsExec](https://learn.microsoft.com/sysinternals/downloads/psexec) from Microsoft Sysinternals, for step 5.

## 2. Build the app

On any computer with this repository (Mac or Windows):

```bash
npm install
```

```bash
npm run dist:win
```

This writes `dist/win-unpacked/` (the app folder) and `dist/Ticket Kiosk-<version>-win.zip` (the same folder, zipped for copying).

Settings such as `REACT_APP_SHOW_DIAGNOSTICS` in `.env` are built into the app. Change `.env` before building, not afterwards.

## 3. Copy the app to the PC

Copy the contents of `dist/win-unpacked` (or unzip the zip) to:

```
C:\Program Files\Ticket Kiosk
```

`C:\Program Files\Ticket Kiosk\Ticket Kiosk.exe` must exist afterwards. To use another folder, pass `-AppPath` to the script in step 5.

## 4. Set up the scheduled tasks

Open Task Scheduler as `admin`.

| Task (file in this repository) | Do this |
|---|---|
| `ticket node server.xml` | Keep it, or import it if it is missing. It starts `node server.js` at boot. |
| `Startup UI Server.xml` | Disable it. The Electron app replaces it. |
| `Scheduled Task to Start Gate Monitor Browser.xml` | Disable it. The Electron app replaces it. |

Then test the API before locking anything down: restart the PC, sign in as `admin`, and open <http://localhost:3002/printer-status>. It should show `{ "printerOk": true }`. Double-click `C:\Program Files\Ticket Kiosk\Ticket Kiosk.exe` to check the kiosk screen appears and prints a ticket. Press Alt+F4 to close it.

## 5. Lock the PC down

1. Open a Command Prompt as administrator and run:

   ```
   PsExec.exe -i -s powershell.exe
   ```

   A new PowerShell window opens, running as the SYSTEM account. The script needs that; an ordinary administrator window is refused.

2. In that new window, run:

   ```powershell
   powershell -ExecutionPolicy Bypass -File C:\Users\admin\Documents\GitHub\interimaginary-ticket-kiosk\scripts\setup-kiosk.ps1 -NoUpdates
   ```

   | Option | Use it when |
   |---|---|
   | `-NoUpdates` | Windows 10. It has had no updates since October 2025 unless the PC has Extended Security Updates. Keep the PC off the internet if you can. |
   | (no `-NoUpdates`) | Windows 11. Updates install and the PC restarts nightly at 3 AM. `-UpdateHour 4` changes the hour. |
   | `-AppPath "D:\...\Ticket Kiosk.exe"` | The app is not in `C:\Program Files\Ticket Kiosk`. |

3. Restart the PC. Windows creates a kiosk account, signs into it by itself, and starts the app.

The comment at the top of [`scripts/setup-kiosk.ps1`](../scripts/setup-kiosk.ps1) lists every Windows setting the script changes.

## 6. Turn off popups in the kiosk account

The kiosk account exists only after the restart in step 5.

1. On the kiosk screen, press Ctrl+Alt+Del and choose **Sign out**.
2. Sign in as `admin`.
3. Open PowerShell as administrator and run:

   ```powershell
   powershell -ExecutionPolicy Bypass -File C:\Users\admin\Documents\GitHub\interimaginary-ticket-kiosk\scripts\kiosk-user-settings.ps1
   ```

   If it says the kiosk account's folder was not found, run `dir C:\Users`, find the kiosk folder (normally `kioskUser0`), and add `-ProfilePath C:\Users\<that folder>`.

4. Restart the PC.

## 7. Check it works

After the restart, without touching the PC:

- The kiosk screen appears by itself, fullscreen, with no taskbar.
- Pulling a ticket prints one.
- Pressing the ticket machine's **Test** button switches the kiosk to the on-screen QR code; **Reset** switches it back.
- Swiping in from the screen edges does nothing.

## Day to day

| Task | How |
|---|---|
| **Get out of the kiosk** | Ctrl+Alt+Del, **Sign out**, then sign in as `admin`. |
| **Get back into the kiosk** | Restart the PC. |
| **App closed, screen shows an empty Start menu** (Windows 10) | Restart the PC. Windows does not restart the app by itself. |
| **Install a new version of the app** | Sign out of the kiosk, sign in as `admin`, replace the contents of `C:\Program Files\Ticket Kiosk` with the new `dist/win-unpacked`, restart. |
| **Change the Ticket API** (`server.js`, ticket links) | Sign in as `admin`, update the repository, restart. |

## Remove the lockdown

Open the SYSTEM PowerShell window as in step 5, then run:

```powershell
powershell -ExecutionPolicy Bypass -File C:\Users\admin\Documents\GitHub\interimaginary-ticket-kiosk\scripts\remove-kiosk.ps1
```

Restart. The PC then boots to the normal sign-in screen. Power settings stay as the script set them, and the removed Xbox Game Bar app is not reinstalled.

## Troubleshooting

| Symptom | Likely cause and fix |
|---|---|
| `Run this as SYSTEM` | The script was run from an ordinary admin window. Use the window PsExec opens (step 5). |
| `App not found at ...` | The app is not at `C:\Program Files\Ticket Kiosk\Ticket Kiosk.exe`. Redo step 3 or pass `-AppPath`. |
| `-Mode Kiosk needs Windows 11` | Leave off `-Mode`; Windows 10 supports only the default mode. |
| The script fails at `Set-CimInstance` on Windows 10 | Windows rejected the kiosk configuration. This is the unproven part: note the exact error text, and check the edition and version from step 1. |
| Kiosk screen appears but no ticket prints | The Ticket API may not be running. Sign in as `admin` and open <http://localhost:3002/>. If it does not load, check the `ticket node server` task and that the Arduino is plugged in. The [README](../README.md#ticket-printer-debug-urls) lists the debug pages. |
| "This app has been blocked" popups in the kiosk account | Another program is trying to start in the kiosk account. Disable its startup entry or scheduled task; the old Chrome task is the usual one. |
| Windows Security notifications still appear | Tamper Protection blocked that setting. The script's warning explains how to set it. |
