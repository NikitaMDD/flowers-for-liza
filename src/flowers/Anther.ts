import * as THREE from 'three';

import { GlyphRenderer } from '../particles/GlyphRenderer';
import { SeededRandom } from '../utils/SeededRandom';

import type { GlyphAtlas } from '../particles/GlyphAtlas';
import type { StamenConfig } from '../config/stamen';

export class Anther {
    public readonly mesh: GlyphRenderer['mesh'];
    private readonly renderer: GlyphRenderer;

    constructor(
        atlas: GlyphAtlas,
        config: StamenConfig['anther'],
        seed: number,
    ) {
        const { count, length, width, depth, grooveDepth } = config;
        this.renderer = new GlyphRenderer({ atlas, count });
        this.mesh = this.renderer.mesh;

        const random = new SeededRandom(seed);
        const base = new THREE.Color(config.color);
        const gold = new THREE.Color(config.pollenColor);
        const color = new THREE.Color();
        const position = new THREE.Vector3();
        const normal = new THREE.Vector3();

        // Спираль Фибоначчи распределяет символы без скоплений у полюсов.
        const goldenAngle = Math.PI * (3 - Math.sqrt(5));
        for (let i = 0; i < count; i++) {
            const x = 1 - 2 * (i + 0.5) / count;
            const radius = Math.sqrt(1 - x * x);
            const angle = i * goldenAngle;
            const y = radius * Math.cos(angle);
            const z = radius * Math.sin(angle);

            // Сжимаем эллипсоид вдоль Z у линии y = 0, оставляя две доли.
            const groove = Math.exp(-16 * y * y);
            const scale = 1 - grooveDepth * groove;
            position.set(x * length, y * width, z * depth * scale).multiplyScalar(0.5);

            // Нормаль учитывает наклон стенок бороздки.
            const slope = 32 * y * grooveDepth * groove;
            normal.set(
                x / length,
                (y - z * z * slope / scale) / width,
                z / (depth * scale),
            ).normalize();

            const pollen = random.chance(config.pollenFraction * (1 - groove));
            const symbol = pollen ? '✦' : random.chance(0.8) ? '⋆' : '·';
            color.copy(pollen ? gold : base).multiplyScalar(
                random.range(0.78, 1.22) * (1 - 0.72 * groove),
            );
            this.renderer.setParticle(i, {
                position,
                normal,
                color,
                glyphIndex: atlas.getGlyphIndex(symbol),
                size: config.glyphSize * random.range(0.85, 1.15),
            });
        }
        this.renderer.update();
    }

    public dispose(): void {
        this.renderer.dispose();
    }
}
