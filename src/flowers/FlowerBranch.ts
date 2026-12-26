import type { StemPlacement } from '../config/bouquet';
import * as THREE from 'three';

import type { PointerInteraction } from '../controls/types';
import type { GlyphAtlas } from '../particles/GlyphAtlas';
import { Bud } from './Bud';
import { FlowerHead } from './FlowerHead';
import { Stem } from './Stem';
import { StemSegment } from './StemSegment';
import type { FlowerConfig, BranchConfig, FlowerPetal } from './types';

export class FlowerBranch {
    public readonly group = new THREE.Group();
    public readonly petals: FlowerPetal[] = [];
    public readonly colliders: THREE.Mesh[] = [];

    public readonly stem: Stem;
    private readonly stalks: StemSegment[] = [];
    private readonly flowers: { head: FlowerHead; bloom: number; delay: number }[] = [];
    private readonly buds: Bud[] = [];
    private bloomProgress = 1;

    constructor(
        private readonly atlas: GlyphAtlas,
        private readonly config: FlowerConfig,
        placement?: StemPlacement,
    ) {
        this.stem = new Stem(atlas, config.stem, config.seed, placement);
        this.group.add(this.stem.group);
        this.colliders.push(this.stem.trunk.collider, ...this.stem.leaves.map(leaf => leaf.collider));

        config.branches.forEach((branch, index) => this.addBranch(branch, config.seed + index * 997));
        this.setBloomProgress(config.bloomProgress);
    }

    private addBranch(branch: BranchConfig, seed: number): void {
        const start = this.stem.junction;
        const end = new THREE.Vector3(...branch.position);
        const direction = new THREE.Vector3(...branch.direction).normalize();
        const length = start.distanceTo(end);
        // Касательная цветоножки на конце совпадает с осью цветка.
        const curve = new THREE.CubicBezierCurve3(
            start,
            start.clone().lerp(end, 0.28).addScaledVector(THREE.Object3D.DEFAULT_UP, length * 0.16),
            end.clone().addScaledVector(direction, -length * 0.26),
            end,
        );
        const radius = this.config.stem.radius * (branch.bloom === undefined ? 0.5 : 0.65);
        const stalk = new StemSegment(this.atlas, curve, this.config.stem, radius);
        this.stalks.push(stalk);
        this.colliders.push(stalk.collider);
        this.group.add(stalk.group);

        let node: THREE.Group;
        if (branch.bloom === undefined) {
            const bud = new Bud(this.atlas, seed, this.config.species);
            this.buds.push(bud);
            this.colliders.push(bud.collider);
            node = bud.group;
        } else {
            const head = new FlowerHead(this.atlas, { ...this.config, seed });
            this.flowers.push({ head, bloom: branch.bloom, delay: branch.delay ?? 0 });
            this.petals.push(...head.petals);
            this.colliders.push(...head.colliders);
            node = head.group;
        }

        node.position.copy(end);
        node.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), direction);
        node.rotateZ(THREE.MathUtils.degToRad(branch.roll));
        node.scale.setScalar(branch.scale);
        this.group.add(node);
    }

    public headAt(collider: THREE.Mesh): FlowerHead | undefined {
        return this.flowers.find(({ head }) => head.colliders.includes(collider))?.head;
    }

    public rebuildCenter(): void {
        for (const { head } of this.flowers) head.rebuildCenter();
    }

    public setBloomProgress(progress: number): void {
        this.bloomProgress = THREE.MathUtils.clamp(progress, 0, 1);
        for (const { head, delay, bloom } of this.flowers) {
            const local = Math.max(0, (this.bloomProgress - delay) / (1 - delay));
            head.setBloomProgress(local * bloom);
        }
    }

    public getBloomProgress(): number {
        return this.bloomProgress;
    }

    public update(dt: number, pointer: PointerInteraction | null, active: THREE.Mesh | null): void {
        this.stem.update(dt, pointer, active);
        for (const stalk of this.stalks) stalk.update(dt, pointer, active);
        for (const { head } of this.flowers) head.update(dt, pointer, active);
        for (const bud of this.buds) bud.update(dt, pointer, active);
    }

    public dispose(): void {
        this.stem.dispose();
        for (const stalk of this.stalks) stalk.dispose();
        for (const { head } of this.flowers) head.dispose();
        for (const bud of this.buds) bud.dispose();
        this.group.clear();
        this.flowers.length = this.stalks.length = this.buds.length = 0;
        this.petals.length = this.colliders.length = 0;
    }
}
