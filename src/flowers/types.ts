import type { StemConfig } from '../config/stem';
import type { StamenConfig } from '../config/stamen';
import type { PistilConfig } from '../config/pistil';
import type { Group } from 'three';

import type { Petal } from './Petal';
import type { PetalConfig } from '../config/petal';

export type PetalType =
    | 'outer'
    | 'innerUpper'
    | 'innerLower';

export interface PetalPlacement {
    type: PetalType;

    angle: number;

    openAngle: number;
    closedAngle: number;

    rotation: number;
    offset: number;
}

export interface FlowerPetal {
    petal: Petal;

    root: Group;
    pivot: Group;

    placement: PetalPlacement;
}

export interface FlowerCenterConfig {
    stamen: StamenConfig;
    pistil: PistilConfig;
    motion: {
        start: number;
        closedSpread: number;
        closedHeight: number;
    };
}

export interface BranchConfig {
    position: [number, number, number];
    direction: [number, number, number];
    scale: number;
    roll: number;
    // Отсутствие bloom означает закрытый бутон.
    bloom?: number;
    delay?: number;
}

export type Species = 'alstroemeria' | 'lily';

export interface FlowerConfig {
    species: Species;
    branches: BranchConfig[];
    center: FlowerCenterConfig;
    stem: StemConfig;

    seed: number;

    bloomProgress: number;

    petals: Record<PetalType, PetalConfig>;

    placements: PetalPlacement[];
}

export type FlowerView = Species | 'bouquet';
