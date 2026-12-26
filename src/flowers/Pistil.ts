import * as THREE from 'three';

import type { PistilConfig } from '../config/pistil';
import { flowerWords } from '../config/words';
import type { GlyphAtlas } from '../particles/GlyphAtlas';
import { GlyphRenderer } from '../particles/GlyphRenderer';
import type { GlyphParticle } from '../particles/types';
import { SeededRandom } from '../utils/SeededRandom';

export class Pistil {
    public readonly mesh: GlyphRenderer['mesh'];
    private readonly renderer: GlyphRenderer;

    constructor(atlas: GlyphAtlas, config: PistilConfig, seed: number) {
        const random = new SeededRandom(seed ^ 0x713b);
        const particles: GlyphParticle[] = [];
        const { length, bend, glyphSpacing, glyphSize } = config;
        const tip = new THREE.Vector3(0, bend, length);
        const style = new THREE.CubicBezierCurve3(
            new THREE.Vector3(),
            new THREE.Vector3(0, 0, length * 0.4),
            new THREE.Vector3(0, bend, length * 0.8),
            tip,
        );

        const base = new THREE.Color(config.baseColor);
        const end = new THREE.Color(config.tipColor);
        const text = flowerWords.personal.join(' · ') + ' · ';
        const steps = Math.ceil(style.getLength() / glyphSpacing);
        for (let i = 0; i <= steps; i++) {
            const t = i / steps;
            particles.push({
                position: style.getPointAt(t),
                normal: style.getTangentAt(t),
                color: base.clone().lerp(end, t).multiplyScalar(0.78),
                glyphIndex: atlas.getGlyphIndex(text[i % text.length]!),
                size: glyphSize * THREE.MathUtils.lerp(1.1, 0.84, t),
            });
        }

        // Разводим лопасти между тычинками, сохраняя общее основание.
        for (let i = 0; i < 3; i++) {
            const angle = THREE.MathUtils.degToRad(i * 120 + random.range(-6, 6));
            this.addLobe(particles, atlas, config.stigma, tip, angle, random);
        }

        this.renderer = new GlyphRenderer({ atlas, count: particles.length });
        this.mesh = this.renderer.mesh;
        const uniforms = this.mesh.material.uniforms;
        uniforms.uAlwaysVisible!.value = true;
        uniforms.uRimStrength!.value = 0.06;
        uniforms.uSpecular!.value = 0.05;
        particles.forEach((particle, i) => this.renderer.setParticle(i, particle));
        this.renderer.update();
    }

    private addLobe(
        particles: GlyphParticle[],
        atlas: GlyphAtlas,
        config: PistilConfig['stigma'],
        tip: THREE.Vector3,
        angle: number,
        random: SeededRandom,
    ): void {
        const outward = new THREE.Vector3(-Math.sin(angle), Math.cos(angle), 0);
        const side = new THREE.Vector3(Math.cos(angle), Math.sin(angle), 0);
        const spread = config.spread * random.range(0.94, 1.06);
        const height = config.height * random.range(0.9, 1.1);
        const curl = spread * random.range(0.13, 0.31);
        const point = (r: number, z: number) => tip.clone()
            .addScaledVector(side, curl * r * r)
            .addScaledVector(outward, spread * r)
            .addScaledVector(new THREE.Vector3(0, 0, 1), height * z);
        const curve = new THREE.CubicBezierCurve3(
            tip, point(0.18, 0.95), point(0.74, 1.3), point(1, 0.7),
        );

        const base = new THREE.Color(config.color);
        const edge = new THREE.Color(config.edgeColor);
        const spacing = config.glyphSize * 0.45;
        const rows = Math.ceil(curve.getLength() / spacing);

        // Овальные сечения расширяются к кончику и скругляются на конце.
        for (let i = 1; i <= rows; i++) {
            const t = i / rows;
            const center = curve.getPointAt(t);
            const tangent = curve.getTangentAt(t);
            const up = side.clone().cross(tangent).normalize();
            const across = tangent.cross(up);
            const radius = config.radius * (0.32 + t) * Math.sqrt(1 - t ** 6);
            const count = Math.max(1, Math.ceil(2 * Math.PI * radius / spacing));
            for (let j = 0; j < count; j++) {
                const a = 2 * Math.PI * (j + 0.5 * (i % 2)) / count;
                const x = Math.cos(a);
                const y = Math.sin(a);
                particles.push({
                    position: center.clone()
                        .addScaledVector(across, x * radius)
                        .addScaledVector(up, y * radius * 0.6),
                    normal: across.clone().multiplyScalar(x * 0.6).addScaledVector(up, y).normalize(),
                    color: base.clone().lerp(edge, t * t),
                    glyphIndex: atlas.getGlyphIndex(random.chance(0.15) ? '✦' : random.chance(0.6) ? '⋆' : '·'),
                    size: config.glyphSize * random.range(0.85, 1.15),
                });
            }
        }
    }

    public dispose(): void {
        this.renderer.dispose();
    }
}
