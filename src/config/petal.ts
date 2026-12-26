export const petalConfig = {
    length: 3.2,
    width: 1.65,

    shape: 0.65,

    curvature: 0.45,
    cup: 0.25,
    curl: 0.55,
    twist: 0.12,

    waveAmplitude: 0.035,
    waveFrequency: 5,

    baseColor: '#B3265E',
    middleColor: '#F29BB2',
    tipColor: '#FFE5E9',
    centerColor: '#FFD58A',

    glyphSize: 0.085,
    letterSpacing: 0.044,
    lineSpacing: 0.062,

    spots: {
        enabled: true,

        count: 48,

        color: '#651334',

        length: 0.09,
        width: 0.045,

        intensity: 0.9,

        start: 0.12,
        end: 0.7,

        spread: 1,
        irregularity: 0.45,
    },

    veins: {
        enabled: true,

        count: 8,

        color: '#A52B57',

        intensity: 0.22,
        thickness: 0.025,

        curvature: 0.16,

        centerIntensity: 0.3,
    },

    coloring: {
        noiseStrength: 0.06,

        edgeColor: '#FFF1F4',
        edgeStrength: 0.35,
        edgeWidth: 0.15,

        centerStrength: 0.9,
        centerWidth: 0.55,
        centerLength: 0.55,
    },
};

export type PetalConfig = typeof petalConfig;
export type SeededPetalConfig = PetalConfig & { seed: number };
