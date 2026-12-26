export const glyphAtlasConfig = {
    cellSize: 64,
    fontSize: 48,
    fontFamily: 'monospace',
    fontWeight: 500,
} as const;

export const particlePhysicsConfig = {
    interactionRadius: 0.3,
    repulsionStrength: 25,

    dragStrength: 12,

    stiffness: 85,
    damping: 13,

    maxDeltaTime: 1 / 30,
} as const;

export const pointerConfig = {
    maxSpeed: 1000,

    acceleration: 25,
    decay: 8,

    holdIntensity: 1.5,
    holdDelay: 180,

    dragThreshold: 5,
} as const;