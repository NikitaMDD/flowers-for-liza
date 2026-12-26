import * as THREE from 'three';

import type { StemConfig } from '../config/stem';
import { flowerWords } from '../config/words';
import type { PointerInteraction } from '../controls/types';
import type { GlyphAtlas } from '../particles/GlyphAtlas';
import { GlyphRenderer } from '../particles/GlyphRenderer';
import { ParticlePhysics } from '../particles/ParticlePhysics';

export class StemSegment {
    public readonly group = new THREE.Group();
    public readonly collider: THREE.Mesh<THREE.TubeGeometry, THREE.MeshBasicMaterial>;

    private readonly renderer: GlyphRenderer;
    private readonly physics: ParticlePhysics;

    constructor(
        atlas: GlyphAtlas,
        curve: THREE.CubicBezierCurve3,
        config: StemConfig,
        radius = config.radius,
    ) {
        const { glyphSize } = config;
        const rows = Math.ceil(curve.getLength() / (glyphSize * 0.7));
        const columns = Math.ceil(2 * Math.PI * radius / (glyphSize * 0.54));
        const tube = new THREE.TubeGeometry(curve, rows, radius, columns, false);
        this.collider = new THREE.Mesh(tube, new THREE.MeshBasicMaterial());
        this.collider.visible = false;
        this.group.add(this.collider);

        this.renderer = new GlyphRenderer({ atlas, count: (rows + 1) * columns });
        const base = new THREE.Color(config.baseColor);
        const tip = new THREE.Color(config.tipColor);
        const text = flowerWords.personal.join(' · ') + ' · ';
        const position = new THREE.Vector3();
        const normal = new THREE.Vector3();
        const color = new THREE.Color();

        for (let i = 0; i <= rows; i++) {
            for (let j = 0; j < columns; j++) {
                // TubeGeometry дублирует последнюю вершину на шве.
                const index = i * (columns + 1) + j;
                position.fromBufferAttribute(tube.getAttribute('position'), index);
                normal.fromBufferAttribute(tube.getAttribute('normal'), index);
                color.lerpColors(base, tip, i / rows).multiplyScalar(j % 4 === 0 ? 1.3 : 1);
                const letter = text[(rows - i + j * 5) % text.length]!;
                this.renderer.setParticle(i * columns + j, {
                    position, normal, color, size: glyphSize,
                    glyphIndex: atlas.getGlyphIndex(letter),
                });
            }
        }

        this.renderer.update();
        this.physics = new ParticlePhysics(this.renderer.getPositionArray());
        this.group.add(this.renderer.mesh);
        StemSegment.applyGreenLighting(this.renderer.mesh.material);
    }

    public static applyGreenLighting(material: THREE.ShaderMaterial): void {
        material.uniforms.uRimColor!.value.set('#94DA92');
        material.uniforms.uRimStrength!.value = 0.24;
        material.uniforms.uSpecular!.value = 0.08;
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
