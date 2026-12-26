import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export const names = ['Ризотто', 'Бодхи', 'Гранат', 'Чекушка'] as const;
export type Pet = typeof names[number];
const { sin, cos, PI } = Math;
const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

// Сечения вдоль позвоночника. У хвоста свой шарнир и сужение к кончику.
function skin(pet: Pet, tail: boolean): THREE.BufferGeometry {
    const dark = pet === 'Гранат' || pet === 'Чекушка';
    const base = new THREE.Color(pet === 'Ризотто' ? '#efbd53' : pet === 'Бодхи' ? '#df853e' : '#272337');
    const ink = new THREE.Color(dark ? '#ec5325' : pet === 'Бодхи' ? '#39222a' : '#693c29');
    const cream = new THREE.Color(dark ? '#352338' : '#ffddba');
    const geo = new THREE.PlaneGeometry(1, 1, 64, 32);
    const { position, uv } = geo.attributes;
    const colors = [];
    const curve = new THREE.CatmullRomCurve3(tail
        ? [v(0,0,0), v(.29,0,-.05), v(.55,.02,-.26), v(.54,.06,-.55), v(.28,.11,-.68)]
        : [v(-.49,.03,0), v(-.2,0,.03), v(.13,0,0), v(.44,0,0)]);
    for (let i = 0; i < position.count; i++) {
        const t = uv.getX(i), a = uv.getY(i) * 2 * PI;
        const p = curve.getPointAt(t);
        const dir = curve.getTangentAt(t);
        const r = tail
            ? (.096 + (dark ? .012 : .075) * sin(PI*t)) * (1 - t**1.65)
            : .097 + (dark ? .053 : .084) * sin(PI*t);
        p.addScaledVector(v(-dir.z, 0, dir.x), cos(a)*r);
        p.y += sin(a)*r*.83;
        position.setXYZ(i, p.x, p.y, p.z);
        const spotted = cos(t*37 + 2*sin(a*4)) + sin(a*8 + 1.4*sin(t*19)) > 1.05;
        const stripe = cos(t*(tail ? 32 : 15) + .43*sin(a*3)) > -.1;
        const mark = pet === 'Ризотто' ? spotted : pet === 'Бодхи' ? stripe : sin(a) < .32 && sin(a) > -.55;
        const color = (mark ? ink : tail && !dark && t > .32 ? cream : base).clone();
        if (sin(a) < -.58) color.lerp(cream, .92);
        colors.push(color.r, color.g, color.b);
    }
    geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    geo.computeVertexNormals();
    return geo;
}

export class Lizard extends THREE.Group {
    public readonly head = new THREE.Group();
    private readonly body = new THREE.Group();
    private readonly eyes = new THREE.Group();
    private readonly tail: THREE.Mesh;
    private reaction = 4;
    private readonly limbs: THREE.Mesh;
    private readonly buildLegs: (grip: (point: THREE.Vector3) => THREE.Vector3) => THREE.Mesh;
    private readonly material: THREE.MeshPhongMaterial;

    constructor(public readonly pet: Pet) {
        super();
        const dark = pet === 'Гранат' || pet === 'Чекушка';
        const gold = pet === 'Ризотто';
        const tone = dark ? '#342637' : gold ? '#edbb55' : '#dd8846';
        const foot = dark ? '#674254' : gold ? '#dfa568' : '#e5a078';
        this.material = new THREE.MeshPhongMaterial({
            vertexColors: true, shininess: dark ? 46 : 14, specular: dark ? 0x565467 : 0x27201f,
            // Рисуем после дальних букв, до ближних и полупрозрачной бумаги.
            side: THREE.DoubleSide, transparent: true, forceSinglePass: true,
        });
        // Объединяем неподвижные детали каждой части, включая пальцы и глаза.
        const pieces: THREE.BufferGeometry[] = [];
        const oval = (center: THREE.Vector3, x: number, y: number, z: number, color: string) => {
            const shape = y < .06 && color === foot ? new THREE.SphereGeometry(1, 8, 5) : new THREE.SphereGeometry(1, 16, 10);
            shape.scale(x,y,z).translate(center.x, center.y, center.z);
            const rgb = new THREE.Color(color);
            const attr = new THREE.BufferAttribute(new Float32Array(shape.attributes.position.count * 3), 3);
            for (let j = 0; j < attr.count; j++) attr.setXYZ(j, rgb.r, rgb.g, rgb.b);
            shape.setAttribute('color', attr);
            pieces.push(shape);
            return shape;
        };
        const bone = (a: THREE.Vector3, b: THREE.Vector3, radius: number) => {
            const mid = a.clone().lerp(b,.5);
            const q = new THREE.Quaternion().setFromUnitVectors(v(1,0,0), b.clone().sub(a).normalize());
            oval(v(0,0,0), a.distanceTo(b)*.55 + radius*.36, radius, radius, foot)
                .applyQuaternion(q).translate(mid.x, mid.y, mid.z);
        };
        const finish = () => {
            const mesh = new THREE.Mesh(mergeGeometries(pieces), this.material);
            for (const piece of pieces) piece.dispose();
            pieces.length = 0;
            return mesh;
        };
        pieces.push(skin(pet, false));
        this.body.add(finish());
        this.limbs = new THREE.Mesh(new THREE.BufferGeometry(),this.material);
        this.body.add(this.limbs);
        this.buildLegs = grip => {
            for (const side of [-1,1]) {
                for (const end of [-1,1]) {
                    const hip = v(end*.28,-.015,side*.105);
                    // На тонком крае ткани лапа огибает кромку. Оставляем
                    // запястье снаружи, а пальцы прижимаем к поверхности.
                    const elbow = v(end*.16,-.075,side*(dark ? .274 : .32));
                    const contact = grip(v(end*.38,dark ? -.18 : -.28,side*.31));
                    const wrist = contact.clone();
                    if (dark) wrist.y += .035;
                    else {
                        wrist.z += side*.075;
                        wrist.y -= .025;
                    }
                    bone(hip,elbow,.067);
                    oval(elbow,.055,.054,.056,foot);
                    bone(elbow,wrist,.05);
                    oval(wrist,.056,.037,.048,foot);
                    for (let j = -2; j <= 2; j++) {
                        const fan = .113*sin(j*.59);
                        const reach = .118*cos(j*.59);
                        const toe = dark
                            ? wrist.clone().add(v(end*reach,-.035,side*fan))
                            : wrist.clone().add(v(end*fan,-reach,0));
                        const tip = grip(toe);
                        if (dark) tip.y += .012;
                        else tip.z += side*.018;
                        bone(wrist,tip,.017);
                        oval(tip,.018,.014,.017,foot);
                    }
                }
            }
            return finish();
        };
        this.tail = new THREE.Mesh(skin(pet,true),this.material);
        this.tail.position.x = .42;
        this.body.add(this.tail);
        this.head.position.set(-.37,.035,0);
        oval(v(-.14,.015,0),.245,.164,.203,tone);
        oval(v(-.29,-.027,0),.17,.102,.153,tone);
        oval(v(-.235,-.087,0),.215,.065,.158,dark ? '#c7472b' : '#f7d8ac');
        for (const side of [-1,1]) {
            oval(v(-.41,.016,side*.071),.016,.014,.014,'#321a20');
            if (gold) for (let i=0; i<4; i++) {
                oval(v(-.045-i*.067,.15-i*i*.006,side*(.064+.025*sin(i*3.8))),.026,.018,.024,'#80452b');
            }
        }
        this.head.add(finish());
        this.eyes.position.set(-.22,.058,0);
        for (const side of [-1,1]) {
            oval(v(0,0,side*.168),.081,.084,.05,dark ? '#d68238' : '#ffe4ad');
            oval(v(-.012,0,side*.182),.069,.072,.054,'#140f19');
            oval(v(-.04,.032,side*.224),.019,.019,.012,'#ffffff');
        }
        this.eyes.add(finish());
        this.head.add(this.eyes);
        this.body.add(this.head);
        this.body.scale.x = pet === 'Чекушка' ? 1.24 : 1;
        this.add(this.body);
        this.traverse(node => { if (node instanceof THREE.Mesh) node.renderOrder = -.5; });
    }

    // Лапки строятся один раз при посадке, затем следуют за общей опорой.
    public grip(project: (point: THREE.Vector3) => THREE.Vector3): void {
        const stretch = this.body.scale.x;
        const legs = this.buildLegs(point => {
            point.x *= stretch;
            const result = project(point);
            result.x /= stretch;
            return result;
        });
        this.limbs.geometry.dispose();
        this.limbs.geometry = legs.geometry;
    }

    public greet(): void {
        this.reaction = 0;
    }

    public update(dt: number, time: number, still: boolean): void {
        this.reaction += dt;
        const t = this.reaction;
        const wake = still ? 0 : THREE.MathUtils.smoothstep(t,0,.45) * (1-THREE.MathUtils.smoothstep(t,2,3.2));
        const blink = !still && ((time + 1.2) % 4.7 < .13 || (t > .52 && t < .66));
        this.eyes.scale.y = blink || (this.pet === 'Бодхи' && wake < .12) ? .095 : 1;
        this.head.rotation.z = -.37*wake;
        this.head.rotation.y = .32 + .3*wake;
        this.head.rotation.x = -.12*wake;
        this.tail.rotation.y = wake * .23 * sin(t*7);
        // Во время приветствия поднимается только шея, лапы остаются на опоре.
        this.head.position.set(-.37-.055*wake,.035+.07*wake,.025*wake);
        this.head.position.y += still ? 0 : .006*sin(time*3);
    }

    public dispose(): void {
        this.traverse(node => { if (node instanceof THREE.Mesh) node.geometry.dispose(); });
        this.material.dispose();
    }
}
