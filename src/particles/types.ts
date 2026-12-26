import type { Color, Vector3 } from 'three';

import type { GlyphAtlas } from './GlyphAtlas';

export interface GlyphRendererOptions {
    atlas: GlyphAtlas;
    count: number;
}

export interface GlyphParticle {
    position: Vector3;
    normal?: Vector3;
    color: Color;
    glyphIndex: number;
    reverseGlyphIndex?: number;
    size: number;
}