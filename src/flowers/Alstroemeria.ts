import { alstroemeriaConfig } from '../config/flowers/alstroemeria';
import type { GlyphAtlas } from '../particles/GlyphAtlas';
import { FlowerBranch } from './FlowerBranch';

export class Alstroemeria extends FlowerBranch {
    constructor(atlas: GlyphAtlas, config = alstroemeriaConfig) {
        super(atlas, config);
    }
}
