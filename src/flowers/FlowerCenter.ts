import * as THREE from 'three';

import type { GlyphAtlas } from '../particles/GlyphAtlas';
import { SeededRandom } from '../utils/SeededRandom';
import { Pistil } from './Pistil';
import { Stamen } from './Stamen';
import type { FlowerCenterConfig } from './types';

export class FlowerCenter {
    public readonly group = new THREE.Group();

    private readonly pistil: Pistil;
    private readonly stamens: {
        stamen: Stamen;
        pivot: THREE.Group;
        inner: boolean;
        openAngle: number;
    }[] = [];

    constructor(
        atlas: GlyphAtlas,
        private readonly config: FlowerCenterConfig,
        seed: number,
    ) {
        const random = new SeededRandom(seed ^ 0x51a7);
        const count = 6;
        const { stamen: stamenConfig } = config;

        // Две тройки разной высоты. Сдвиг на полсектора оставляет
        // пыльники между центральными линиями соседних лепестков.
        for (let i = 0; i < count; i++) {
            const inner = i % 2 === 0;
            const angle = (i + 0.5) * 360 / count + random.range(-7, 7);
            const variation = {
                ...stamenConfig,
                length: stamenConfig.length * (inner ? 1.08 : 0.92) * random.range(0.95, 1.05),
                spread: stamenConfig.spread * (inner ? 0.82 : 1.12) * random.range(0.94, 1.06),
                curvature: stamenConfig.curvature * random.range(0.65, 1.35),
                anther: {
                    ...stamenConfig.anther,
                    tilt: stamenConfig.anther.tilt * random.range(0.5, 1.6) * (inner ? 1 : -1),
                },
            };

            const stamen = new Stamen(atlas, variation, random.integer(1, 0x7fffffff));
            // Центр поворота совпадает с основанием нити.
            const pivot = new THREE.Group();
            pivot.rotation.set(0, 0, THREE.MathUtils.degToRad(angle), 'ZXY');
            pivot.translateY(variation.baseRadius);
            stamen.group.position.y = -variation.baseRadius;
            pivot.add(stamen.group);
            this.group.add(pivot);

            const openAngle = Math.atan2(variation.spread - variation.baseRadius, variation.length);
            this.stamens.push({ stamen, pivot, inner, openAngle });
        }

        this.pistil = new Pistil(atlas, config.pistil, seed);
        this.group.add(this.pistil.mesh);
    }

    public setBloomProgress(progress: number): void {
        const { start, closedSpread, closedHeight } = this.config.motion;
        const opening = THREE.MathUtils.smoothstep(progress, start, 1);
        this.group.scale.z = THREE.MathUtils.lerp(closedHeight, 1, opening);

        // Внешние тычинки расходятся раньше внутренних. Основание остаётся на месте.
        for (const { pivot, inner, openAngle } of this.stamens) {
            const t = inner
                ? THREE.MathUtils.smoothstep(opening, 0.1, 1)
                : THREE.MathUtils.smoothstep(opening, 0, 0.9);
            pivot.rotation.x = openAngle * (1 - closedSpread) * (1 - t);
        }

        const width = THREE.MathUtils.lerp(closedSpread, 1, opening);
        this.pistil.mesh.scale.set(width, width, 1);
    }

    public update(deltaTime: number): void {
        for (const { stamen } of this.stamens) {
            stamen.update(deltaTime, null);
        }
    }

    public dispose(): void {
        for (const { stamen } of this.stamens) stamen.dispose();
        this.stamens.length = 0;
        this.pistil.dispose();
        this.group.clear();
    }
}
