import { GiftCard } from './GiftCard';
import * as THREE from 'three';
import vertexShader from '../shaders/ribbon/vertex.glsl?raw';
import fragmentShader from '../shaders/ribbon/fragment.glsl?raw';

const { sin, cos, PI } = Math;
type Point = [number, number, number];
type Surface = (t: number, w: number) => Point;

// t идёт вдоль ленты, w — от одного канта до другого.
function fabric(surface: Surface, segments = 96, loop = false): THREE.BufferGeometry {
    const mesh = new THREE.PlaneGeometry(1, 1, segments, 24);
    const position = mesh.getAttribute('position');
    const uv = mesh.getAttribute('uv');
    const shade = new THREE.BufferAttribute(new Float32Array(uv.count), 1);
    for (let i = 0; i < uv.count; i++) {
        const t = uv.getX(i);
        position.setXYZ(i, ...surface(t, 2 * uv.getY(i) - 1));
        // Обратная половина петли находится в тени лицевой.
        shade.setX(i, loop ? 0.21 + 0.79 * THREE.MathUtils.smoothstep(t, 0.32, 0.61) : 1);
    }
    mesh.setAttribute('shade', shade);
    mesh.computeVertexNormals();
    return mesh;
}

function drape(side: number, loop: boolean): THREE.BufferGeometry {
    const left = side < 0;
    const points: Point[] = loop ? [
        [0.09, 0, 0.94], [0.68, -0.16, 0.93], [1.47, -0.33, 0.55],
        [1.88, -0.21, 0.55], [1.97, 0.06, 0.93], [1.72, 0.32, 1.37],
        [1.15, 0.36, 1.47], [0.55, 0.14, 1.32], [0.08, 0, 1.09],
    ] : [
        [0.09, -0.05, 0.94], [0.5, -0.51, 1.25], [0.94, -1.08, 1.42],
        [1.15, -1.76, 1.35], [1.36, -2.29, 1.49],
        ...(left ? [[1.14, -2.97, 1.95], [1.37, -3.58, 1.91], [1.8, -3.89, 1.69]]
                 : [[2.03, -2.72, 1.51], [2.57, -3.08, 1.05], [2.69, -3.58, 0.65]]) as Point[],
    ];
    const curve = new THREE.CatmullRomCurve3(points.map(([x, y, z]) =>
        new THREE.Vector3(side * x * (left ? 1.04 : 1), y + (loop ? x * side * 0.055 : 0), z)));
    const axis = new THREE.Vector3();
    const normal = new THREE.Vector3();
    return fabric((t, w) => {
        const p = curve.getPointAt(t);
        const tangent = curve.getTangentAt(t);
        // Поворот поперечного сечения даёт реальный перекрут свободного конца.
        if (loop) axis.set(0, 1, 0);
        else axis.set(-tangent.y, tangent.x, 0);
        const twist = loop ? 0.18 * sin(2 * PI * t) : side * (0.32 - 3.8 * t + 0.66 * sin(3 * PI * t));
        axis.addScaledVector(tangent, -axis.dot(tangent)).normalize().applyAxisAngle(tangent, twist);
        normal.crossVectors(tangent, axis);
        const open = THREE.MathUtils.smoothstep(loop ? Math.min(t, 1 - t) : t, 0, 0.28);
        const halfWidth = 0.12 + open * 0.22;
        const fold = 0.045 * sin(w * 5 + t * 3) * (1 - 0.8 * open) + 0.085 * open * (1 - w * w);
        p.addScaledVector(axis, w * halfWidth).addScaledVector(normal, fold);
        if (!loop) p.addScaledVector(tangent, t ** 10 * w * 0.19);
        return [p.x, p.y, p.z];
    }, 96, loop);
}

export class SilkRibbon extends THREE.Group {
    public readonly rightLoop: THREE.Mesh;
    public readonly card = new GiftCard();
    private readonly silk: THREE.ShaderMaterial;
    private readonly pieces: THREE.BufferGeometry[] = [];

    constructor(print: THREE.Texture, color: string) {
        super();
        this.add(this.card);
        this.silk = new THREE.ShaderMaterial({
            vertexShader, fragmentShader, side: THREE.DoubleSide,
            uniforms: { uColor: { value: new THREE.Color(color) }, uPrint: { value: print } },
        });
        // Пояс охватывает эллиптическую горловину бумаги.
        this.pieces.push(fabric((t, w) => {
            const a = 2 * PI * t;
            const r = 0.78 + 0.025 * w ** 2 + 0.014 * sin(6 * w + 2 * a);
            return [r * sin(a), w * 0.2, 0.91 * r * cos(a)];
        }));
        for (const side of [-1, 1]) this.pieces.push(drape(side, false), drape(side, true));
        // Центральный узел с продольными заломами.
        this.pieces.push(fabric((t, w) => {
            const a = 2 * PI * t;
            const r = 0.32 - 0.04 * w ** 2 + 0.022 * cos(8 * w + sin(a));
            return [0.29 * w + 0.03 * sin(a), 0.88 * r * sin(a), 1.04 + r * cos(a)];
        }, 48));
        const meshes = this.pieces.map(piece => new THREE.Mesh(piece, this.silk));
        this.rightLoop = meshes[4];
        this.add(...meshes);
    }

    public setColor(color: string): void {
        this.silk.uniforms.uColor!.value.set(color);
    }

    public dispose(): void {
        for (const piece of this.pieces) piece.dispose();
        this.card.dispose();
        this.silk.dispose();
        this.clear();
    }
}
