# HueTunes

Discover music through color psychology. HueTunes lets you pick a hue on an interactive color wheel — or type a color name — and finds songs on iTunes that match that mood.

## Features

- **Interactive color wheel** — Drag, tap, or use arrow keys to select a hue. The UI adapts in real time.
- **Adaptive theme** — Background, accents, glass surfaces, and typography shift smoothly to match your selected color.
- **Color psychology search** — Each hue maps to a mood and iTunes search term (e.g. Crimson → passionate, Indigo → contemplative).
- **Featured song card** — A floating glassmorphism card shows the top result with album art and an animated waveform visualizer.
- **Text search fallback** — Type color names like Crimson, Indigo, or Sage if you prefer typing over the wheel.
- **Responsive layout** — Optimized for one-handed mobile use and expanded tablet screens.

## Tech Stack

| Layer | Technology |
|-------|------------|
| Markup | HTML5 |
| Styling | CSS3 (glassmorphism, CSS variables, responsive grid) |
| Logic | Vanilla JavaScript |
| Font | [Inter](https://fonts.google.com/specimen/Inter) via Google Fonts |
| API | [iTunes Search API](https://developer.apple.com/library/archive/documentation/AudioVideo/Conceptual/iTuneSearchAPI/index.html) |

No build step, framework, or package manager is required.

## Getting Started

### Option 1 — Open directly

Open `index.html` in a modern browser (Chrome, Firefox, Safari, or Edge).

### Option 2 — Local server (recommended)

```bash
npx serve .
```

Then visit `http://localhost:3000` (or the port shown in your terminal).

## How to Use

1. **Spin the color wheel** to pick a hue. The background and accents update as you drag.
2. Tap **Discover Music** to search iTunes for songs that match the selected mood.
3. Or type a color name in the text field below and press **Search**.
4. Browse the results grid — tap any card to feature it in the **Now Playing** card.
5. Tap **Open in iTunes** on the featured card to listen on Apple Music / iTunes.

## Color Psychology Mapping

| Hue range | Color name | Mood | iTunes search term |
|-----------|------------|------|-------------------|
| 0°–15° | Crimson | Passionate & intense | Red |
| 16°–35° | Tangerine | Energetic & warm | Orange |
| 36°–55° | Amber | Radiant & optimistic | Gold |
| 56°–75° | Sunshine | Joyful & bright | Yellow |
| 76°–150° | Emerald | Natural & grounded | Green |
| 151°–190° | Teal | Balanced & soothing | Teal |
| 191°–220° | Azure | Calm & reflective | Blue |
| 221°–260° | Indigo | Deep & contemplative | Indigo |
| 261°–290° | Violet | Mystical & creative | Purple Rain |
| 291°–320° | Rose | Romantic & tender | Pink |
| 321°–360° | Crimson | Passionate & intense | Red |

Named colors like `sage`, `violet`, and `crimson` are also recognized in the text search field.

## Project Structure

```
HueTunes/
├── index.html    # App markup and layout
├── styles.css    # Adaptive theme, glassmorphism, responsive styles
├── app.js        # Color wheel, theme engine, iTunes API, UI logic
└── README.md     # This file
```

## Accessibility

- High-contrast typography that switches between light and dark text based on background luminance.
- Color wheel supports keyboard navigation (arrow keys).
- ARIA labels on interactive elements and live regions for status updates.
- Respects `prefers-reduced-motion` for users who disable animations.

## API Notes

HueTunes queries the public iTunes Search API with `entity=song` and returns up to 12 results per search. No API key is required. Results link directly to iTunes / Apple Music.

## License

This project is provided as-is for personal and educational use.
"# HueTunes" 
