// Sign-in choices on the welcome screen: play as a guest, or sign in with Apple Game Center (iPhone only).
import { Capacitor, registerPlugin } from '@capacitor/core';

interface GameCenterPlugin { signIn(): Promise<{ name: string; id: string }> }
const GameCenter = registerPlugin<GameCenterPlugin>('GameCenter');

/** Game Center is offered only inside the iPhone app. */
export const gameCenterAvailable = (): boolean => Capacitor.getPlatform() === 'ios';

export async function signInGameCenter(): Promise<{ name: string; id: string }> {
  if (!gameCenterAvailable()) throw new Error('Game Center is only on iPhone.');
  return GameCenter.signIn();
}
