# Hop on. Puffer Party

A one-page invite to a Krillion Puffer Party 1v1.

HOP ON stands on the page as heavy lacquered letters with real physics. The full stop is a pufferfish. Poke it and it blows up and knocks the word over. Scrolling is a dive: surface, twilight zone, midnight zone, abyssal plain, trench floor, and the water changes colour on the way down. The door at the bottom opens the party.

## Run it

```
npm install
npm run dev
```

`npm run build` writes the static site to `dist`. The `gh-pages` branch holds that build, so GitHub Pages serves it from there.

## Change the party

The party link and code are two constants at the top of `src/site/index.tsx`.

## What it is built with

Vite, React, three.js through React Three Fiber, Rapier for the physics, GSAP and Lenis for the scroll. Type is Anton, Archivo and JetBrains Mono.

It works on a phone (the scene sits in a band at the top and the words scroll under it), by keyboard (press any letter of the word to tip it, full stop to poke the puffer), and with reduced motion or no WebGL (the word is set as flat type and nothing moves).

Krillion and Puffer Party belong to their makers at krillion.io. This page is a fan invite and is not affiliated with them.
