export const MOTION_TOKENS = {
  duration: {
    instant: 0.14,
    micro: 0.2,
    transition: 0.42,
    cinematic: 0.85,
  },
  ease: {
    predator: [0.16, 1, 0.3, 1] as const,
    settled: [0.22, 1, 0.36, 1] as const,
    gsapPredator: 'power3.out',
    gsapCinematic: 'expo.out',
  },
  spring: {
    tactile: { type: 'spring' as const, stiffness: 360, damping: 32, mass: 0.8 },
    magnetic: { type: 'spring' as const, stiffness: 280, damping: 24, mass: 0.6 },
    cardTilt: { stiffness: 220, damping: 26 },
  },
  damping: {
    camera: 4.5,
    sculpture: 5.2,
    transform: 4.0,
  },
};
