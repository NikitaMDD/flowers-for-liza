export const stamenConfig = {
    length: 1.45,
    spread: 0.6,
    curvature: 0.18,
    baseRadius: 0.08,

    glyphSize: 0.045,
    glyphSpacing: 0.03,

    baseColor: '#F6C9BC',
    tipColor: '#E8AC68',

    anther: {
        length: 0.36,
        width: 0.145,
        depth: 0.12,
        tilt: 14,
        grooveDepth: 0.32,
        count: 880,
        glyphSize: 0.037,
        color: '#A02B49',
        pollenColor: '#FFBF54',
        pollenFraction: 0.09,
    },
};

export type StamenConfig = typeof stamenConfig;
