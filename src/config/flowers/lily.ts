import { petalConfig } from '../petal';
import { pistilConfig } from '../pistil';
import { stamenConfig } from '../stamen';
import { stemConfig } from '../stem';
import type { FlowerConfig } from '../../flowers/types';

const outer = {
    ...petalConfig,
    length: 5.44, width: 1.94, shape: 1.06,
    curvature: 0.78, cup: 0.27, curl: 1.85, twist: 0.15,
    waveAmplitude: 0.055, waveFrequency: 8,
    baseColor: '#B1BD6A', middleColor: '#FFF5EB',
    tipColor: '#FFF5EB', centerColor: '#FDE79E',
    glyphSize: 0.092, letterSpacing: 0.048, lineSpacing: 0.066,
    spots: {
        ...petalConfig.spots, count: 24, start: 0.13, end: 0.39,
        length: 0.031, width: 0.05, color: '#921642', intensity: 1,
    },
    veins: {
        ...petalConfig.veins, color: '#ED638E', intensity: 0.06,
        thickness: 0.15, centerIntensity: 0.93,
    },
    coloring: {
        ...petalConfig.coloring, centerLength: 0.41, centerWidth: 0.58,
        edgeColor: '#FFF5EB', edgeStrength: 1, edgeWidth: 0.6,
    },
};

const inner = {
    ...outer, length: 5.05, width: 2.42, shape: 0.93,
    curl: 1.46, cup: 0.28, middleColor: '#FFEDE5',
    spots: { ...outer.spots, count: 34 },
};

export const lilyConfig: FlowerConfig = {
    species: 'lily',
    seed: 56,
    bloomProgress: 1,
    branches: [
        { position: [-0.06, -0.37, 0.72], direction: [-0.09, 0.22, 1], scale: 0.91, roll: -10, bloom: 1 },
        { position: [1.55, 2.57, -1.55], direction: [0.26, 1, 0.21], scale: 1, roll: 14 },
        { position: [-2.72, 0.06, -1.18], direction: [-1, 0.39, 0.12], scale: 0.82, roll: -15 },
    ],
    petals: {
        outer, innerUpper: structuredClone(inner),
        innerLower: structuredClone({ ...inner, curl: 1.78, length: 5.26 }),
    },
    placements: [
        { type: 'outer', angle: 0, openAngle: 14, closedAngle: 83, rotation: 0, offset: 0 },
        { type: 'outer', angle: 120, openAngle: 10, closedAngle: 83, rotation: -4, offset: 0 },
        { type: 'outer', angle: 240, openAngle: 12, closedAngle: 83, rotation: 4, offset: 0 },
        { type: 'innerUpper', angle: 60, openAngle: 22, closedAngle: 84, rotation: -5, offset: 0.08 },
        { type: 'innerUpper', angle: 300, openAngle: 22, closedAngle: 84, rotation: 5, offset: 0.08 },
        { type: 'innerLower', angle: 180, openAngle: 16, closedAngle: 84, rotation: 0, offset: 0.1 },
    ],
    center: {
        stamen: {
            ...stamenConfig, length: 2.96, spread: 1.11, curvature: 0.12,
            baseColor: '#ADBD63', tipColor: '#FFF1B6', glyphSize: 0.076, glyphSpacing: 0.042,
            anther: {
                ...stamenConfig.anther, length: 0.78, width: 0.21, depth: 0.17, glyphSize: 0.046,
                color: '#C34C20', pollenColor: '#FFAA46', pollenFraction: 0.2, tilt: 23,
            },
        },
        pistil: {
            ...pistilConfig, length: 3.34, bend: 0.19,
            baseColor: '#9DC354', tipColor: '#E9F39C', glyphSize: 0.066, glyphSpacing: 0.04,
            stigma: { ...pistilConfig.stigma, spread: 0.126, radius: 0.047, color: '#85A545', edgeColor: '#DDE78D' },
        },
        motion: { start: 0.12, closedSpread: 0.25, closedHeight: 0.78 },
    },
    stem: {
        ...stemConfig, radius: 0.13,
        leaf: { ...stemConfig.leaf, shape: 0.77, middleColor: '#589462', curl: 0.47 },
        leaves: [
            { t: 0.12, length: 3.26, width: 0.71, angle: 44, pitch: 10, roll: 18 },
            { t: 0.23, length: 3.85, width: 0.86, angle: -49, pitch: -18, roll: -22 },
            { t: 0.36, length: 3.48, width: 0.72, angle: 60, pitch: -25, roll: 20 },
            { t: 0.47, length: 2.9, width: 0.65, angle: -58, pitch: 32, roll: -29 },
            { t: 0.58, length: 3.45, width: 0.79, angle: 35, pitch: 19, roll: 14 },
            { t: 0.72, length: 3.18, width: 0.71, angle: -42, pitch: -11, roll: -18 },
        ],
    },
};
