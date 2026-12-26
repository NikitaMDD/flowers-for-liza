import type { StemPlacement } from '../config/bouquet';
import * as THREE from 'three';

import type { StemConfig } from '../config/stem';
import type { PointerInteraction } from '../controls/types';
import type { GlyphAtlas } from '../particles/GlyphAtlas';
import { StemSegment } from './StemSegment';
import { SeededRandom } from '../utils/SeededRandom';
import { LeafSurface } from '../geometry/LeafSurface';
import { Petal } from './Petal';

export class Stem {
    public readonly group = new THREE.Group();
    public readonly leaves: Petal[] = [];
    public readonly junction: THREE.Vector3;
    public readonly trunk: StemSegment;

    constructor(atlas: GlyphAtlas, config: StemConfig, seed: number, placement?: StemPlacement) {
        const random = new SeededRandom(seed ^ 0x531d);
        const { height } = config;

        this.junction = placement
            ? new THREE.Vector3(...placement.junction)
            : new THREE.Vector3(0, -1.65, -1.2);
        const curve = placement ? new THREE.CubicBezierCurve3(
            new THREE.Vector3(...placement.cut),
            new THREE.Vector3(placement.cut[0] * 0.3, -5.3, placement.cut[2] * 0.3),
            new THREE.Vector3(this.junction.x * 0.22, -3.8, this.junction.z * 0.22),
            this.junction,
        ) : new THREE.CubicBezierCurve3(
            new THREE.Vector3(-0.22, -height, -1.08),
            new THREE.Vector3(random.range(0.65, 1.15), -height * 0.63, -1.44),
            new THREE.Vector3(0, -3.2, -1.3),
            this.junction,
        );

        this.trunk = new StemSegment(atlas, curve, config);
        this.group.add(this.trunk.group);

        // Лист использует ту же поверхность, глубину и физику букв, что и лепесток.
        for (const placement of config.leaves) {
            const { t, angle, pitch, roll, length, width } = placement;
            const leafConfig = {
                ...config.leaf,
                seed: random.integer(1, 0x7fffffff),
                length: length * random.range(0.95, 1.05),
                width: width * random.range(0.94, 1.06),
                twist: Math.sign(angle) * random.range(0.5, 0.95),
            };
            const leaf = new Petal(atlas, leafConfig, new LeafSurface(leafConfig));
            const root = new THREE.Group();
            curve.getPointAt(t, root.position);
            root.rotation.set(
                THREE.MathUtils.degToRad(pitch + random.range(-4, 4)),
                THREE.MathUtils.degToRad(roll),
                THREE.MathUtils.degToRad(angle + random.range(-5, 5)),
                'ZXY',
            );
            leaf.mesh.position.y = leafConfig.length / 2;
            StemSegment.applyGreenLighting(leaf.mesh.material);
            root.add(leaf.mesh);
            this.group.add(root);
            this.leaves.push(leaf);
        }
    }

    public update(dt: number, pointer: PointerInteraction | null, active: THREE.Mesh | null): void {
        this.trunk.update(dt, pointer, active);
        for (const leaf of this.leaves) {
            leaf.update(dt, active === leaf.collider ? pointer : null);
        }
    }

    public dispose(): void {
        for (const leaf of this.leaves) leaf.dispose();
        this.leaves.length = 0;
        this.trunk.dispose();
        this.group.clear();
    }
}
