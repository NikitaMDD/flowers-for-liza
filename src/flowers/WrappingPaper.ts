import * as THREE from 'three';
import type { BouquetConfig } from '../config/bouquet';
import { flowerWords } from '../config/words';
import vertexShader from '../shaders/paper/vertex.glsl?raw';
import fragmentShader from '../shaders/paper/fragment.glsl?raw';

import { SilkRibbon } from './SilkRibbon';

export const tieHeight = -4.72;
const layers = [
    { color: '#EA9AAF', phase: 0.4, seam: -0.21, height: 0.48, hem: 2.93 },
    { color: '#B44872', phase: 2.3, seam: 0.38, height: 0.07, hem: 2.48 },
    { color: '#E786A7', phase: 4.7, seam: -0.36, height: -0.56, hem: 2.07 },
];

// Печать на бумаге использует одну повторяемую текстуру на все листы.
function createPrint(): THREE.CanvasTexture {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 512;
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Paper texture needs a 2D context');
    context.fillStyle = '#fff';
    context.font = '17px monospace';
    const words = [...flowerWords.personal, ...flowerWords.feelings, ...flowerWords.compliments];
    for (let row = 0; row < 24; row++) {
        let line = '';
        for (let i = 0; i < 10; i++) line += words[(row * 3 + i) % words.length] + ' · ';
        context.fillText(line, 0, (row + 0.78) * canvas.height / 24);
    }
    const texture = new THREE.CanvasTexture(canvas);
    texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
    return texture;
}

function createSheet(index: number, spread: number, folds: number): THREE.BufferGeometry {
    const { phase, seam, height, hem } = layers[index]!;
    const geometry = new THREE.PlaneGeometry(1, 1, 256, 64);
    const uv = geometry.getAttribute('uv');
    const positions = geometry.getAttribute('position');
    const print = new THREE.BufferAttribute(new Float32Array(2 * uv.count), 2);
    const crease = new THREE.BufferAttribute(new Float32Array(uv.count), 1);
    const { sin, cos, abs, PI } = Math;

    for (let i = 0; i < uv.count; i++) {
        const u = uv.getX(i);
        const v = uv.getY(i);
        // Линия сборки проходит по целому ряду вершин. Края заходят друг на друга.
        const waist = 20 / 64;
        const top = v >= waist;
        const t = Math.abs(v - waist) / (top ? 1 - waist : waist);
        const turn = index === 1 ? -1 : 1;
        const start = u * (2 * PI + 0.85) - 0.425 + seam + turn * 0.32;
        const twist = top ? -0.57 * turn : 0.13 * turn;
        const a = start + twist * t;
        const edge = start + twist;
        const corner = 1 - abs(sin(edge * 2 + phase));
        const lip = 1.68 + height + 2.5 * abs(sin(edge)) ** 1.2
            + 0.81 * corner + 0.17 * sin(5 * edge + phase) + 0.67 * sin(edge) * turn;
        const rise = top ? lip : -hem - 0.32 * sin(3 * edge + phase) - 0.19 * cos(7 * edge);
        const y = tieHeight + rise * t;
        const h = Math.abs(rise * t);
        const flare = top
            ? (1.64 - 0.119 * h) * h * spread
            : (0.37 + index * 0.095) * h;
        const radius = 0.47 + index * 0.085 + flare;

        // Крупные складки расходятся от перевязки, мелкие заломы затухают у края.
        const bias = a + 0.072 * sin(phase + 3 * a + 3 * t) + 0.04 * cos(4 * a - 5 * t);
        const ridge = 1 - 2 * abs(sin(5 * bias + phase + 0.42 * sin(3 * a)));
        const ripple = 0.35 * sin(17 * bias + phase) + 0.15 * sin(29 * a - 2 * t);
        const fold = ridge + ripple * (1 - 0.45 * t);
        const r = radius + folds * (0.047 + (top ? 0.36 : 0.35) * t) * fold + 0.12 * turn * (u - 0.5);
        // Внутри пояса бумага плотно сжата, выше и ниже складки расправляются.
        const neck = THREE.MathUtils.lerp(Math.min(r, 0.54 + index * 0.1), r,
            THREE.MathUtils.smoothstep(h, 0.19, 0.62));
        positions.setXYZ(i, neck * sin(a), y, neck * cos(a) * 0.91);
        crease.setX(i, fold * folds);
        // Развёртка конуса удерживает масштаб шрифта при сужении листа.
        const arc = (u - 0.5) * (2 * PI + 0.85) * (top ? 0.8 : 0.48) + (top ? PI : 0);
        const slant = Math.hypot(radius, rise * t);
        print.setXY(i, slant * sin(arc) * 0.36 + phase, (top ? 1 : -1) * slant * cos(arc) * 0.36);
    }
    geometry.setAttribute('crease', crease);
    geometry.setAttribute('paperUV', print);
    geometry.computeVertexNormals();
    return geometry;
}

export class WrappingPaper {
    public readonly group = new THREE.Group();
    private readonly print = createPrint();
    private readonly sheets: THREE.BufferGeometry[] = [];
    private readonly materials: THREE.ShaderMaterial[] = [];

    private readonly opacity = { value: 0 };
    public readonly outerSheet: THREE.Mesh;
    public readonly ribbon: SilkRibbon;
    private folds: number;

    constructor(private readonly spread: number, paper: BouquetConfig['paper']) {
        this.ribbon = new SilkRibbon(this.print, paper.ribbonColor);
        this.ribbon.position.y = tieHeight;
        this.ribbon.visible = paper.ribbon;
        this.opacity.value = paper.opacity;
        this.folds = paper.folds;
        this.group.visible = paper.enabled;
        layers.forEach((layer, index) => {
            const geometry = createSheet(index, spread, paper.folds);
            this.sheets.push(geometry);
            // Сначала дальние стороны от внешней к внутренней, затем ближние наоборот.
            for (const side of [THREE.BackSide, THREE.FrontSide]) {
                const material = new THREE.ShaderMaterial({
                    vertexShader, fragmentShader, side,
                    transparent: true,
                    depthWrite: false,
                    uniforms: {
                        uPrint: { value: this.print },
                        uColor: { value: new THREE.Color(layer.color) },
                        uOpacity: this.opacity,
                    },
                });
                const mesh = new THREE.Mesh(geometry, material);
                mesh.renderOrder = side === THREE.BackSide ? layers.length - index : layers.length + 1 + index;
                this.materials.push(material);
                this.group.add(mesh);
            }
        });
        this.outerSheet = this.group.children[0] as THREE.Mesh;
        this.group.add(this.ribbon);
    }

    public updateSettings(paper: BouquetConfig['paper']): void {
        this.group.visible = paper.enabled;
        this.opacity.value = paper.opacity;
        this.ribbon.visible = paper.ribbon;
        this.ribbon.setColor(paper.ribbonColor);
        if (this.folds === paper.folds) return;
        this.folds = paper.folds;
        this.sheets.forEach((previous, index) => {
            const next = createSheet(index, this.spread, this.folds);
            for (const mesh of this.group.children) {
                if (mesh instanceof THREE.Mesh && mesh.geometry === previous) mesh.geometry = next;
            }
            this.sheets[index] = next;
            previous.dispose();
        });
    }

    public dispose(): void {
        for (const material of this.materials) material.dispose();
        for (const sheet of this.sheets) sheet.dispose();
        this.ribbon.dispose();
        this.print.dispose();
        this.group.clear();
    }
}
