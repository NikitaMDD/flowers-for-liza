import * as THREE from 'three';
import { arrangement, type BouquetConfig } from '../config/bouquet';
import type { PointerInteraction } from '../controls/types';
import type { GlyphAtlas } from '../particles/GlyphAtlas';
import { WrappingPaper } from './WrappingPaper';
import { FlowerBranch } from './FlowerBranch';
import type { FlowerConfig, FlowerPetal, Species } from './types';

export class Bouquet {
    public readonly group = new THREE.Group();
    public readonly petals: FlowerPetal[] = [];
    public readonly colliders: THREE.Mesh[] = [];
    public readonly paper: WrappingPaper;
    public readonly stems: FlowerBranch[] = [];

    constructor(atlas: GlyphAtlas, presets: Record<Species, FlowerConfig>, settings: BouquetConfig) {
        const { bloomProgress, seed, spread, lilyScale } = settings;
        this.paper = new WrappingPaper(spread, settings.paper);
        this.group.add(this.paper.group);
        arrangement.forEach((placement, index) => {
            const config = structuredClone(presets[placement.species]);
            config.seed += seed + 137 * index;
            config.bloomProgress = bloomProgress;
            config.branches = placement.branches.map(branch => {
                const [x, y, z] = branch.position;
                const scale = placement.species === 'lily' && branch.bloom !== undefined
                    ? branch.scale * lilyScale : branch.scale;
                return { ...branch, position: [x * spread, y, z * spread], scale };
            });

            // В общем плане увеличиваем шаг и кегль вместе, сохраняя читаемость слов.
            for (const petal of Object.values(config.petals)) {
                const factor = placement.species === 'lily' ? 1.45 : 1.57;
                petal.glyphSize *= factor * 1.07;
                petal.letterSpacing *= factor;
                petal.lineSpacing *= factor;
                if (placement.peach) {
                    petal.baseColor = '#C34354';
                    petal.middleColor = '#FF9284';
                    petal.tipColor = '#FFE1CA';
                }
            }
            const { anther } = config.center.stamen;
            anther.count = Math.ceil(anther.count * 0.34);
            if (placement.species === 'lily') {
                // На общем плане мелкие символы сердцевины теряются на светлых лепестках.
                anther.glyphSize *= 2.85;
                config.center.stamen.glyphSize *= 1.65;
                config.center.pistil.glyphSize *= 1.55;
            } else {
                anther.glyphSize *= 1.55;
            }

            // Зелень растёт выше места перевязки и расходится наружу.
            const side = placement.junction[0] < 0 ? 1 : -1;
            config.stem.leaves = config.stem.leaves.slice(-2).map((leaf, i) => ({
                ...leaf,
                t: 0.56 + i * 0.21,
                angle: side * (i ? 56 + index * 1.4 : 32 + index * 3),
                pitch: placement.junction[2] * 26 + (i ? -9 : 12),
                // Широкая пластинка заднего листа поддерживает Граната.
                width: index === 4 && i === 1 ? 1.24 : leaf.width,
                length: index === 4 && i === 1 ? 4.84 : i ? 4.28 : 3.62,
            }));
            const branch = new FlowerBranch(atlas, config, placement);
            // Дополнительный свет для обратной стороны. Через несколько слоёв
            // лепестков дальний текст должен оставаться слабее ближнего.
            for (const { petal } of branch.petals) {
                const uniforms = petal.mesh.material.uniforms;
                uniforms.uTransmission!.value = 0.075;
                uniforms.uFill!.value = placement.species === 'lily' ? 0.69 : 0.57;
            }
            this.stems.push(branch);
            this.group.add(branch.group);
            this.petals.push(...branch.petals);
            this.colliders.push(...branch.colliders);
        });
    }

    public setBloomProgress(progress: number): void {
        for (const stem of this.stems) stem.setBloomProgress(progress);
    }

    public rebuildCenter(): void {
        for (const stem of this.stems) stem.rebuildCenter();
    }

    public update(dt: number, pointer: PointerInteraction | null, active: THREE.Mesh | null): void {
        for (const stem of this.stems) stem.update(dt, pointer, active);
    }

    public dispose(): void {
        for (const stem of this.stems) stem.dispose();
        this.stems.length = this.petals.length = this.colliders.length = 0;
        this.paper.dispose();
        this.group.clear();
    }
}
