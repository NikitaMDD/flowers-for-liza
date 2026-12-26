import * as THREE from 'three';
import { SeededRandom } from '../utils/SeededRandom';

// Одна половина рисунка. Переднее крыло перекрывает заднее у основания.
function wingPrint(): THREE.CanvasTexture {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 768;
    const c = canvas.getContext('2d')!;
    const random = new SeededRandom(29);
    function paint(path: string, tips: number[][], spots: number[][]) {
        const edge = new Path2D(path);
        c.save();
        c.clip(edge);
        const g = c.createRadialGradient(8, 382, 8, 8, 382, 535);
        for (const [t, color] of [
            [0, '#16244c'], [0.19, '#3266b2'], [0.46, '#62caff'],
            [0.68, '#a3eaff'], [0.83, '#488ada'], [1, '#172450'],
        ] as const) g.addColorStop(t, color);
        c.fillStyle = g;
        c.fillRect(0, 0, 512, 768);
        for (const [x, y] of tips) {
            c.beginPath();
            c.moveTo(6, 380);
            c.quadraticCurveTo(x * 0.45, 350 + (y - 350) * 0.65, x, y);
            c.lineWidth = 5;
            c.strokeStyle = '#0a326a99';
            c.stroke();
        }
        c.strokeStyle = '#13274f';
        c.lineWidth = 70;
        c.stroke(edge);
        c.lineWidth = 10;
        c.strokeStyle = '#83cfff';
        c.stroke(edge);
        c.fillStyle = '#e0fbff';
        for (const [x, y, r] of spots) {
            c.beginPath();
            c.arc(x, y, r, 0, Math.PI * 2);
            c.fill();
        }
        for (let i = 0; i < 12000; i++) {
            c.fillStyle = random.chance(0.5) ? '#c1ffff3d' : '#12153c33';
            c.fillRect(random.next()*512, random.next()*768, 2, 3);
        }
        c.restore();
    }
    paint('M6 365 Q350 270 415 435 Q489 534 369 565 Q365 648 284 651 Q221 738 143 674 Q37 687 6 365Z',
        [[105,710],[192,710],[293,680],[390,606],[472,510],[469,441]],
        [[110,620,9],[191,671,11],[247,655,8],[327,607,10],[402,524,9]]);
    paint('M5 403 C36 245 295 27 462 32 Q511 35 482 133 L443 303 Q426 418 306 422 Q106 429 5 403Z',
        [[261,46],[403,12],[511,72],[491,178],[475,283],[431,379],[310,444]],
        [[381,71,9],[426,58,8],[465,85,11],[457,145,9],[439,228,8],[415,316,10],[374,381,9]]);
    const map = new THREE.CanvasTexture(canvas);
    map.colorSpace = THREE.SRGBColorSpace;
    return map;
}

export class Butterfly extends THREE.Group {
    private readonly wings: THREE.Mesh[] = [];
    private readonly ink = new THREE.MeshBasicMaterial({ color: '#426494', transparent: true });
    private readonly blue = new THREE.MeshBasicMaterial({
        map: wingPrint(), transparent: true, forceSinglePass: true, side: THREE.DoubleSide, alphaTest: 0.35,
    });

    constructor() {
        super();
        const wing = new THREE.PlaneGeometry(0.88, 1.32, 16, 12);
        const pos = wing.attributes.position;
        for (let i = 0; i < pos.count; i++) {
            const x = pos.getX(i) + 0.44;
            pos.setXYZ(i, x, pos.getY(i), -0.17 * x*x + 0.12 * x * pos.getY(i));
        }
        const body = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 12), this.ink);
        body.scale.set(0.046, 0.32, 0.052);
        this.add(body);
        for (const side of [-1, 1]) {
            const mesh = new THREE.Mesh(wing, this.blue);
            mesh.scale.x = side;
            this.wings.push(mesh);
            const antenna = new THREE.QuadraticBezierCurve3(
                new THREE.Vector3(0, 0.24, 0),
                new THREE.Vector3(side * 0.04, 0.46, 0.12),
                new THREE.Vector3(side * 0.2, 0.54, 0.14),
            );
            this.add(mesh, new THREE.Mesh(new THREE.TubeGeometry(antenna, 10, 0.009, 5), this.ink));
        }
        // Сначала лепестки заполняют глубину даже там, где есть просветы в тексте.
        // Крылья выводим между дальними и ближними буквами.
        for (const mesh of this.children) mesh.renderOrder = -.5;
    }

    private readonly offset = new THREE.Vector3();
    private readonly destination = new THREE.Vector3();
    private readonly tangent = new THREE.Vector3();
    private route?: THREE.CatmullRomCurve3;
    private duration = 0;
    private progress = 1;
    private stop = 0;

    public flutter(): void {
        if (this.progress < 1) return;
        const upper = this.position.x > 0;
        this.stop = (this.stop + 1) % 3;
        const stops = upper
            ? [[0,0,0],[-2.65,.93,.35],[.12,-5.75,.65]]
            : [[0,0,0],[.22,6.43,.2],[2.25,-2.62,-.85]];
        this.destination.fromArray(stops[this.stop]);
        const base = this.position.clone().sub(this.offset);
        const end = base.clone().add(this.destination);
        const v = (x: number,y: number,z: number) => new THREE.Vector3(x,y,z);
        const around = upper && this.stop === 1;
        // Выходим за край венчиков, огибаем заднюю сторону и возвращаемся спереди.
        const waypoints = around ? [
            v(6.85,4.6,1.8), v(7,3.2,-2.2), v(4.3,1.7,-5.2),
            v(0,1.25,-6.2), v(-4.6,2.2,-5.1), v(-6.65,3.4,-1.2),
            v(-5.75,4.2,3.3), v(-2.15,4.95,5.65),
        ] : [
            this.position.clone().lerp(end,.5).add(v(upper ? .15 : -.15,.65,1.55)),
        ];
        this.route = new THREE.CatmullRomCurve3([this.position.clone(), ...waypoints, end]);
        this.duration = around ? 5.8 : 1.95;
        this.progress = 0;
    }

    public fly(dt: number, still: boolean): void {
        if (!this.route) {
            this.position.add(this.offset);
            return;
        }
        this.progress = still ? 1 : Math.min(1,this.progress + dt/this.duration);
        const t = THREE.MathUtils.smoothstep(this.progress,0,1);
        const arc = Math.sin(Math.PI*t);
        // Плавно подмешиваем текущее парение лишь у посадочной точки.
        const target = this.position.add(this.destination);
        this.route.getPointAt(t,this.tangent);
        target.lerp(this.tangent,1-THREE.MathUtils.smoothstep(t,.91,1));
        this.route.getTangentAt(t,this.tangent);
        this.rotation.z -= arc * Math.atan2(this.tangent.x,Math.abs(this.tangent.y)+.08);
        if (this.progress === 1) {
            this.offset.copy(this.destination);
            this.route = undefined;
        }
    }

    public flap(time: number): void {
        const phase = time * 23 + 1.5 * Math.sin(time * 3);
        const sweep = 0.48 + 0.77 * Math.sin(phase);
        for (const wing of this.wings) wing.rotation.y = -wing.scale.x * sweep;
        this.blue.color.setRGB(0.88, 0.92, 1).multiplyScalar(0.88 + 0.2 * Math.cos(phase));
    }

    public dispose(): void {
        const geometries = new Set<THREE.BufferGeometry>();
        for (const child of this.children) if (child instanceof THREE.Mesh) geometries.add(child.geometry);
        for (const geometry of geometries) geometry.dispose();
        this.blue.map?.dispose();
        this.blue.dispose();
        this.ink.dispose();
    }
}
