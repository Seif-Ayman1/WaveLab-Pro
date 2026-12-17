# WaveLab Pro

Can one ESP32 distinguish walking from standing still? We recorded signal strength (RSSI) and channel state information (CSI) from the same Wi-Fi packets and tested two classifiers on the same five-second windows.

[Download the project video in Arabic (MP4, 7 min)](https://raw.githubusercontent.com/Seif-Ayman1/WaveLab-Pro/main/Docs/WaveLab-Pro-Final-AR.mp4) · [Read the report (PDF)](Docs/WaveLab-Pro-Report.pdf) · [Download the slides (PowerPoint)](Docs/WaveLab-Pro.pptx) · [Inspect all 24 predictions](Results/Predictions.csv) · [دليل التشغيل بالعربي](Docs/Start-AR.md)

![WaveLab Pro dashboard with the room, RSSI trace and CSI heatmap](Source/Documentation/home.png)

## Try the recorded experiment

1. Download the repository as a ZIP and extract it, or clone it.
2. Open **Live-3D.html** in desktop Chrome or Edge. On Windows, you can also run **START-PRO.bat**. Replay works offline without a board or a build step.
3. Watch the introduction and guided tour, or press **Esc** to skip to the dashboard. In the Arabic interface, **تسجيل** means replay and **مباشر** means live.
4. Switch between RSSI and CSI below the room. The selected model controls the avatar and lighting. The avatar illustrates an activity decision. Its position does not indicate where the person stood.

[ESP32-3D.html](ESP32-3D.html) opens a rotatable model of the board. [Decision-Lab.html](Decision-Lab.html) lets you vary the probability of walking and the cost of each error. Download these pages before opening them.

## What we measured

| Model | Correct windows | False alarms | Missed walks | Accuracy |
| :-- | --: | --: | --: | --: |
| RSSI | 22 / 24 | 1 | 1 | 91.7% |
| CSI | 23 / 24 | 0 | 1 | 95.8% |

Each of three rounds included 20 seconds of standing still and 20 seconds of walking. We trained on two full rounds and tested on the third, rotating the test round. Both models detected 11 of 12 walking windows, but missed different windows. CSI avoided one false alarm. These scores describe **one recording in one room**. Test again after moving the equipment or changing rooms.

The [recording](Results/WaveLab-Pro-1797365646406.json) contains 600 numeric rows. Each row holds board time in milliseconds, RSSI in dBm, the Wi-Fi channel and 50 subcarrier magnitudes. The [classifier](Source/web/analysis.js) measures standard deviation, range, mean absolute change and drift. For CSI it normalizes each packet by its mean magnitude and averages the features across subcarriers. Each classifier selects the nearer class centroid using feature scales learned from its training rounds.

## Run a live experiment

Use a classic ESP32 development board, a USB data cable, a 2.4 GHz router you control and a computer with a Web Serial capable browser. The tested board uses a CP2102 USB bridge. The router needs to answer ping requests.

1. If the board already runs WaveLab Pro, skip flashing. For a new board, install PlatformIO Core and run the commands below. Uploading replaces the current board program.
2. Fix the router and ESP32 in place. Close any serial monitor. Open the dashboard and choose **توصيل ESP32**. Enter your network details locally and select the board's USB port.
3. In a new room, clear the saved model option. Wait for **مباشر**, select **تدريب ومقارنة** and follow the prompts for three rounds. Keep other people away from the test area.
4. Select **حفظ التجربة** to export a new recording. Keep personal recordings outside this repository. Use **فتح تسجيل** to load one locally.

```sh
cd Source/firmware
pio run
pio run --target upload
```

![Interactive 3D reconstruction of the team's ESP32](Source/Documentation/Opening.png)

## Rebuild and verify

Run the following from the repository root with Node.js. The build checks the 600 recorded rows, recomputes 48 held-out predictions and verifies both confusion matrices before regenerating the self-contained dashboard.

```sh
node Source/build.cjs
```

Edit the [web sources](Source/web) and [ESP32 firmware](Source/firmware/src/main.cpp) directly. The browser bundle includes [Three.js under its MIT license](Source/web/LICENSE). The firmware accepts Wi-Fi credentials over the local USB connection at runtime. The bundled recording does not contain an SSID or password.
