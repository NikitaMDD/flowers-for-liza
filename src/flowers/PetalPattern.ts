import * as THREE from 'three';

import { SeededRandom } from '../utils/SeededRandom';

import type { SeededPetalConfig } from '../config/petal';

interface PetalSpot {
    u: number;
    v: number;

    length: number;
    width: number;

    tilt: number;
    curvature: number;

    intensity: number;
}

export class PetalPattern {
    private readonly config: SeededPetalConfig;

    private readonly spots: PetalSpot[] = [];

    private readonly baseColor: THREE.Color;
    private readonly middleColor: THREE.Color;
    private readonly tipColor: THREE.Color;
    private readonly centerColor: THREE.Color;

    private readonly spotColor: THREE.Color;
    private readonly veinColor: THREE.Color;
    private readonly edgeColor: THREE.Color;

    constructor(config: SeededPetalConfig) {
        this.config = config;

        this.baseColor = new THREE.Color(
            config.baseColor,
        );

        this.middleColor = new THREE.Color(
            config.middleColor,
        );

        this.tipColor = new THREE.Color(
            config.tipColor,
        );

        this.centerColor = new THREE.Color(
            config.centerColor,
        );

        this.spotColor = new THREE.Color(
            config.spots.color,
        );

        this.veinColor = new THREE.Color(
            config.veins.color,
        );

        this.edgeColor = new THREE.Color(
            config.coloring.edgeColor,
        );

        this.generateSpots();
    }

    private generateSpots(): void {
        const { spots, seed } = this.config;

        if (!spots.enabled) {
            return;
        }

        const random = new SeededRandom(seed);

        const start = Math.min(
            spots.start,
            spots.end,
        );

        const end = Math.max(
            spots.start,
            spots.end,
        );

        for (let i = 0; i < spots.count; i++) {
            const v = random.range(start, end);

            const spread =
                spots.spread *
                (0.55 + v * 0.45);

            const lateral = random.range(-1, 1);

            const u =
                0.5 + lateral * spread * 0.5;

            const variation = spots.irregularity;

            const length =
                spots.length *
                random.range(
                    1 - variation,
                    1 + variation,
                );

            const width =
                spots.width *
                random.range(
                    1 - variation * 0.6,
                    1 + variation * 0.6,
                );

            const tilt =
                lateral * 0.2 +
                random.range(-0.2, 0.2) * variation;

            const curvature =
                random.range(-0.15, 0.15) *
                variation;

            const intensity =
                random.range(0.75, 1);

            this.spots.push({
                u,
                v,
                length,
                width,
                tilt,
                curvature,
                intensity,
            });
        }
    }

    private applySpots(
        u: number,
        v: number,
        color: THREE.Color,
    ): void {
        const { spots } = this.config;

        if (!spots.enabled) {
            return;
        }

        let maxInfluence = 0;

        for (const spot of this.spots) {
            const dy = v - spot.v;

            const halfLength = spot.length * 0.5;

            if (Math.abs(dy) > halfLength) {
                continue;
            }

            const normalizedY = dy / halfLength;

            const offset =
                spot.tilt * dy +
                spot.curvature *
                normalizedY *
                normalizedY *
                spot.width;

            const dx = u - spot.u - offset;

            const halfWidth = spot.width * 0.5;

            if (Math.abs(dx) > halfWidth) {
                continue;
            }

            const normalizedX = dx / halfWidth;

            const distance =
                normalizedX * normalizedX +
                normalizedY * normalizedY;

            if (distance >= 1) {
                continue;
            }

            const influence =
                1 - THREE.MathUtils.smoothstep(
                    distance,
                    0.45,
                    1,
                );

            maxInfluence = Math.max(
                maxInfluence,
                influence * spot.intensity,
            );
        }

        color.lerp(
            this.spotColor,
            maxInfluence * spots.intensity,
        );
    }

    private applyVeins(
        u: number,
        v: number,
        color: THREE.Color,
    ): void {
        const { veins, seed } = this.config;

        if (!veins.enabled) {
            return;
        }

        const lateral = u * 2 - 1;

        const centerDistance = Math.abs(lateral);

        const centerVein =
            1 - THREE.MathUtils.smoothstep(
                centerDistance,
                0,
                veins.thickness * 2,
            );

        const countPerSide = Math.floor(
            veins.count / 2,
        );

        let sideInfluence = 0;

        for (let i = 1; i <= countPerSide; i++) {
            const ratio = i / (countPerSide + 1);

            const spread = 0.35 + v * 0.65;

            const curve =
                Math.sin(
                    v * Math.PI +
                    i * 0.65 +
                    seed * 0.1,
                ) *
                veins.curvature *
                ratio;

            const veinPosition =
                ratio * spread + curve;

            const distance = Math.abs(
                Math.abs(lateral) - veinPosition,
            );

            const influence =
                1 - THREE.MathUtils.smoothstep(
                    distance,
                    0,
                    veins.thickness,
                );

            sideInfluence = Math.max(
                sideInfluence,
                influence,
            );
        }

        const fade =
            Math.sin(v * Math.PI);

        const intensity = Math.max(
            centerVein * veins.centerIntensity,
            sideInfluence * veins.intensity,
        );

        color.lerp(
            this.veinColor,
            intensity * fade,
        );
    }

    private applyNoise(
        u: number,
        v: number,
        color: THREE.Color,
    ): void {
        const {
            seed,
            coloring,
        } = this.config;

        const noiseA =
            Math.sin(
                u * 23 +
                v * 17 +
                seed,
            );

        const noiseB =
            Math.cos(
                u * 47 -
                v * 31 +
                seed * 0.7,
            );

        const noiseC =
            Math.sin(
                u * 83 +
                v * 67 +
                seed * 1.3,
            );

        const noise =
            noiseA * 0.5 +
            noiseB * 0.3 +
            noiseC * 0.2;

        const brightness =
            1 + noise * coloring.noiseStrength;

        color.multiplyScalar(brightness);
    }

    private applyEdges(
        u: number,
        v: number,
        color: THREE.Color,
    ): void {
        const { coloring } = this.config;

        const lateral = Math.abs(
            u * 2 - 1,
        );

        const sideEdge = THREE.MathUtils.smoothstep(
            lateral,
            1 - coloring.edgeWidth,
            1,
        );

        const tipEdge = THREE.MathUtils.smoothstep(
            v,
            1 - coloring.edgeWidth * 0.5,
            1,
        );

        const edge = Math.max(
            sideEdge,
            tipEdge,
        );

        const baseFade = THREE.MathUtils.smoothstep(
            v,
            0,
            0.25,
        );

        color.lerp(
            this.edgeColor,
            edge *
            coloring.edgeStrength *
            baseFade,
        );
    }

    private applyBaseColor(
        u: number,
        v: number,
        color: THREE.Color,
    ): void {
        const { coloring } = this.config;

        if (v < 0.5) {
            color.lerpColors(
                this.baseColor,
                this.middleColor,
                v * 2,
            );
        } else {
            color.lerpColors(
                this.middleColor,
                this.tipColor,
                (v - 0.5) * 2,
            );
        }

        const lateral = Math.abs(
            u * 2 - 1,
        );

        const normalizedDistance =
            lateral / Math.max(
                coloring.centerWidth,
                0.001,
            );

        const centerInfluence = Math.exp(
            -normalizedDistance *
            normalizedDistance *
            2,
        );

        const baseInfluence =
            1 - THREE.MathUtils.smoothstep(
                v,
                0,
                coloring.centerLength,
            );

        const intensity =
            centerInfluence *
            baseInfluence *
            coloring.centerStrength;

        color.lerp(
            this.centerColor,
            intensity,
        );
    }

    public getColor(
        u: number,
        v: number,
        target: THREE.Color,
    ): THREE.Color {
        this.applyBaseColor(u, v, target);

        this.applyNoise(u, v, target);

        this.applyVeins(u, v, target);

        this.applyEdges(u, v, target);

        this.applySpots(u, v, target);

        return target;
    }
}