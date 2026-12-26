import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const ink = '#161523', white = '#fff9f1', gold = '#ffcb28', blue = '#568aff';
type XY = [number, number];

// Рельефные детали в локальных координатах головы, туловища и птицы.
// Цвет запечён в вершинах, чтобы объединить детали одного подвижного узла.
class Parts {
    private pieces: THREE.BufferGeometry[] = [];

    private add(g: THREE.BufferGeometry, color: string) {
        const geometry = g.index ? g.toNonIndexed() : g;
        const tint = new THREE.Color(color);
        const rgb = new THREE.BufferAttribute(new Float32Array(geometry.attributes.position.count * 3), 3);
        for (let i = 0; i < rgb.count; i++) rgb.setXYZ(i,tint.r,tint.g,tint.b);
        geometry.setAttribute('color', rgb);
        geometry.deleteAttribute('uv');
        this.pieces.push(geometry);
    }

    oval(x: number,y: number,z: number,w: number,h: number,d: number,color: string,angle = 0) {
        this.add(new THREE.SphereGeometry(1,24,16).scale(w,h,d).rotateZ(angle).translate(x,y,z),color);
    }

    stroke(points: XY[], z: number, radius: number, color = ink) {
        const path = new THREE.CatmullRomCurve3(points.map(([x,y]) => new THREE.Vector3(x,y,z)));
        this.add(new THREE.TubeGeometry(path,24,radius,8),color);
    }

    form(shape: THREE.Shape, z: number, bevel: number, color: string) {
        this.add(new THREE.ExtrudeGeometry(shape, {
            depth: 2, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 5, curveSegments: 12,
        }).translate(0,0,z),color);
    }

    finish(material: THREE.Material) {
        const mesh = new THREE.Mesh(mergeGeometries(this.pieces),material);
        this.pieces = [];
        return mesh;
    }
}

export class MusicDuo {
    private readonly scene = new THREE.Scene();
    private readonly camera = new THREE.OrthographicCamera(-80,80,68,-68,1,400);
    private readonly pair = new THREE.Group();
    private readonly head = new THREE.Group();
    private readonly bird = new THREE.Group();
    private readonly pupil = new THREE.Group();
    private readonly lid = new THREE.Group();
    private readonly birdEye = new THREE.Group();
    private readonly material = new THREE.MeshStandardMaterial({vertexColors:true, roughness:.74});
    private readonly viewport = new THREE.Vector4();
    private energy = 0;

    constructor() {
        this.camera.position.z = 200;
        const key = new THREE.DirectionalLight('#fff8eb',1.8);
        key.position.set(-4,8,7);
        this.scene.add(this.pair, key, new THREE.HemisphereLight('#fffaff','#c7b9ff',1.95));
        const p = new Parts();
        // Лапы, хвост, пятно на спине и ошейник.
        p.oval(-52,-46,-6,16,5,4,white,-.36);
        p.oval(-30,-31,0,20,25,11,white,-.24);
        p.oval(-39,-30,8,8,11,3,ink,.2);
        p.oval(-23,-10,0,10,19,8,white);
        p.oval(-8,-49,3,20,8,7,white,.08);
        p.oval(-23,-54,9,23,8,6,white,.06);
        p.stroke([[-9,-50],[-7,-54],[-7,-57]],15,.75);
        p.stroke([[-15,-50],[-13,-54],[-13,-58]],15,.75);
        p.oval(-18,-28,11,6.6,15,5,white,.38);
        p.oval(-10,-39,12,9,6,5,white);
        p.stroke([[-9,-39],[-8,-42],[-8,-44]],17,.75);
        p.stroke([[-35,-10],[-24,-12],[-12,-11]],10,2.4,'#e94951');
        this.pair.add(p.finish(this.material));

        this.head.position.set(-23,-4,2);
        const face = new THREE.Shape();
        face.moveTo(-2,3);
        face.bezierCurveTo(-31,5,-36,43,-17,53);
        face.bezierCurveTo(-4,62,11,55,17,44);
        face.bezierCurveTo(32,42,45,43,51,30);
        face.bezierCurveTo(61,1,37,2,20,5);
        face.bezierCurveTo(11,6,10,1,-2,3);
        p.form(face,-3,4,white);
        p.oval(51,35,3,7.8,6.8,6,ink,-.22);
        p.oval(53,38,8,2,1.1,1,'#858699');
        p.stroke([[13,45],[11,42],[10,39]],3.5,1.1);
        p.stroke([[10,13],[15,10],[22,9],[30,10]],3.5,1.05);
        p.oval(-18,17,5,14,24,6,ink,-.39);
        // Обод и чашка наушников движутся вместе с головой.
        p.stroke([[-19,53],[-12,62],[-5,62],[-3,51],[-7,21]],10,4,ink);
        p.stroke([[-19,53],[-12,62],[-5,62],[-3,51],[-7,21]],13,2.85,blue);
        p.oval(-9,21,11,14,14,5,ink);
        p.oval(-9,21,14,12.4,12.4,5,'#ffce65');
        p.oval(-9,21,17,9.3,9.3,4,'#254a99');
        p.oval(-9,21,19,7.5,7.5,3,blue);
        p.oval(-9,21,22,3,3,1.5,'#b3ddff');
        this.head.add(p.finish(this.material),this.pupil,this.lid);
        this.pupil.position.set(17,30,4);
        p.oval(0,0,0,1.95,4,1.6,ink,.12);
        this.pupil.add(p.finish(this.material));
        p.stroke([[13,30],[17,28],[21,30]],4,1.2);
        this.lid.add(p.finish(this.material));
        this.pair.add(this.head);

        // Вудсток смотрит на Снупи.
        this.bird.position.set(40,-58,0);
        for (const x of [-4,5]) {
            p.stroke([[x,13],[x,4],[x-8,2]],0,1.4,'#ffb328');
        }
        p.oval(1,17,0,9,10,6,gold,.3);
        p.oval(11,14,-1,9,3,3,gold,.35);
        p.oval(5,17,5,7,4,3,'#ec9319',-.28);
        p.oval(-2,33,1,12,10,7,gold);
        p.oval(-12,31,2,10,5.6,5,gold,.25);
        for (let i=0;i<4;i++) {
            const x = -6+i*4;
            p.stroke([[x,39],[x+2,44],[x+1,49-i]],1,1.65,gold);
        }
        p.stroke([[7,39],[13,40],[16,43]],1,1.45,gold);
        p.stroke([[9,35],[15,35],[18,37]],1,1.4,gold);
        this.bird.add(p.finish(this.material),this.birdEye);
        this.birdEye.position.set(-6,35,8);
        p.oval(0,0,0,1.2,2.4,1,ink);
        this.birdEye.add(p.finish(this.material));
        this.pair.add(this.bird);
    }

    public draw(renderer: THREE.WebGLRenderer, rect: DOMRect, angle: number, zoom: number,
        dt: number, time: number, audioTime: number, playing: boolean, still: boolean): void {
        const energy = playing ? 1 : 0;
        this.energy = still ? energy : THREE.MathUtils.damp(this.energy,energy,9,dt);
        // Удары в присланной записи начинаются с 0.09 с и повторяются через 0.75 с.
        const phase = (audioTime-.09) / .75;
        const beat = still ? 0 : this.energy * Math.cos(phase * 2*Math.PI);
        // Полёт занимает часть доли, оставшееся время лапки стоят на земле.
        const flight = Math.min(1, (phase-Math.floor(phase))/.68);
        const hop = still ? 0 : this.energy * 4*flight*(1-flight);
        const idle = still ? 0 : (1-this.energy)*Math.sin(time*1.65);
        this.head.rotation.z = -.055 + idle*.036 + this.energy*.06 - beat*.145;
        this.head.position.y = -4 + idle*.75 - beat*1.25;
        this.pupil.visible = this.energy < .48;
        this.lid.visible = !this.pupil.visible;
        this.pupil.scale.y = !still && time%4.2 > 4.05 ? .1 : 1;
        this.birdEye.scale.y = !still && time%3.25 > 3.12 ? .12 : 1;
        this.bird.position.y = -58 + hop*16;
        this.bird.rotation.z = -.09 + idle*.08 - hop*.18;
        this.pair.rotation.y = still ? 0 : .19*Math.sin(angle);
        this.pair.scale.setScalar(still ? 1 : THREE.MathUtils.clamp(1+(zoom-1)*.06,.96,1.02));

        // Рисуем поверх готового кадра без второго WebGL-контекста и bloom.
        renderer.getViewport(this.viewport);
        const clear = renderer.autoClear;
        renderer.autoClear = false;
        renderer.setViewport(rect.left, innerHeight-rect.bottom,rect.width,rect.height);
        renderer.clearDepth();
        renderer.render(this.scene,this.camera);
        renderer.setViewport(this.viewport);
        renderer.autoClear = clear;
    }

    public dispose(): void {
        this.scene.traverse(obj => { if (obj instanceof THREE.Mesh) obj.geometry.dispose(); });
        this.material.dispose();
    }
}
