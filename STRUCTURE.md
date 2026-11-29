# How this project is arranged

Work lands in one of four places. The rules of a print do not import React. The screens do not invent rules. The hardware sits behind a port.

```
lemon-print/
  spec/                  the Sep 28 spec and the working copy
  src/domain/            pure rules. Tested. No browser, no camera, no printer.
  src/ports/             the slots a camera and a printer must fill
  src/adapters/          what runs today: browser print, file photos, local save
  src/i18n/              Spanish and English, same keys
  src/ui/                the three operator moments
  public/brand/          the seal from the branding guide
  public/fonts/          Anton and IM Fell, stored for offline events
```

## Spec feature → where it lives

| Spec feature | Where | What is true today |
| --- | --- | --- |
| Camera link | `src/ports/camera.ts`, event screen file input | Phone camera or camera roll calls `addShot`. Canon CCAPI and USB are named on the port and are not built. The T6 is not a CCAPI camera. |
| Event template | `OperatorSession.template`, setup screen | Name, letter page, photo box, blank PNG. Drag the box. The corner resizes it. |
| Two print modes | `mode` on the session, `src/adapters/browser-printer.ts` | Photo only prints the photo. Full page also prints the design. Changing mode clears the paper check. |
| Auto B&W | `brightnessFilter` | Every preview and every print sheet is grayscale. There is no color control. |
| Quick fixes | `changeBrightness`, `changeZoom` | Brighter, darker, closer, wider. Nothing else. |
| Operator picks | `addShot`, `selectShot`, the strip | The newest shot lands in the frame. The strip picks another. The strip keeps 12. |
| Copies | `setCopies` | 1 to 20 on one print. A new photo starts at 1. |
| Local printing | `src/ports/printer.ts` | `PrintPayload` is the contract. Browser print is the adapter. AirPrint and Mopria replace `browser-printer.ts` and leave the domain alone. |
| Alignment offset | `offsetMm`, `nudgeOffset`, `placementOf` | 1 mm steps, ±40 mm. Stored apart from the photo box so each printer can keep its own nudge later. |
| Page size | `setPage`, setup screen | Starts on US Letter. Legal, A4, or a custom size inside the Smart Tank 5100 feed window. Changing it refits the photo hole and clears the paper check. |
| Print counter | `src/domain/counter.ts` | Guest copies bill. Reprints and test sheets are listed and are not billed. Export is a plain text list. |
| Event mode lock | `phase === "event"` | Rename, box, nudge, mode, language, design, ready flags, and a new event throw `EventModeLocked`. Pick, adjust, copies, and print still work. |
| Three green checks | venue screen | Camera, printer, paper. The event will not start from setup, and it will not start with a check missing. |
| Spanish and English | `src/i18n/strings.ts` | Spanish is the default. The language toggle is a setting, so it locks during the event. |
| Add-ons | `spec/SPEC.md` only | Digital newspaper, photo bank, second screen. Not in the app. |
| Out of scope | `spec/SPEC.md` only | Guest emails, designing in the app, filters, props, GIFs, photo strips. |

`src/domain/rules.test.ts` is the acceptance list. A change to a rule should change a test in that file, named for the spec behavior it protects.

## The three screens

The session phase is the route. There is no router.

| Phase | Screen | Operator can |
| --- | --- | --- |
| `setup` | `SetupScreen` | Build the event at home. Test print. |
| `venue` | `VenueScreen` | Confirm the three checks, then start. |
| `event` | `EventScreen` | Pick, adjust, print. Exit takes two taps. |

Preview and print share `cropFrame` and `brightnessFilter`, so the sheet matches the screen.

## What the next change should touch

1. **Buy vs build.** Still open. Test LumaBooth's roaming mode against the table above before growing the custom app. The domain tests are the scorecard.
2. **AirPrint.** New adapter next to `browser-printer.ts`, same `PrintPayload`. Do not teach the screens about HP.
3. **Canon R100.** A camera source that calls `addShot`. Do not change the strip or the three taps.
4. **Real alignment.** Print a test on the Smart Tank 5100. If 1 mm is the wrong step, change `NUDGE_STEP_MM` and its test.
5. **Page size.** Done in setup. Letter, Legal, A4, or a custom size inside 88.9 × 127 mm to 215.9 × 355.6 mm. `setPage` refits the hole with `fitPhotoBox` and clears the paper check.

One station owns one printer. Sending a job to whichever printer is free is an open question and has no queue in this repo.

## Assumptions written into the rules

These are choices, not lines from the spec. They are marked in `spec/SPEC.md`.

- Letter until a design says otherwise. Legal, A4, and custom sizes stay inside the Smart Tank 5100 feed window.
- Reprints and test sheets are not billable units.
- Choosing a photo resets the copy count to 1.
- The newest photo is selected, because the spec shows it already in the frame.
- Brightness is eleven stops, from −5 to +5.
- Copies cap at 20.
- The nudge step is 1 mm and stops at ±40 mm.
- The browser print dialog stands in for AirPrint on this computer.
