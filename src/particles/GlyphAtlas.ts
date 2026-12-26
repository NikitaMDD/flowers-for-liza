import * as THREE from 'three';

import { glyphAtlasConfig } from '../config/particles';

export class GlyphAtlas {
    public readonly texture: THREE.CanvasTexture;
    public readonly gridSize: number;

    private readonly canvas: HTMLCanvasElement;
    private readonly context: CanvasRenderingContext2D;

    private readonly glyphMap = new Map<string, number>();

    constructor(glyphs: readonly string[]) {
        if (!glyphs.length) {
            throw new Error('Glyph atlas cannot be empty');
        }

        const uniqueGlyphs = [...new Set(glyphs)];

        this.gridSize = Math.ceil(Math.sqrt(uniqueGlyphs.length));

        this.canvas = document.createElement('canvas');

        const size = this.gridSize * glyphAtlasConfig.cellSize;

        this.canvas.width = size;
        this.canvas.height = size;

        const context = this.canvas.getContext('2d');

        if (!context) {
            throw new Error('Failed to create canvas context');
        }

        this.context = context;

        this.setupContext();
        this.drawGlyphs(uniqueGlyphs);

        this.texture = this.createTexture();
    }

    private setupContext(): void {
        const {
            fontWeight,
            fontSize,
            fontFamily,
        } = glyphAtlasConfig;

        this.context.font =
            `${fontWeight} ${fontSize}px ${fontFamily}`;

        this.context.fillStyle = '#ffffff';
        this.context.textAlign = 'center';
        this.context.textBaseline = 'middle';
    }

    private drawGlyphs(glyphs: readonly string[]): void {
        const { cellSize } = glyphAtlasConfig;

        glyphs.forEach((glyph, index) => {
            const column = index % this.gridSize;
            const row = Math.floor(index / this.gridSize);

            const x = column * cellSize + cellSize / 2;
            const y = row * cellSize + cellSize / 2;

            this.context.fillText(glyph, x, y);

            this.glyphMap.set(glyph, index);
        });
    }

    private createTexture(): THREE.CanvasTexture {
        const texture = new THREE.CanvasTexture(this.canvas);

        texture.minFilter = THREE.LinearMipmapLinearFilter;
        texture.magFilter = THREE.LinearFilter;

        texture.generateMipmaps = true;

        texture.wrapS = THREE.ClampToEdgeWrapping;
        texture.wrapT = THREE.ClampToEdgeWrapping;

        return texture;
    }

    public getGlyphIndex(glyph: string): number {
        const index = this.glyphMap.get(glyph);

        if (index === undefined) {
            throw new Error(`Unknown glyph: ${glyph}`);
        }

        return index;
    }

    public getCanvas(): HTMLCanvasElement {
        return this.canvas;
    }

    public dispose(): void {
        this.texture.dispose();
        this.canvas.remove();
    }
}