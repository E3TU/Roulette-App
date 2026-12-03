# Roulette App

Colour betting roulette built with SvelteKit 5.

Pick a colour, set a stake, spin. Land on your colour and you win the stake times the payout.

| Colour | Payout |
| ------ | ------ |
| Black  | ×2     |
| Red    | ×2     |
| Purple | ×7     |
| Green  | ×14    |

## Features

- Animated wheel with 31 slots (14 Black, 14 Red, 2 Purple, 1 Green)
- Betting: stake input, +/−10, All in, max bet 1000
- Bankroll starts at 100, kept in memory
- Synthesized sound effects via Web Audio API, mute toggle
- No backend, no dependencies beyond SvelteKit and Overpass font

## Screenshots

![Roulette App](screenshots/screenshot.png)

Drop more screenshots in [`screenshots/`](screenshots).

## Getting started

```sh
npm install
npm run dev
```

Open http://localhost:5173.

## Scripts

```sh
npm run check    # svelte-check
npm run build    # production build
npm run preview  # preview build
```

## License

MIT
