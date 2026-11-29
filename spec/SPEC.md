# Lemon Print Station — working spec

Source: [Lemon Print Software.pdf](Lemon%20Print%20Software.pdf), Sep 28, 2026, @Alondra. This file is the copy the code follows. If the PDF and this file disagree, the PDF wins and this file should be corrected.

Where each rule lives in the repo is [STRUCTURE.md](../STRUCTURE.md).

The look of the station follows [Lemon Print Branding v1.pdf](Lemon%20Print%20Branding%20v1.pdf). Cream `#FBF0E3` and mustard `#B37600` are the primaries. Charcoal `#40403E` is the ink in the wordmark. The header uses the circular seal, because the wood-type wordmark is for places with room to breathe. Anton is for short headlines. IM Fell English is the newspaper masthead. Both fonts are stored in the app so an event still has them with no internet.

## What it is

A phone app that places the operator's chosen photo into the event's newspaper frame and prints it on the station's own local network. No internet. Three taps instead of eleven steps.

Today one print takes 11 steps, and 7 of them exist only to get a photo into Canva. A station does about 60–65 newspapers an hour. The biggest event so far, 300 prints, took 3.5 hours. Printing itself is fast: about 5 seconds for the photo onto a pre-printed page, 40–50 seconds for a full page. Canva is the only piece that needs internet, so it is the piece to remove.

Design stays in Canva. The app loads the blank page once per event.

## Goals

| Goal | Target |
| --- | --- |
| Offline | Every step from capture to print works with no internet. Only add-ons wait for a connection. |
| Speed | Keep 60–65 newspapers an hour per station. Pricing is $300/hour, so more output is not the goal. Fewer steps, and no internet risk, per print. |
| Taps | 3 per print: pick photo, adjust if needed, print. |
| Devices | iPhone, iPad, or Android. No laptop at the station. |
| Stations | 3–4 stations, each with its own printer. Two can run side by side. |
| Handoff | An operator who shadowed one event can run a station alone. |
| Cost | Low per-station cost. No per-event fee that eats the $5+ per unit margin. |

## Operator workflow

Before the event, at home, with internet:

1. Design the newspaper in Canva and pre-print the pages in black and white, photo spot left blank.
2. Export the blank design as a PNG or PDF and load it as a new event.
3. Drag and resize a box over the photo spot.
4. Print one test sheet on a pre-printed page and nudge the box until the photo lands in the frame. Save that per event and per printer.

At the venue, no internet:

1. Power the suitcase: battery, TP-Link router, printer. Printer and phone join the router.
2. Turn on the camera box. The app shows three green checks: camera, printer, paper mode.
3. Load the pre-printed pages with the paper guide pressed in.

Each guest:

1. Shoot with the Canon R100, or the iPhone camera. The photo appears within seconds, in black and white, already in the frame.
2. Pick the best shot from the recent strip. Optional: brighter, darker, or show the guest the preview.
3. Tap Print and choose copies, one per person in the photo. The counter goes up.
4. The assistant hands out the newspaper while the operator keeps shooting.

## Must-have features

Anything not in this table is an add-on.

| Feature | What it does |
| --- | --- |
| Camera link | Photos arrive from the Canon (short USB-C cable inside the camera box, or Canon's Wi-Fi control API) or from the phone's camera. |
| Event template | Blank Canva page plus the photo box, saved per event. The frame changes with each headline. |
| Two print modes | Photo only on pre-printed pages (~5 s), or full page with design plus photo (40–50 s). Full page is the backup when pre-prints run out. |
| Auto B&W preview | Every photo is shown in black and white inside the newspaper, as it will print. |
| Quick fixes | Brighter/darker and crop inside the frame. Nothing else. |
| Operator picks | A strip of recent shots. Only the chosen one prints. |
| Copies | 1–N copies of one photo in one tap. |
| Local printing | AirPrint (iPhone/iPad) or Mopria (Android) over the router. One printer per station. The Smart Tank 5100 supports both. |
| Alignment offset | Test print plus nudge arrows, saved per printer. |
| Print counter | Units per event, reprints marked, export as a simple list. Billing floor is $5+ per unit. |

The interface is big buttons, Spanish and English, and a locked event mode so an operator cannot change settings by accident.

## Station

One station is a camera box plus a vintage suitcase, on a local network with no internet.

- Camera box: Canon R100, then a USB-C cable or Wi-Fi, then the phone. The phone picks, adjusts, and sends to print. The phone is the only screen.
- Suitcase: TP-Link Roam 7 router (local network, no internet), HP Smart Tank 5100 on 2.4 GHz, and a battery that powers the router and the printer.
- A fleet of 3–4 stations is this same kit repeated. One router and one printer per suitcase.

## Add-ons

Each one that needs internet queues offline and sends after the event. Price them separately.

- Digital vintage newspaper: the design and photo laid over a scan of the vintage paper, delivered by QR or text once online.
- Photo bank for corporate clients: chosen photos, and optionally every shot, in one folder or gallery after the event.
- Second-screen preview: a guest-facing tablet showing the last photo.

## Out of scope

- Guest data collection, emails, consent forms.
- Designing newspapers inside the app.
- Filters, props, GIFs, photo strips, and other photo-booth extras.

## Build vs buy

Test LumaBooth's Roaming Photographer mode before paying for a custom app. It already covers most must-haves offline on an iPhone, and its camera cable can live inside the camera box.

| Option | Fits | Gaps to test |
| --- | --- | --- |
| LumaBooth, Roaming Photographer | iPhone/iPad, Canon shutter triggers capture, custom layouts, offline, AirPrint | USB connection is fine inside the box. Can a layout print only the photo at an exact spot on a pre-printed page? Per-station license cost. |
| Simple Booth HALO | iPad, DSLR, Layout Designer, AirPrint, offline queue | Built for guest self-serve. Roaming flow is weaker. Subscription per device. |
| Breeze Booth, Photographer mode | iPhone/iPad, no countdown, layout by camera orientation | Same pre-printed placement question. |
| Honcho | Sends photos from the camera to an iPad | Check offline printing and exact placement. |
| Custom app | Built to this spec, owned by Lemon Print, no per-event fees | Development and upkeep. Needs camera and print integration. |

A custom build would use:

- Camera: Canon's free Camera Control API (CCAPI) over Wi-Fi. The EOS R100 is listed; it has to be activated through Canon's developer program. USB to the phone is the simpler fallback. The T6 is not on the CCAPI list.
- Printer: AirPrint on iOS, Mopria on Android, both on the Smart Tank 5100, over the router's local network.
- Platform: one iOS app is the cheapest start if every station uses iPhone or iPad. Add Android only if needed.

Quote a custom build against the must-have table. Price add-ons separately.

## Open questions

- Does the Smart Tank 5100 join the TP-Link Roam 7 reliably on 2.4 GHz with a crowd nearby? The 5100 is 2.4 GHz only. Set the router's 2.4 GHz band to a quiet channel.
- Camera box: R100 plus a phone inside, or an iPhone alone as the camera?
- At a two-printer event, does each operator own one printer, or should prints go to whichever printer is free?
- Price of the digital vintage newspaper add-on.
- Budget ceiling for a custom build versus yearly licenses for 3–4 stations.

## Choices this repo made

These are not in the PDF. Change them in `src/domain` and in the matching test if Lemon decides otherwise.

- The page starts as US Letter (215.9 × 279.4 mm). Setup can switch to Legal, A4, or any custom size the station printer can feed (88.9 × 127 mm through 215.9 × 355.6 mm). A new size keeps the photo hole on the page and clears the paper check.
- Billable units are guest copies. Reprints and test sheets are on the export list and are not billed.
- The newest photo is selected when it arrives, so the frame is already filled. Picking another shot is the first tap when the newest is not the one.
- Choosing a photo resets copies to 1.
- Brightness runs from −5 to +5. Crop zooms inside the frame and cannot shrink past 35% of the photo.
- Copies run from 1 to 20.
- The printer nudge steps 1 mm and stops at ±40 mm.
- On this computer, Print opens the browser dialog. The iPhone build replaces that adapter with AirPrint. The payload stays the same.
- One session holds one printer. There is no "whichever printer is free" queue.
