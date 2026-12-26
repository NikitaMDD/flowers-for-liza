import type { BranchConfig, Species } from '../flowers/types';

type Point = [number, number, number];

export interface StemPlacement {
    species: Species;
    junction: Point;
    cut: Point;
    branches: BranchConfig[];
    peach?: boolean;
}

export const bouquetConfig = {
    bloomProgress: 1,
    seed: 89,
    spread: 1,
    lilyScale: 1,
    paper: { enabled: true, opacity: 0.36, folds: 1, ribbon: true, ribbonColor: '#C97891' },
};

export type BouquetConfig = typeof bouquetConfig;

// Координаты в системе букета. Положительная Z направлена к зрителю.
export const arrangement: StemPlacement[] = [
    {
        species: 'alstroemeria', junction: [0, -2.05, 1.53], cut: [-0.25, -7.3, -0.5],
        branches: [
            { position: [-0.35, 0.07, 3.04], direction: [-0.02, 0.18, 1], scale: 0.65, roll: -13, bloom: 1 },
            { position: [-3.14, -0.89, 1.47], direction: [-0.68, -0.16, 1], scale: 0.53, roll: 22, bloom: 0.8, delay: 0.13 },
            { position: [2.82, -0.87, 1.69], direction: [0.58, -0.22, 1], scale: 0.58, roll: -25, bloom: 0.93, delay: 0.1 },
            { position: [1.01, -2.26, 2.43], direction: [0.86, 0.56, 0.15], scale: 0.78, roll: 5 },
        ],
    },
    {
        species: 'lily', junction: [-1.22, -1.48, 0.25], cut: [0.7, -7.04, 0.26],
        branches: [
            { position: [-3.08, 1.83, 0.52], direction: [-0.56, 0.42, 1], scale: 0.68, roll: 18, bloom: 1, delay: 0.12 },
            { position: [-3.97, 3.83, 0.62], direction: [-0.52, 1, 0.29], scale: 0.76, roll: -18 },
        ],
    },
    {
        species: 'lily', junction: [1.35, -1.66, 0.08], cut: [-0.64, -7.43, -0.14],
        branches: [
            { position: [3.1, 2.35, 0.73], direction: [0.43, 0.51, 1], scale: 0.71, roll: -17, bloom: 0.92, delay: 0.19 },
            { position: [4.66, 0.19, 0.86], direction: [1, 0.46, 0.15], scale: 0.73, roll: 13 },
        ],
    },
    {
        species: 'alstroemeria', peach: true, junction: [-0.25, -0.15, -0.48], cut: [0.12, -7.55, 0.19],
        branches: [
            { position: [0.14, 3.62, 1.16], direction: [0.19, 0.38, 1], scale: 0.65, roll: 14, bloom: 0.96 },
            { position: [-1.94, 3.79, -1.12], direction: [-0.45, 1, -0.16], scale: 0.55, roll: -19, bloom: 0.68, delay: 0.22 },
            { position: [2.33, 3.5, -1.01], direction: [0.73, 1, -0.34], scale: 0.57, roll: 28, bloom: 0.75, delay: 0.16 },
            { position: [1.23, 5.12, 0.65], direction: [0.73, 1, 0.33], scale: 0.82, roll: -8 },
        ],
    },
    {
        species: 'alstroemeria', junction: [-1.2, -1.4, -1.1], cut: [0.58, -7.35, 0.69],
        branches: [
            { position: [-2.16, 1.68, -2.18], direction: [-0.51, 0.28, -1], scale: 0.68, roll: 19, bloom: 0.97 },
            { position: [-4.08, 0.27, -0.24], direction: [-1, 0.17, -0.33], scale: 0.56, roll: -15, bloom: 0.79 },
            { position: [-0.39, 2.57, -2.85], direction: [0.09, 0.55, -1], scale: 0.59, roll: -23, bloom: 0.83 },
            { position: [-2.41, -0.53, -2.05], direction: [-0.41, 0.3, -1], scale: 0.78, roll: 0 },
        ],
    },
    {
        species: 'alstroemeria', peach: true, junction: [1.04, -1.83, -1.28], cut: [-0.41, -7.18, 0.71],
        branches: [
            { position: [2.12, 1.44, -2.27], direction: [0.45, 0.26, -1], scale: 0.72, roll: 6, bloom: 1 },
            { position: [0.24, -0.48, -2.47], direction: [-0.13, -0.05, -1], scale: 0.64, roll: 23, bloom: 0.89 },
            { position: [4.02, 0.43, -0.64], direction: [1, 0.21, -0.35], scale: 0.56, roll: 8, bloom: 0.7 },
            { position: [1.83, 2.51, -2.86], direction: [0.49, 0.9, -0.85], scale: 0.8, roll: 15 },
        ],
    },
];
