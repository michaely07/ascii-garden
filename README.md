# ASCII Garden

![ASCII Garden](docs/screenshot.png)

A Chrome new tab page full of little animals made of keyboard characters. They drift across the screen at different depths, fade as they pass under the clock and search box so the text stays readable, and scatter when you click.

It also has Tabliss-style widgets: a clock, a greeting, splash text, a search box, quick links, todos and notes. Every widget has its own position, size, font, weight and colour.

## Features

- **7 animals**: Butterfly, Koi, Jellyfish, Dragonfly, Frog, Crane, Crab. Every new tab opens with a random one, and you can turn that off in Tweaks. Each one is drawn from keyboard characters and animated (wings flap, koi tails swish, jellyfish pulse, frogs hop, crabs scuttle).
- **Click anywhere to scatter** them.
- **Double-click to drop food**, and the nearest few come over to eat it. Hold the cursor still for a moment and one or two drift over to look at it, then lose interest and wander off when you move.
- **Each animal brings its own scene**: a colour mood and faint scenery made of keyboard characters behind it. The butterflies get a meadow at dusk with grass along the bottom, the koi a pond with ripples, the jellyfish the deep sea with light from above, the dragonflies reeds by the water, the frogs lily pads, the cranes misty mountains, and the crabs a beach at sunset. You can turn this off in Tweaks.
- **The sky follows the time of day**: deep navy at night, a rose glow at dawn, amber at dusk. You can turn this off in Tweaks.
- **Settings sync**: settings, todos and notes follow you to other computers signed in to the same browser profile, and open new tabs update each other.
- **Easy on the battery**: never more than 60 fps, 30 fps after two minutes without input, and a Low power option (30 fps, fewer animals) that switches itself on if the animation runs slowly on your computer.
- **Tweaks panel** with settings for density, speed, size, depth, trails, sparkle, and corner-to-corner flight with a direction.
- **Widgets**, each with a 9-spot position grid like Tabliss:
  - Clock: digital or analogue, 12/24-hour, seconds, date, a label, and a time zone
  - Greeting: Garden wording ("Good morning" … "Still up?") or Tabliss wording ("Rise and shine")
  - Splash text: one random line per new tab, or a fixed message like Tabliss's Message widget
  - Search: Google, ChatGPT, Claude, Gemini, Perplexity, DuckDuckGo or Bing. Pick one from the menu under the box, or press Tab in the box to switch. Typing a URL opens it.
  - Quick links, Todos, Notes
  - Custom CSS
- **Focus mode** (in Tweaks) hides the widgets so you only see the animals.
- **Import your Tabliss settings**: in Tabliss go to Settings and click *export*, then in ASCII Garden go to Tweaks → Import & export → *Import Tabliss settings*.
- **Export and import** your ASCII Garden settings to move them to another computer.

## Install (Chrome, Edge, Brave, Arc, Dia)

1. Download or clone this repo and keep the folder somewhere permanent.
2. Go to `chrome://extensions` and turn on **Developer mode** (top right).
3. Click **Load unpacked** and choose this folder (the one that contains `manifest.json`).
4. Open a new tab. If Chrome asks whether to keep the change, click **Keep it**.

Chrome only lets one extension replace the new tab page, so turn off any other new tab extension, such as Tabliss.

To update, pull the latest changes and click the reload icon on the extension's card in `chrome://extensions`.

## Keyboard

| Key | Action |
| --- | --- |
| `1`–`7` | Switch animal |
| `Space` | Scatter from the centre |
| `/` | Jump to search |
| `Tab` / `Shift+Tab` | Switch search engine (in the search box) |
| `T` | Add a todo (when the Todos widget is on) |
| `Esc` | Close Tweaks |

## Files

| File | What it does |
| --- | --- |
| `manifest.json` | Extension manifest (MV3, overrides the new tab page; `storage` permission for settings sync) |
| `newtab.html` | Page shell |
| `store.js` | Settings, their defaults, saving to `localStorage`, and syncing with `chrome.storage.sync` |
| `scenery.js` | The backdrop for each animal: its colour mood and the scenery behind it |
| `garden.js` | The animals: sprites, motion, depth, trails, dimming under widgets, food and curiosity, frame pacing |
| `ui.js` | Widgets, the Tweaks panel, Tabliss import, and keyboard shortcuts |
| `style.css` | Styles |
| `fonts/` | Bricolage Grotesque (text) and IBM Plex Mono (the animals), bundled so it looks the same on every computer |

### Adding an animal

Each creature in `garden.js` is a small character grid with a palette. Every letter in the grid is a palette key, and the palette sets that part's colour, the keyboard characters used to draw it, and its opacity:

```js
rows: [
  '  BBB   BBB  ',
  ' BbbbB BbbbB ',
  ...
],
palette: {
  B: ['#2563eb', '#@%&'],      // colour, characters to draw with
  b: ['#4f8ff7', '%*x+#'],
  c: ['#86efac', ':.-~', 0.55] // optional opacity
},
```

Sprites face up, and the `deform` function for each species animates the grid.

## Credits

Inspired by [stephenz.mp4's "ASCII animals" reel](https://www.instagram.com/reel/DftQVk-Tfok/) and [pocketstudio's ascii animals](https://www.pocketstudio.design/ascii-animals-app/index.html). The widget ideas and settings format come from [Tabliss](https://github.com/joelshepherd/tabliss).

Fonts: [Bricolage Grotesque](https://github.com/ateliertriay/bricolage) and [IBM Plex Mono](https://github.com/IBM/plex), both under the SIL Open Font License (see `fonts/`).
