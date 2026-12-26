import * as THREE from 'three';

import type { ParametricSurface } from './types';
import type { SeededPetalConfig } from '../config/petal';

import { PetalPattern } from '../flowers/PetalPattern';

export class PetalSurface implements ParametricSurface {
    private readonly pattern: PetalPattern;

    private readonly pointA = new THREE.Vector3();
    private readonly pointB = new THREE.Vector3();

    private readonly tangentU = new THREE.Vector3();
    private readonly tangentV = new THREE.Vector3();

    private readonly config: SeededPetalConfig;

    constructor(config: SeededPetalConfig) {
        this.config = config;

        this.pattern = new PetalPattern(config);
    }

    public getWidth(v: number): number {
        const { width, shape } = this.config;

        const profile = Math.pow(
            Math.max(0, Math.sin(Math.PI * v)),
            shape,
        );

        const asymmetry = 0.65 + 0.35 * v;

        return width * profile * asymmetry;
    }

    public getPoint(
        u: number,
        v: number,
        target: THREE.Vector3,
    ): THREE.Vector3 {
        const {
            length,
            curvature,
            cup,
            curl,
            twist,
            waveAmplitude,
            waveFrequency,
        } = this.config;

        const lateral = u * 2 - 1;

        const width = this.getWidth(v);

        const x = lateral * width * 0.5;

        const y = (v - 0.5) * length;

        // Продольный изгиб
        const bend =
            Math.sin(v * Math.PI) * curvature;

        // Поперечный изгиб
        const cupShape =
            lateral * lateral *
            cup *
            Math.sin(v * Math.PI);

        // Заворот кончика
        const tipCurl =
            Math.pow(v, 5) * curl;

        // Волнистость краёв
        const edgeFactor =
            Math.pow(Math.abs(lateral), 3);

        const wave =
            Math.sin(
                v * Math.PI * waveFrequency + lateral,
            ) *
            waveAmplitude *
            edgeFactor *
            Math.sin(v * Math.PI);

        const z =
            bend +
            cupShape -
            tipCurl +
            wave;

        // Скручивание лепестка
        const angle = twist * v;

        const cos = Math.cos(angle);
        const sin = Math.sin(angle);

        const rotatedX = x * cos - z * sin;
        const rotatedZ = x * sin + z * cos;

        return target.set(
            rotatedX,
            y,
            rotatedZ,
        );
    }

    public getNormal(
        u: number,
        v: number,
        target: THREE.Vector3,
    ): THREE.Vector3 {
        const epsilon = 0.001;

        const safeV = THREE.MathUtils.clamp(
            v,
            epsilon,
            1 - epsilon,
        );

        this.getPoint(
            Math.max(0, u - epsilon),
            safeV,
            this.pointA,
        );

        this.getPoint(
            Math.min(1, u + epsilon),
            safeV,
            this.pointB,
        );

        this.tangentU.subVectors(
            this.pointB,
            this.pointA,
        );

        this.getPoint(
            u,
            safeV - epsilon,
            this.pointA,
        );

        this.getPoint(
            u,
            safeV + epsilon,
            this.pointB,
        );

        this.tangentV.subVectors(
            this.pointB,
            this.pointA,
        );

        return target
            .crossVectors(
                this.tangentU,
                this.tangentV,
            )
            .normalize();
    }

    public getColor(
        u: number,
        v: number,
        target: THREE.Color,
    ): THREE.Color {
        return this.pattern.getColor(
            u,
            v,
            target,
        );
    }
}