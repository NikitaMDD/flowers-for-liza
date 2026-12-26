import * as THREE from 'three';

import { Anther } from './Anther';
import { StamenCurve } from '../geometry/StamenCurve';

import { GlyphRenderer } from '../particles/GlyphRenderer';
import { ParticlePhysics } from '../particles/ParticlePhysics';

import { flowerWords } from '../config/words';

import type { GlyphAtlas } from '../particles/GlyphAtlas';
import type { StamenConfig } from '../config/stamen';
import type { PointerInteraction } from '../controls/types';

export class Stamen {
    public readonly group = new THREE.Group();

    public readonly curve: StamenCurve;

    private readonly renderer: GlyphRenderer;
    private readonly anther: Anther;
    private readonly physics: ParticlePhysics;

    private readonly config: StamenConfig;

    constructor(
        atlas: GlyphAtlas,
        config: StamenConfig,
        seed: number,
    ) {
        this.config = config;

        this.curve = new StamenCurve(config);

        const count = this.calculateGlyphCount();

        this.renderer = new GlyphRenderer({
            atlas,
            count,
        });

        const uniforms = this.renderer.mesh.material.uniforms;
        uniforms.uAlwaysVisible!.value = true;
        uniforms.uRimStrength!.value = 0.08;
        uniforms.uSpecular!.value = 0.05;

        this.createFilament(atlas, count);

        this.physics = new ParticlePhysics(
            this.renderer.getPositionArray(),
        );

        this.anther = new Anther(atlas, config.anther, seed);

        // Локальная ось Z пыльника совпадает с направлением нити.
        const head = this.anther.mesh;
        this.curve.getPoint(1, head.position);
        head.quaternion.setFromUnitVectors(
            new THREE.Vector3(0, 0, 1),
            this.curve.getTangent(1, new THREE.Vector3()),
        );
        head.rotateY(THREE.MathUtils.degToRad(config.anther.tilt));
        head.translateZ(config.anther.depth * 0.25);

        this.group.add(this.renderer.mesh, head);
    }

    private calculateGlyphCount(): number {
        const length = this.curve.getLength();

        return Math.max(
            2,
            Math.ceil(
                length / this.config.glyphSpacing,
            ) + 1,
        );
    }

    private createFilament(
        atlas: GlyphAtlas,
        count: number,
    ): void {
        const {
            baseColor,
            tipColor,
            glyphSize,
        } = this.config;

        const startColor = new THREE.Color(baseColor);
        const endColor = new THREE.Color(tipColor);

        const position = new THREE.Vector3();
        const color = new THREE.Color();

        const normal = new THREE.Vector3(0, 0, 1);

        const text = flowerWords.personal.join(' · ') + ' · ';

        for (let i = 0; i < count; i++) {
            const t = i / (count - 1);

            this.curve.getPoint(t, position);

            color.lerpColors(
                startColor,
                endColor,
                t,
            );

            const character = text[i % text.length]!;

            this.renderer.setParticle(i, {
                position,
                normal,
                color,

                glyphIndex: atlas.getGlyphIndex(character),

                size: glyphSize * THREE.MathUtils.lerp(1.2, 0.75, t),
            });
        }

        this.renderer.update();
    }

    public update(
        deltaTime: number,
        interaction: PointerInteraction | null,
    ): void {
        if (this.physics.update(deltaTime, interaction)) {
            this.renderer.updatePositions();
        }
    }

    public dispose(): void {
        this.anther.dispose();
        this.renderer.dispose();

        this.group.clear();
    }
}