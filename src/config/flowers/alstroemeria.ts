import { stemConfig } from '../stem';
import { stamenConfig } from '../stamen';
import { pistilConfig } from '../pistil';
import { petalConfig } from '../petal';

import type { PetalConfig } from '../petal';

import type {
    FlowerConfig,
} from '../../flowers/types';

export const outerPetalConfig: PetalConfig = {
    ...structuredClone(petalConfig),

    length: 3.2,
    width: 2.45,

    shape: 0.66,

    curvature: 0.23,
    cup: 0.21,
    curl: 0.41,
    twist: 0.1,

    baseColor: '#B3265E',
    middleColor: '#F27C9F',
    tipColor: '#FFD4DF',

    spots: {
        ...petalConfig.spots,

        count: 6,
        intensity: 0.45,
        spread: 0.6,
    },

    coloring: {
        ...petalConfig.coloring,

        centerStrength: 0.25,
        centerLength: 0.35,
    },
};

export const innerUpperPetalConfig: PetalConfig = {
    ...structuredClone(petalConfig),

    length: 3.45,
    width: 1.65,

    shape: 0.75,

    curvature: 0.24,
    cup: 0.15,
    curl: 0.4,
    twist: 0.08,

    baseColor: '#D94474',
    middleColor: '#FFAA99',
    tipColor: '#FFE5E9',
    centerColor: '#FFCF59',

    spots: {
        ...petalConfig.spots,
        width: 0.065,
        length: 0.105,
    },

    coloring: {
        ...petalConfig.coloring,

        centerStrength: 1,
        centerWidth: 1.15,
        centerLength: 0.94,
    },
};

export const innerLowerPetalConfig: PetalConfig = {
    ...structuredClone(petalConfig),

    length: 3.05,
    width: 1.8,

    shape: 0.6,

    curvature: 0.18,
    cup: 0.2,
    curl: 0.45,
    twist: 0.08,

    baseColor: '#B3265E',
    middleColor: '#F29BB2',
    tipColor: '#FFE5E9',

    spots: {
        ...petalConfig.spots,

        count: 18,
        intensity: 0.75,
    },

    coloring: {
        ...petalConfig.coloring,

        centerStrength: 0.65,
        centerLength: 0.5,
    },
};

export const alstroemeriaConfig: FlowerConfig = {
    species: 'alstroemeria',
    seed: 89,

    bloomProgress: 1,
    stem: stemConfig,
    branches: [
        { position: [-0.24, -0.23, 0.95], direction: [-0.08, 0.08, 1], scale: 0.74, roll: -9, bloom: 1 },
        { position: [-2.36, 2.03, -0.85], direction: [-0.46, 0.39, 1], scale: 0.65, roll: 22, bloom: 0.76, delay: 0.14 },
        { position: [2.28, 1.15, -0.4], direction: [0.83, 0.58, 0.8], scale: 0.65, roll: -26, bloom: 0.47, delay: 0.32 },
        { position: [1.04, 2.82, -1.65], direction: [-0.14, 1, 0.18], scale: 1, roll: 18 },
        { position: [2.45, -0.96, -0.35], direction: [1, 0.46, 0.32], scale: 0.84, roll: -12 },
    ],

    center: {
        stamen: stamenConfig,
        pistil: pistilConfig,
        motion: {
            start: 0.08,
            closedSpread: 0.28,
            closedHeight: 0.82,
        },
    },

    petals: {
        outer: outerPetalConfig,
        innerUpper: innerUpperPetalConfig,
        innerLower: innerLowerPetalConfig,
    },

    placements: [
        {
            type: 'outer',
            angle: 0,
            openAngle: 17,
            closedAngle: 74,
            rotation: 0,
            offset: 0,
        },
        {
            type: 'outer',
            angle: 120,
            openAngle: 8,
            closedAngle: 73,
            rotation: -6,
            offset: 0,
        },
        {
            type: 'outer',
            angle: 240,
            openAngle: 10,
            closedAngle: 74,
            rotation: 6,
            offset: 0,
        },

        {
            type: 'innerUpper',
            angle: 60,
            openAngle: 28,
            closedAngle: 77,
            rotation: -8,
            offset: 0.08,
        },
        {
            type: 'innerUpper',
            angle: 300,
            openAngle: 28,
            closedAngle: 77,
            rotation: 8,
            offset: 0.08,
        },
        {
            type: 'innerLower',
            angle: 180,
            openAngle: 18,
            closedAngle: 77,
            rotation: 0,
            offset: 0.1,
        },
    ],
};