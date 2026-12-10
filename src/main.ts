import { startApp } from './ui/app';

const game = startApp();
if (import.meta.env.DEV) (window as unknown as { game: unknown }).game = game;
