import { startApp } from './ui/app';

// Phase 1: open straight onto Level 1 Meadow. No menu yet.
const game = startApp();
if (import.meta.env.DEV) (window as unknown as { game: unknown }).game = game;
