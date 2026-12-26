import * as THREE from 'three';

import {
    ParametricGeometry,
} from 'three/addons/geometries/ParametricGeometry.js';

import { PetalSurface } from '../geometry/PetalSurface';

import { GlyphRenderer } from '../particles/GlyphRenderer';

import { ParticlePhysics } from '../particles/ParticlePhysics';

import { flowerWords } from '../config/words';

import type { GlyphAtlas } from '../particles/GlyphAtlas';
import type { SeededPetalConfig } from '../config/petal';

import type {
    PointerInteraction,
} from '../controls/types';

export class Petal {
    public readonly mesh: GlyphRenderer['mesh'];

    public readonly collider: THREE.Mesh<
        ParametricGeometry,
        THREE.MeshBasicMaterial
    >;

    private turnDelta = 0;
    private readonly transmittedMaterial: THREE.ShaderMaterial;
    private readonly renderer: GlyphRenderer;
    private readonly surface: PetalSurface;
    private readonly physics: ParticlePhysics;

    private readonly config: SeededPetalConfig;

    private readonly words = [
        ...flowerWords.personal,
        ...flowerWords.compliments,
        ...flowerWords.feelings,
    ];

    constructor(
        atlas: GlyphAtlas,
        config: SeededPetalConfig,
        surface = new PetalSurface(config),
    ) {
        this.config = config;

        this.surface = surface;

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

        this.mesh.material.uniforms.uDoubleSided!.value = true;

        this.mesh.material.uniforms.uTransmission = { value: 0.24 };

        // До основных букв рисуем только те фрагменты, которые лежат
        // за ближайшей поверхностью. Геометрия, атлас и освещение общие.
        this.transmittedMaterial = new THREE.ShaderMaterial({
            vertexShader: this.mesh.material.vertexShader,
            fragmentShader: this.mesh.material.fragmentShader,
            uniforms: this.mesh.material.uniforms,
            defines: { TRANSMITTED_GLYPHS: 1 },
            transparent: true,
            depthFunc: THREE.GreaterDepth,
            depthWrite: false,
        });
        const transmitted = new THREE.Mesh(this.mesh.geometry, this.transmittedMaterial);
        transmitted.frustumCulled = false;
        transmitted.renderOrder = -1;
        // Первый проход задаёт ориентацию для обоих слоёв. Небольшой запас
        // у вертикали не даёт строке переворачиваться от покачивания цветка.
        const axis = new THREE.Vector3();
        let target: number | undefined;
        let progress = 0;
        transmitted.onBeforeRender = (_, __, camera) => {
            const direction = axis.setFromMatrixColumn(this.mesh.matrixWorld, 0)
                .transformDirection(camera.matrixWorldInverse).x;
            if (target === undefined) progress = target = direction < 0 ? 1 : 0;
            if (Math.abs(direction) > .045) target = direction < 0 ? 1 : 0;
            const step = this.turnDelta / .32;
            progress += THREE.MathUtils.clamp(target - progress, -step, step);
            this.mesh.material.uniforms.uTurn.value = THREE.MathUtils.smoothstep(progress, 0, 1);
            this.turnDelta = 0;
        };
        this.mesh.add(transmitted);

        const position = new THREE.Vector3();
        const normal = new THREE.Vector3();
        const color = new THREE.Color();

        let index = 0;

        for (const row of rows) {
            const text = this.createRowText(
                row.count,
                row.rowIndex,
            );

            for (let i = 0; i < row.count; i++) {
                const u = (i + 0.5) / row.count;
                const v = row.v;

                this.surface.getPoint(u, v, position);
                this.surface.getNormal(u, v, normal);
                this.surface.getColor(u, v, color);

                this.renderer.setParticle(index, {
                    position,
                    normal,
                    color,
                    glyphIndex: atlas.getGlyphIndex(text[i]!),
                    reverseGlyphIndex: atlas.getGlyphIndex(text[row.count - 1 - i]!),
                    size: config.glyphSize,
                });

                index++;
            }
        }

        this.renderer.update();

        this.physics = new ParticlePhysics(
            this.renderer.getPositionArray(),
        );

        this.collider = this.createCollider();
    }

    private createRows() {
        const rows = [];

        const rowCount = Math.max(
            1,
            Math.floor(
                this.config.length /
                this.config.lineSpacing,
            ),
        );

        for (let i = 0; i < rowCount; i++) {
            const v = (i + 0.5) / rowCount;

            const width = this.surface.getWidth(v);

            const count = Math.max(
                1,
                Math.floor(
                    width / this.config.letterSpacing,
                ),
            );

            if (count < 3) continue;

            rows.push({
                v,
                count,
                rowIndex: i,
            });
        }

        return rows;
    }

    private createRowText(
        count: number,
        rowIndex: number,
    ): string[] {
        const characters: string[] = [];

        while (characters.length < count) {
            const remaining = count - characters.length;

            const availableWords = this.words.filter(
                word => word.length <= remaining,
            );

            if (!availableWords.length) {
                break;
            }

            const wordIndex =
                (this.config.seed + rowIndex + characters.length * 7) %
                availableWords.length;

            const word = availableWords[wordIndex]!;

            characters.push(...word);

            if (characters.length < count) {
                characters.push(' ');
            }
        }

        while (characters.length < count) {
            characters.push('·');
        }

        return characters;
    }

    private createCollider() {
        const geometry = new ParametricGeometry(
            (u, v, target) => {
                this.surface.getPoint(u, v, target);
            },
            32,
            48,
        );

        geometry.computeBoundingBox();
        const material = new THREE.MeshBasicMaterial({
            side: THREE.DoubleSide,
            // Непрозрачный проход заполняет только глубину до отрисовки букв.
            colorWrite: false,
            polygonOffset: true,
            polygonOffsetFactor: 1,
            polygonOffsetUnits: 2,
        });

        const collider = new THREE.Mesh(
            geometry,
            material,
        );

        this.mesh.add(collider);

        return collider;
    }

    public update(
        deltaTime: number,
        pointer: PointerInteraction | null,
    ): void {
        this.turnDelta = deltaTime;
        if (this.physics.update(deltaTime, pointer)) {
            this.renderer.updatePositions();
        }
    }

    public dispose(): void {
        this.collider.geometry.dispose();
        this.collider.material.dispose();

        this.transmittedMaterial.dispose();
        this.renderer.dispose();
    }
}