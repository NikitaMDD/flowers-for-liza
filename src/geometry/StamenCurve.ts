import * as THREE from 'three';

import type { StamenConfig } from '../config/stamen';

export class StamenCurve {
    private readonly curve: THREE.CubicBezierCurve3;

    constructor(config: StamenConfig) {
        this.curve = this.createCurve(config);
    }

    private createCurve(
        config: StamenConfig,
    ): THREE.CubicBezierCurve3 {
        const {
            length,
            spread,
            curvature,
            baseRadius,
        } = config;

        const p0 = new THREE.Vector3(
            0,
            baseRadius,
            0,
        );

        const p1 = new THREE.Vector3(
            0,
            baseRadius,
            length * 0.4,
        );

        const p2 = new THREE.Vector3(
            0,
            spread + curvature,
            length * 0.75,
        );

        const p3 = new THREE.Vector3(
            0,
            spread,
            length,
        );

        return new THREE.CubicBezierCurve3(
            p0,
            p1,
            p2,
            p3,
        );
    }

    public getPoint(
        t: number,
        target: THREE.Vector3,
    ): THREE.Vector3 {
        return this.curve.getPointAt(t, target);
    }

    public getTangent(
        t: number,
        target: THREE.Vector3,
    ): THREE.Vector3 {
        return this.curve.getTangentAt(t, target);
    }

    public getLength(): number {
        return this.curve.getLength();
    }
}