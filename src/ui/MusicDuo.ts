import * as THREE from 'three';
import { fallbackDuo } from './fallbackDuo';

function rig(pair: THREE.Group) {
    const joint = (name: string) => {
        const part = pair.getObjectByName(name);
        if (!part) throw new Error(`Missing model node: ${name}`);
        return part;
    };
    const ears = ['EarNear','EarFar'].map(name => joint(name) as THREE.Mesh);
    return {
        ears, pair, head: joint('Head'), bird: joint('Bird'), pupil: joint('Eye'),
        lid: joint('Lid'), birdEye: joint('BirdEye'), wing: joint('Wing'), tail: joint('Tail'),
    };
}

function release(pair: THREE.Group) {
    const materials = new Set<THREE.Material>();
    pair.traverse(obj => {
        if (!(obj instanceof THREE.Mesh)) return;
        obj.geometry.dispose();
        materials.add(obj.material);
    });
    materials.forEach(material => material.dispose());
}

export class MusicDuo {
    private readonly scene = new THREE.Scene();
    private readonly camera = new THREE.OrthographicCamera(-80,80,68,-68,1,400);
    private model?: ReturnType<typeof rig>;
    private readonly deadline = performance.now() + 2500;
    private loading = true;
    private disposed = false;
    private readonly viewport = new THREE.Vector4();
    private energy = 0;

    constructor() {
        this.camera.position.z = 200;
        const key = new THREE.DirectionalLight('#fff8eb',1.45);
        const rim = new THREE.DirectionalLight('#b7d5ff',1.6);
        rim.position.set(2,4,-5);
        this.scene.add(rim);
        key.position.set(-4,8,7);
        this.scene.add(key, new THREE.HemisphereLight('#fffaff','#c2caff',1.76));
        void this.load();
    }

    private async load(): Promise<void> {
        let pair: THREE.Group | undefined;
        try {
            const { GLTFLoader } = await import('three/addons/loaders/GLTFLoader.js');
            if (this.disposed) return;
            const url = import.meta.env.BASE_URL + 'models/music-duo.glb';
            pair = (await new GLTFLoader().loadAsync(url)).scene;
            if (this.disposed || this.model) return release(pair);
            this.model = rig(pair);
            this.scene.add(pair);
        } catch (error) {
            if (pair) release(pair);
            if (!this.disposed) console.warn('Не удалось загрузить модель музыкальной пары', error);
        } finally {
            this.loading = false;
        }
    }

    public draw(renderer: THREE.WebGLRenderer, rect: DOMRect, angle: number, zoom: number,
        dt: number, time: number, audioTime: number, playing: boolean, still: boolean): void {
        // Если загрузка не успела за вступлением, оставляем резервную пару
        // до конца сеанса, чтобы модели не сменились на глазах.
        if (!this.model) {
            // При отключённом вступлении даём модели время загрузиться.
            if (this.loading && performance.now() < this.deadline) return;
            this.model = fallbackDuo();
            this.scene.add(this.model.pair);
        }
        const { ears, pair, head, bird, pupil, lid, birdEye, wing, tail } = this.model;
        const energy = playing ? 1 : 0;
        this.energy = still ? energy : THREE.MathUtils.damp(this.energy,energy,9,dt);
        // Удары в присланной записи начинаются с 0.09 с и повторяются через 0.75 с.
        const phase = (audioTime-.09) / .75;
        const beat = still ? 0 : this.energy * Math.cos(phase * 2*Math.PI);
        // Полёт занимает часть доли, оставшееся время лапки стоят на земле.
        const flight = Math.min(1, (phase-Math.floor(phase))/.68);
        const hop = still ? 0 : this.energy * 4*flight*(1-flight);
        const idle = still ? 0 : (1-this.energy)*Math.sin(time*1.65);
        head.rotation.z = -.055 + idle*.036 + this.energy*.06 - beat*.145;
        head.position.y = -4 + idle*.75 - beat*1.25;
        pupil.visible = this.energy < .48;
        lid.visible = !pupil.visible;
        const blink = (period: number) => still ? 1 :
            .08 + .92 * THREE.MathUtils.smoothstep(Math.abs(time%period - period + .1), .01, .1);
        pupil.scale.y = blink(4.2);
        birdEye.scale.y = blink(3.25);
        const swing = still ? 0 : this.energy * Math.sin(phase * 2*Math.PI);
        for (const ear of ears) {
            if (ear.morphTargetInfluences) ear.morphTargetInfluences[0] = .5 + .45*swing + .05*idle;
        }
        bird.position.y = -58 + hop*16;
        bird.rotation.z = -.09 + idle*.08 - hop*.18;
        wing.rotation.z = idle*.06 + hop*.85 - beat*.12;
        tail.rotation.z = idle*.08 + beat*.27;
        pair.rotation.y = still ? 0 : .19*Math.sin(angle);
        pair.scale.setScalar(still ? .96 : THREE.MathUtils.clamp(.96+(zoom-1)*.06,.93,.98));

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
        this.disposed = true;
        if (this.model) release(this.model.pair);
    }
}
