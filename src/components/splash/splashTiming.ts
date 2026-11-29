export const SPLASH_NATIVE_FADE_MS = 60;
export const NATIVE_HANDOFF_MS = 0;
export const SPLASH_INTRO_MS = 80;
export const SPLASH_STORY_DURATION_MS = 2600;
export const SPLASH_FADE_DURATION_MS = 300;
export const SPLASH_REDUCED_EXIT_MS = 200;
export const HOME_REVEAL_DELAY_MS = 280;

export const SPLASH_TIMELINE = {
  dropEnd: 0.18,
  absorbEnd: 0.32,
  swallowEnd: 0.44,
  walkEnd: 0.58,
  popEnd: 0.64,
  squashStart: 0.18,
  squashEnd: 0.32,
  slotOpenStart: 0.07,
  slotReopenStart: 0.58,
  inflateStart: 0.44,
  inflateEnd: 0.74,
  exitStart: 0.84,
  exitEnd: 0.99,
  bodyFadeStart: 0.9,
  bodyFadeEnd: 1,
  impactEnd: 0.26,
  flightStart: 0.64,
  flightEnd: 0.76,
  coinHandoffEnd: 0.8,
  pigFadeStart: 0.68,
  pigFadeEnd: 0.8,
  apertureStart: 0.76,
  apertureEnd: 0.99,
  discFadeStart: 0.76,
  discFadeEnd: 0.8,
  backgroundFadeStart: 0.72,
  backgroundFadeEnd: 0.98,
} as const;
