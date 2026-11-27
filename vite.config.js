import { defineConfig } from 'vite';
import { resolve } from 'node:path';

import {layoutVariants} from './motorsport-static/variants.mjs';

export default defineConfig({
  plugins:[layoutVariants()],
  build: {
    rollupOptions: {
      input: {
        home: resolve(import.meta.dirname, 'index.html'),

        cars: resolve(import.meta.dirname, 'cars/index.html'),
        funRaces: resolve(import.meta.dirname, 'fun-races/index.html'),
        classVoting: resolve(import.meta.dirname, 'class-voting/index.html'),
        races: resolve(import.meta.dirname, 'races/index.html'),

        championship: resolve(import.meta.dirname, 'championship/index.html'),
        results: resolve(import.meta.dirname, 'results/index.html'),
        drivers: resolve(import.meta.dirname, 'drivers/index.html'),

        media: resolve(import.meta.dirname, 'media/index.html'),
      },
    },
  },
});
