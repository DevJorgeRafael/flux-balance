export const SPLASH_NATIVE_FADE_MS = 60;
export const NATIVE_HANDOFF_MS = 0;
export const SPLASH_INTRO_MS = 160;
export const SPLASH_STORY_DURATION_MS = 1000;
export const SPLASH_FADE_DURATION_MS = 300;
export const SPLASH_REDUCED_EXIT_MS = 200;
export const HOME_REVEAL_DELAY_MS = 280;

export const SPLASH_TIMELINE = {
  dropEnd: 0.29,
  absorbEnd: 0.4,
  squashStart: 0.29,
  squashEnd: 0.44,
  inflateStart: 0.44,
  inflateEnd: 0.74,
  exitStart: 0.84,
  exitEnd: 0.99,
  bodyFadeStart: 0.9,
  bodyFadeEnd: 1,
  impactEnd: 0.46,
  flightStart: 0.4,
  flightEnd: 0.56,
  coinHandoffEnd: 0.6,
  pigFadeStart: 0.44,
  pigFadeEnd: 0.58,
  apertureStart: 0.55,
  apertureEnd: 0.98,
  discFadeStart: 0.56,
  discFadeEnd: 0.6,
  backgroundFadeStart: 0.72,
  backgroundFadeEnd: 0.98,
} as const;
