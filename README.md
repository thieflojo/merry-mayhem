# Merry Mayhem

Browser-based round timers and scoreboard for the Merry Mayhem game show.

## Open the widgets

The GitHub Pages home page is the widget launcher. It links to the scoreboard, all four round timers with rules, and timer-only layouts. Scores and settings use local browser storage when available.

## Publish

In the repository's **Settings → Pages**, choose **Deploy from a branch**, then **main → / (root)** and save. For Canva's in-slide embed, the hosted widget URL also needs to be accepted by Canva's embed provider.

## Edit or rebuild

Edit `countdown-timer/index.html`, `scoreboard/index.html`, or `round-presets.json`, then run:

```sh
node build-embed-files.cjs https://thieflojo.github.io/merry-mayhem/embed-release/ --omit-reference-audio
```

The generated site keeps the built-in sounds and supports audio selected in each widget's settings.
