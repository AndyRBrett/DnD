# Fight pause and resume artwork

Original dark-fantasy title-card backgrounds for the TV fight pause and resume events from PR #271.

| Event | Asset | Intent |
|---|---|---|
| Pause (To be continued…) | `src/art/fight-paused.webp` | Cool midnight ruin, fading candlelight, cliffhanger |
| Resume (Back to the fight!) | `src/art/fight-resumed.webp` | Renewed amber torchlight, rising tension |

Both assets are 1672 × 941 (approximately 16:9) WebP, with a deliberately dark center for the app's existing title and subtitle. There is no baked-in text, logo, animation, or sound.

Suggested integration: select the appropriate background for the existing pause/resume chapter moment only, keep the current title and timing, and use centered cover sizing. Do not replace the general chapter etching or modify the end credits. Keep the existing chapter background as a fallback, and maintain Reduce Motion behavior. The existing local build already includes WebP files under src/art and the hosted build copies that folder. No application changes in this branch.
