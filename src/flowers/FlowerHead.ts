import * as THREE from 'three';

import { FlowerCenter } from './FlowerCenter';
import { LilySurface } from '../geometry/LilySurface';
import { Petal } from './Petal';

import { SeededRandom } from '../utils/SeededRandom';

import type { GlyphAtlas } from '../particles/GlyphAtlas';

import type {
    FlowerConfig,
    FlowerPetal,
    PetalPlacement,
} from './types';

import type {
    PointerInteraction,
} from '../controls/types';

export class FlowerHead {
    public readonly group = new THREE.Group();

    public readonly petals: FlowerPetal[] = [];

    public readonly colliders: THREE.Mesh[] = [];

    private readonly atlas: GlyphAtlas;
    private readonly config: FlowerConfig;

    private center: FlowerCenter;

    private bloomProgress = 1;
    private readonly rest = new THREE.Quaternion();
    private swayTime = 2;

    public sway(): void {
        if (this.swayTime >= 2) this.rest.copy(this.group.quaternion);
        this.swayTime = 0;
    }

    constructor(
        atlas: GlyphAtlas,
        config: FlowerConfig,
    ) {
        this.atlas = atlas;
        this.config = config;

        this.createPetals();

        this.center = new FlowerCenter(atlas, config.center, config.seed);
        this.group.add(this.center.group);

        this.setBloomProgress(config.bloomProgress);
    }

    public rebuildCenter(): void {
        this.group.remove(this.center.group);
        this.center.dispose();
        this.center = new FlowerCenter(this.atlas, this.config.center, this.config.seed);
        this.center.setBloomProgress(this.bloomProgress);
        this.group.add(this.center.group);
    }

    private createPetals(): void {
        const random = new SeededRandom(
            this.config.seed,
        );

        this.config.placements.forEach(
            (placement, index) => {
                this.createPetal(
                    placement,
                    index,
                    random,
                );
            },
        );
    }

    private createPetal(
        placement: PetalPlacement,
        index: number,
        random: SeededRandom,
    ): void {
        const config = {
            ...this.config.petals[placement.type],
            seed: this.config.seed + index * 137,
        };

        // Естественная вариативность формы
        config.length *= random.range(0.95, 1.05);
        config.width *= random.range(0.94, 1.06);

        config.curvature += random.range(-0.06, 0.06);
        config.curl += random.range(-0.08, 0.08);
        config.twist += random.range(-0.1, 0.1);

        const petal = new Petal(
            this.atlas,
            config,
            this.config.species === 'lily' ? new LilySurface(config) : undefined,
        );

        const root = new THREE.Group();
        const pivot = new THREE.Group();

        // Перенос основания лепестка к точке вращения
        petal.mesh.position.y = config.length / 2;

        // Расположение вокруг центра цветка
        root.rotation.z = THREE.MathUtils.degToRad(
            placement.angle +
            random.range(-3, 3),
        );

        // Смещение внутренних лепестков вперёд
        root.position.z = placement.offset;

        // Поворот относительно продольной оси
        pivot.rotation.y = THREE.MathUtils.degToRad(
            placement.rotation,
        );

        // Разносим основания по двум кольцам вокруг сердцевины.
        pivot.position.y = placement.type === 'outer' ? 0.16 : 0.09;
        pivot.add(petal.mesh);

        root.add(pivot);

        this.group.add(root);

        this.petals.push({
            petal,
            root,
            pivot,
            placement,
        });

        this.colliders.push(petal.collider);
    }

    public setBloomProgress(progress: number): void {
        this.bloomProgress = THREE.MathUtils.clamp(
            progress,
            0,
            1,
        );

        this.center.setBloomProgress(this.bloomProgress);

        for (const {
            pivot,
            placement,
        } of this.petals) {
            const isOuter =
                placement.type === 'outer';

            const localProgress = isOuter
                ? THREE.MathUtils.smoothstep(
                    this.bloomProgress,
                    0,
                    0.85,
                )
                : THREE.MathUtils.smoothstep(
                    this.bloomProgress,
                    0.15,
                    1,
                );

            const angle = THREE.MathUtils.lerp(
                placement.closedAngle,
                placement.openAngle,
                localProgress,
            );

            pivot.rotation.x =
                THREE.MathUtils.degToRad(angle);

            if (this.config.species === 'lily') {
                // В бутоне лепестки сложены вдоль оси, отгиб нарастает при раскрытии.
                pivot.scale.x = THREE.MathUtils.lerp(0.42, 1, localProgress);
                pivot.scale.z = THREE.MathUtils.lerp(0.14, 1, localProgress);
            }
        }
    }

    public getBloomProgress(): number {
        return this.bloomProgress;
    }

    public update(
        deltaTime: number,
        interaction: PointerInteraction | null,
        activeCollider: THREE.Mesh | null,
    ): void {
        if (this.swayTime < 2) {
            this.swayTime = Math.min(2, this.swayTime + deltaTime);
            const t = this.swayTime;
            const angle = t === 2 ? 0 : 0.2 * Math.exp(-2.8*t) * Math.sin(10*t);
            this.group.quaternion.copy(this.rest);
            this.group.rotateX(angle);
            this.group.rotateY(-0.65 * angle);
        }
        for (const { petal } of this.petals) {
            const isActive =
                petal.collider === activeCollider;

            petal.update(
                deltaTime,
                isActive ? interaction : null,
            );
        }

        this.center.update(deltaTime);
    }

    public dispose(): void {
        for (const { petal } of this.petals) {
            petal.dispose();
        }

        this.center.dispose();
        this.group.clear();

        this.petals.length = 0;
        this.colliders.length = 0;
    }
}