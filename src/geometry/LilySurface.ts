import * as THREE from 'three';
import type { SeededPetalConfig } from '../config/petal';
import { PetalSurface } from './PetalSurface';

export class LilySurface extends PetalSurface {
    private readonly spine: THREE.CubicBezierCurve3;

    constructor(private readonly petal: SeededPetalConfig) {
        super(petal);
        const { length, curvature, curl } = petal;
        // Касательная у основания направлена вперёд, на конце — назад.
        this.spine = new THREE.CubicBezierCurve3(
            new THREE.Vector3(),
            new THREE.Vector3(0, length * 0.28, curvature * 1.6),
            new THREE.Vector3(0, length * 1.02, curvature + curl * 0.88),
            new THREE.Vector3(0, length * 0.92 - curl * 0.48, curvature - curl * 0.86),
        );
    }

    public override getWidth(v: number): number {
        return this.petal.width * Math.sin(Math.PI * v) ** this.petal.shape * (1.08 - v * 0.53);
    }

    public override getPoint(u: number, v: number, target: THREE.Vector3): THREE.Vector3 {
        const { length, cup, waveAmplitude, waveFrequency, twist } = this.petal;
        // Равномерный шаг по дуге сохраняет интервалы между строками на завороте.
        this.spine.getPointAt(v, target);
        const lateral = u * 2 - 1;
        const x = lateral * this.getWidth(v) / 2;
        const wave = waveAmplitude * Math.sin(Math.PI * v * waveFrequency + lateral);
        const fold = cup * lateral ** 2 + wave * Math.abs(lateral) ** 3;
        target.x = x;
        target.y -= length / 2;
        target.z += fold * Math.sin(Math.PI * v) + twist * x * v;
        return target;
    }
}
