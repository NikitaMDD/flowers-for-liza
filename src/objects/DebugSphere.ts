import * as THREE from 'three';

import { flowerWords } from '../config/words';

import { GlyphRenderer } from '../particles/GlyphRenderer';

import type { GlyphAtlas } from '../particles/GlyphAtlas';

import { ParticlePhysics } from '../particles/ParticlePhysics';

import type {
    PointerInteraction,
} from '../controls/types';

export class DebugSphere {
    public readonly mesh: GlyphRenderer['mesh'];

    private readonly renderer: GlyphRenderer;

    private readonly radius = 1.8;
    private readonly glyphSize = 0.085;

    private readonly letterSpacing = 0.04;
    private readonly lineSpacing = 0.065;

    private readonly words = [
        ...flowerWords.personal,
        ...flowerWords.compliments,
        ...flowerWords.feelings,
    ];

    private readonly physics: ParticlePhysics;

    public readonly collider: THREE.Sphere;

    constructor(atlas: GlyphAtlas) {
        const rows = this.createRows();

        const count = rows.reduce(
            (sum, row) => sum + row.count,
            0,
        );

        this.renderer = new GlyphRenderer({
            atlas,
            count,
        });

        this.mesh = this.renderer.mesh;

        const position = new THREE.Vector3();
        const color = new THREE.Color();

        const bottomColor = new THREE.Color('#8F174D');
        const middleColor = new THREE.Color('#F25291');
        const topColor = new THREE.Color('#FFE5E9');

        let index = 0;

        for (const row of rows) {
            const text = this.createRowText(row.count);
            const rowOffset = Math.random() * Math.PI * 2;

            for (let i = 0; i < row.count; i++) {
                const theta =
                    (i / row.count) * Math.PI * 2 + rowOffset;

                const x = row.radius * Math.sin(theta);
                const y = row.y;
                const z = row.radius * Math.cos(theta);

                position.set(x, y, z);

                const progress = (y / this.radius + 1) / 2;

                if (progress < 0.5) {
                    color.lerpColors(
                        bottomColor,
                        middleColor,
                        progress * 2,
                    );
                } else {
                    color.lerpColors(
                        middleColor,
                        topColor,
                        (progress - 0.5) * 2,
                    );
                }

                this.renderer.setParticle(index, {
                    position,
                    color,
                    glyphIndex: atlas.getGlyphIndex(text[i]!),
                    size: this.glyphSize,
                });

                index++;
            }
        }

        this.renderer.update();

        this.physics = new ParticlePhysics(
            this.renderer.getPositionArray(),
        );

        this.collider = new THREE.Sphere(
            new THREE.Vector3(0, 0, 0),
            this.radius,
        );
    }

    private createRows() {
        const rows = [];

        const rowCount = Math.floor(
            Math.PI * this.radius / this.lineSpacing,
        );

        for (let i = 0; i < rowCount; i++) {
            const phi =
                ((i + 0.5) / rowCount - 0.5) * Math.PI;

            const radius = this.radius * Math.cos(phi);
            const y = this.radius * Math.sin(phi);

            const circumference = 2 * Math.PI * radius;

            const count = Math.floor(
                circumference / this.letterSpacing,
            );

            if (count < 4) {
                continue;
            }

            rows.push({
                radius,
                y,
                count,
            });
        }

        return rows;
    }

    private createRowText(count: number): string[] {
        const characters: string[] = [];

        while (characters.length < count) {
            const remaining = count - characters.length;

            const availableWords = this.words.filter(
                (word) => word.length + 1 <= remaining,
            );

            if (!availableWords.length) {
                break;
            }

            const word = availableWords[
                Math.floor(Math.random() * availableWords.length)
                ]!;

            characters.push(...word, ' ');
        }

        while (characters.length < count) {
            characters.push(' ');
        }

        return characters;
    }

    public dispose(): void {
        this.renderer.dispose();
    }

    public update(
        deltaTime: number,
        pointer: PointerInteraction | null,
    ): void {
        this.physics.update(deltaTime, pointer);

        this.renderer.updatePositions();
    }
}