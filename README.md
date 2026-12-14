# Lemon Print Station

Phone app for a Lemon Print station. The operator's photo lands in the event's newspaper frame and prints on the suitcase network, with no internet. A trained operator goes from shutter to print in three taps: pick, adjust if needed, print.

The source spec is [`spec/Lemon Print Software.pdf`](spec/Lemon%20Print%20Software.pdf) (Sep 28, 2026, @Alondra). The working copy is [`spec/SPEC.md`](spec/SPEC.md). The map of where each piece of work goes is [`STRUCTURE.md`](STRUCTURE.md).

This repo is the custom-build arrangement. Buying LumaBooth, Simple Booth, Breeze, or Honcho is still an open decision in the spec. The rules in `src/domain` are the checklist either way.

## Run

```bash
cd ~/lemon-print
npm install
npm test
npm run dev
```

The dev server is http://localhost:5175. Harbor Yard uses 5173 and Nate Studio uses 5174.

## Walk the station

1. **Preparar.** Load practice photos, drag the photo box, nudge the printer by 1 mm, and run a test print. A test sheet does not add units.
2. **En el lugar.** Mark camera, printer, and paper. The event does not start until all three are ready.
3. **Modo evento.** Pick a shot, brighter or closer if needed, set copies, print. A second print of the same photo is marked as a reprint and is not billed. Settings are locked. Ending the event asks for a second tap.

Spanish is the default. English is on the setup screen and locks with the rest of the settings.

On this computer, Print opens the browser's print dialog. That adapter is the stand-in for AirPrint on the iPhone. The HP Smart Tank 5100 is not attached here.

## The station (Raspberry Pi)

In the field, a Raspberry Pi in the camera box holds the Canon on USB, serves this app at `http://lemon.local`, and prints straight to the HP. The iPad is only the screen. Each Canon shot lands in the frame by itself. The operator taps **Imprimir** to approve or **Repetir** to turn it down. Setup and parts are in [`station/README.md`](station/README.md).
