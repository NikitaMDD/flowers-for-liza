import { petalConfig } from './petal';

export const stemConfig = {
    height: 7.6,
    radius: 0.105,
    glyphSize: 0.079,
    baseColor: '#487459',
    tipColor: '#9CC875',

    // t отсчитывается от среза к цветку. Углы указаны в градусах.
    leaves: [
        { t: 0.16, length: 3.15, width: 0.85, angle: -43, pitch: 16, roll: -26 },
        { t: 0.30, length: 3.65, width: 1.03, angle: 57, pitch: -9, roll: 14 },
        { t: 0.43, length: 2.85, width: 0.84, angle: -62, pitch: -22, roll: 24 },
        { t: 0.51, length: 2.9, width: 0.75, angle: 47, pitch: 28, roll: -38 },
        { t: 0.59, length: 2.95, width: 0.73, angle: -69, pitch: 9, roll: -10 },
    ],

    leaf: {
        ...petalConfig,
        shape: 0.9,
        curvature: 0.24,
        cup: 0.09,
        curl: 0.32,
        waveAmplitude: 0.016,
        baseColor: '#487459',
        middleColor: '#65A778',
        tipColor: '#B1CF75',
        centerColor: '#B9DE8F',
        glyphSize: 0.078,
        letterSpacing: 0.04,
        lineSpacing: 0.056,
        spots: { ...petalConfig.spots, enabled: false },
        veins: {
            ...petalConfig.veins,
            color: '#BFE69A',
            thickness: 0.05,
            centerIntensity: 0.95,
            intensity: 0.36,
            curvature: 0.045,
        },
        coloring: {
            ...petalConfig.coloring,
            centerWidth: 0.14,
            edgeColor: '#A5DB84',
        },
    },
};

export type StemConfig = typeof stemConfig;
