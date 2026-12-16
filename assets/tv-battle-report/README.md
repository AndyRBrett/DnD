# D&D TV battle report art
Original assets for the TV battle report. This branch does not wire them in.

- `victory-crest.svg`: text-free crest behind the live Victory heading.
- `mvp-crown-loop.webm`: 384 × 384 transparent VP9 animation (2.4 s). Use the glint on MVP reveal.
- `mvp-crown-static.png`: fallback for Reduce Motion or if the device cannot play the WebM.
- `victory-sting.mp3`: four-second sound for confirmed Victory only. Respect TV mute and existing audio unlock.
- `DND-Victory-Sting.mp4`: full-screen four-second alternative with the same audio. Do not play the MP3 alongside it.

Do not play the sting on a retreat, truce, reload, reconnect or unconfirmed final hit. Skip motion under Reduce Motion. Failed media playback must not block the report.
