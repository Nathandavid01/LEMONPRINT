# Station server (Raspberry Pi)

The Pi rides in the camera box next to the Canon. It does the work the iPad cannot do from a web page:

| Job | How |
| --- | --- |
| Hold the Canon | `gphoto2 --capture-tethered` on USB. The shutter on the camera takes the photo. Each file also stays on the SD card. |
| Get the photo to the iPad | The file lands in `~/lemon-data/shots`. The server tells the app over Server-Sent Events. The app drops it in the frame. |
| Print with no dialog | The app draws the sheet at 300 dpi and posts it. The server wraps it in a PDF of the exact page size and sends it to CUPS with `print-scaling=none`. |
| Serve the app | `dist/` at `http://lemon.local`. No internet at any step. |

The iPad is only the screen. Open `http://lemon.local` in Safari, then Share → Add to Home Screen. Turn on Guided Access to keep operators inside the app.

## Kit, per station

- Raspberry Pi 5 (4 GB is plenty) with a case and a 32 GB microSD card
- USB cable from the Pi to the Canon (USB Mini-B for the T6, USB-C for the R100)
- Power from the suitcase battery: a USB-C PD output that gives 5 V at 3 A or more
- The TP-Link Roam 7 and the HP Smart Tank 5100 already in the suitcase

## First setup

1. Flash Raspberry Pi OS Lite (64-bit) with Raspberry Pi Imager. In the Imager settings, set the hostname to `lemon`, a user, and the suitcase router's Wi-Fi.
2. On the Pi: `git clone` this repo, then `bash station/install.sh`.
3. Turn on the HP on the router's 2.4 GHz band, then `bash station/add-printer.sh`.
4. Reboot. Open `http://lemon.local` on the iPad.

Every station can be called `lemon`, because each suitcase is its own network. If the iPad ever cannot find `lemon.local`, reserve an address for the Pi in the router (for example 192.168.0.50) and open that instead.

## Camera settings

- Image quality: JPEG only, size M or S1. Large files slow the iPad and RAW files are ignored.
- Auto power off: disable. A sleeping camera drops off USB. The server reconnects when it wakes, but the shot in between is lost.
- The camera check on the venue screen turns green by itself when gphoto2 holds the camera.

## Try it on a laptop

No camera or printer needed. Fake ones are fine.

```bash
npm run build
PORT=8787 CAMERA=off DATA_DIR=/tmp/lemon node station/server.mjs
# another terminal
npm run dev          # http://localhost:5175 talks to the server through the Vite proxy
cp some-photo.jpg /tmp/lemon/shots/test-1.jpg   # the photo appears in the frame
```

Without CUPS on the laptop, Print shows "Could not print" with the reason. That is the error path working.

## Logs

`journalctl -u lemon-station -f` shows each shot, each print job, and camera link and loss.
