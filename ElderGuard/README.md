# ElderGuard | Fall detection for older adults
A single-person computer vision project for classroom demonstration. Never depend on this for emergency monitoring. No emergency service is contacted. Do not stage a fall.

## Run locally
1. Download or clone the Portfolio repository and enter the ElderGuard directory. Install Python 3.10 or newer and use desktop Chrome or Edge. No pip install, account, GPU or external AI service is required.
2. Windows users can double-click Start-Windows.bat. Otherwise open a terminal in the extracted ElderGuard folder and run python3 server.py (on Windows, py -3 server.py).
3. Open http://127.0.0.1:8765 if it does not launch automatically. Keep the terminal and browser tab active. Do not open index.html directly.
4. Click Simulate fall. Select I'm safe to log a cancellation. Repeat and wait 10 seconds to see an open event, then acknowledge it and export CSV. This simulation injects motion features to test the decision rule without running the camera model.
5. For camera or video, run `python3 setup_model.py` (Windows: `py -3 setup_model.py`) once with internet access. This downloads about 25 MB of pinned MediaPipe files and verifies SHA-256 checksums. Reload the page. Start camera and allow access. Stand upright in good light with shoulders and hips visible. Use a fixed side view with room in the frame below the person. Or open a consented local video in a browser-supported format. The green lines are estimated landmarks. Stop releases the camera. Ctrl+C stops the server.

## Alert delivery
The log and acknowledgement controls are on this computer only. Camera alerts and manual SOS can send one email to a configured recipient. Demo and video events never email. Manual SOS is active even during a demo. Spoken prompts depend on browser voices. The response is via buttons, not speech recognition.

Optional email setup in PowerShell before launch (use a private test mailbox and a consenting recipient). SMTP must support implicit TLS. Do not store credentials in the project.

    $env:EG_HOST="your SMTP server"
    $env:EG_USER="sender@example.com"
    $env:EG_PASSWORD=[System.Net.NetworkCredential]::new("",(Read-Host "App password" -AsSecureString)).Password
    $env:EG_TO="recipient@example.com"
    $env:EG_ROOM="Living room"
    py -3 server.py

EG_PORT defaults to 465. Close the shell afterward. Run an agreed SOS test and verify receipt separately. SMTP accepted means server acceptance only. No retries, delivery guarantee or automatic escalation. Failed email remains in the local log.

## Privacy and troubleshooting
The browser processes frames locally. SQLite stores incident metadata in events.sqlite3 beside server.py, without encryption. Exported timestamps use UTC. Protect the folder and CSV. With the server stopped, removing the database clears its history. Do not expose this unauthenticated service to a network.
If unavailable, check browser camera permission, close other camera apps and confirm port 8765 is free. Keep vendor/ intact. Try WebM if MP4 playback fails. A hidden tab, sleep, browser crash or disconnected camera can interrupt detection and delay alerts.

## How it works

MediaPipe estimates shoulder and hip positions locally. A rule checks for a rapid drop followed by sustained torso tilt. The ten-second check-in helps the user cancel a false alarm. [Read the design and limitations](Project_Report.md).

Run `node test.mjs` with Node.js 18+ for seven checks on synthetic inputs. These checks do not establish clinical accuracy.
