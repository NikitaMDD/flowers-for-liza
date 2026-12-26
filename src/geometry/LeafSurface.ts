import type { Vector3 } from 'three';
import type { SeededPetalConfig } from '../config/petal';
import { PetalSurface } from './PetalSurface';

export class LeafSurface extends PetalSurface {
    constructor(private readonly leaf: SeededPetalConfig) {
        super(leaf);
    }

    public override getWidth(v: number): number {
        // Самая широкая часть ближе к стеблю, кончик постепенно заостряется.
        return this.leaf.width * Math.sin(Math.PI * v) ** this.leaf.shape * (1.15 - 0.55 * v);
    }

    public override getPoint(u: number, v: number, target: Vector3): Vector3 {
        super.getPoint(u, v, target);
        const arch = Math.sin(Math.PI * v);
        target.x += this.leaf.twist * arch * this.leaf.length * 0.18;
        // Продольный сгиб вдоль центральной жилки.
        target.z += Math.abs(2 * u - 1) * arch * 0.065;
        return target;
    }
}
