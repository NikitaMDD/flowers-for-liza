import * as THREE from 'three';
import { ParametricGeometry } from 'three/addons/geometries/ParametricGeometry.js';
import { flowerWords } from '../config/words';
import type { PointerInteraction } from '../controls/types';
import type { Species } from './types';
import type { GlyphAtlas } from '../particles/GlyphAtlas';
import { GlyphRenderer } from '../particles/GlyphRenderer';
import { ParticlePhysics } from '../particles/ParticlePhysics';

export class Bud {
    public readonly group = new THREE.Group();
    public readonly collider: THREE.Mesh<ParametricGeometry, THREE.MeshBasicMaterial>;
    private readonly renderer: GlyphRenderer;
    private readonly physics: ParticlePhysics;

    constructor(atlas: GlyphAtlas, seed: number, species: Species) {
        const lily = species === 'lily';
        const rows = lily ? 46 : 32;
        const length = lily ? 2.14 : 1.48;
        const exponent = lily ? 0.53 : 0.69;
        const columns = 48;
        // Три шва сходятся у заострённого кончика.
        const geometry = new ParametricGeometry((u, v, point) => {
            const angle = 2 * Math.PI * u + 0.55 * v;
            const radius = 0.34 * Math.sin(Math.PI * v) ** exponent
                * (1.15 - 0.42 * v) * (1 - 0.07 * Math.cos(6 * Math.PI * u));
            point.set(radius * Math.cos(angle), radius * Math.sin(angle), length * v);
        }, columns, rows);
        this.collider = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial());
        this.collider.visible = false;
        this.group.add(this.collider);

        const base = new THREE.Color('#689751');
        const blush = new THREE.Color(lily ? '#F9BDCF' : '#F18A9B');
        const tip = new THREE.Color(lily ? '#FFF5EB' : '#FFCEBC');
        const color = new THREE.Color();
        const text = flowerWords.personal.join(' · ') + ' · ';
        const position = new THREE.Vector3();
        const normal = new THREE.Vector3();
        const rings = Array.from({ length: rows - 1 }, (_, i) =>
            Math.round(columns * Math.sin(Math.PI * (i + 1) / rows) ** exponent));
        this.renderer = new GlyphRenderer({ atlas, count: rings.reduce((a, b) => a + b, 0) });
        let index = 0;
        rings.forEach((count, row) => {
            const v = (row + 1) / rows;
            for (let j = 0; j < count; j++) {
                const col = Math.round(j * columns / count);
                const vertex = (row + 1) * (columns + 1) + col;
                position.fromBufferAttribute(geometry.getAttribute('position'), vertex);
                normal.fromBufferAttribute(geometry.getAttribute('normal'), vertex);
                const seam = Math.cos(6 * Math.PI * col / columns);
                color.lerpColors(base, blush, THREE.MathUtils.smoothstep(v + 0.14 * seam, 0.2, 0.78))
                    .lerp(tip, v ** 5).multiplyScalar(1 - 0.22 * seam);
                this.renderer.setParticle(index++, {
                    position, normal, color, size: 0.076,
                    glyphIndex: atlas.getGlyphIndex(text[(seed + j + row * 3) % text.length]!),
                });
            }
        });
        this.renderer.update();
        this.physics = new ParticlePhysics(this.renderer.getPositionArray());
        this.group.add(this.renderer.mesh);
    }

    public update(dt: number, pointer: PointerInteraction | null, active: THREE.Mesh | null): void {
        if (this.physics.update(dt, active === this.collider ? pointer : null)) {
            this.renderer.updatePositions();
        }
    }

    public dispose(): void {
        this.collider.geometry.dispose();
        this.collider.material.dispose();
        this.renderer.dispose();
        this.group.clear();
    }
}
