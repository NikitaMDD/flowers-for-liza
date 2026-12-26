import { Perch } from './Perch';
import * as THREE from 'three';
import type { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import type { Bouquet } from '../flowers/Bouquet';
import { Lizard, names, type Pet } from './Lizard';
import { Constellation } from './Constellation';
import './secrets.css';

const storageKey = 'flowers-for-liza:experts:v1';

function restore(): Set<Pet> {
    try {
        const saved: unknown = JSON.parse(localStorage.getItem(storageKey) ?? '[]');
        if (Array.isArray(saved)) {
            const found = new Set(names.filter(name => saved.includes(name)));
            // Старые версии сохраняли и завершённый поиск.
            if (found.size < names.length) return found;
        }
    } catch { /* Хранилище недоступно или запись повреждена. */ }
    return new Set();
}

export class BouquetSecrets extends THREE.Group {
    private readonly found = restore();
    private readonly pets: Lizard[] = [];
    private disposed = false;
    private readonly stars = new Constellation();
    private readonly label = document.createElement('span');
    private readonly seal = document.createElement('dialog');
    private readonly motion = matchMedia('(prefers-reduced-motion: reduce)');
    private readonly ray = new THREE.Raycaster();
    private readonly point = new THREE.Vector3();
    private current?: Lizard;
    private remaining = 0;

    private time = 0;
    private bouquet?: Bouquet;
    private perches: Perch[] = [];

    constructor(
        private readonly canvas: HTMLCanvasElement,
        private readonly camera: THREE.PerspectiveCamera,
        private readonly controls: OrbitControls,
    ) {
        super();
        const light = new THREE.DirectionalLight('#fff0dd', 1.65);
        light.position.set(-4,7,5);
        void this.loadPets().catch(error => console.error('Не удалось загрузить ящерок', error));
        this.add(new THREE.HemisphereLight('#fff5fc','#d999b2',1.55), light);

        this.label.className = 'pet-name';
        this.label.setAttribute('role','status');
        this.seal.className = 'pet-approval';
        this.seal.setAttribute('aria-label','Одобрено всеми четырьмя экспертами');
        this.seal.innerHTML = `<button aria-label="Закрыть" type="button">×</button>
            <strong>Одобрено ✓</strong>
            <p>кажется, этот букет прошёл проверку всех четырёх экспертов ♡</p>
            <small>${names.join(' · ')}</small>`;
        const close = () => {
            if (this.seal.classList.contains('closing')) return;
            if (this.motion.matches) return this.seal.close();
            this.seal.classList.add('closing');
            const animation = this.seal.getAnimations()[0];
            const finish = () => {
                this.seal.close();
                this.seal.classList.remove('closing');
            };
            if (animation) void animation.finished.then(finish, finish);
            else finish();
        };
        this.seal.querySelector('button')!.onclick = close;
        this.seal.oncancel = event => {
            event.preventDefault();
            close();
        };
        this.seal.onclose = () => { this.controls.enabled = true; };
        this.stars.root.hidden = true;
        document.body.append(this.stars.root, this.label, this.seal);
    }

    private async loadPets(): Promise<void> {
        const { GLTFLoader } = await import('three/addons/loaders/GLTFLoader.js');
        if (this.disposed) return;
        const { scene } = await new GLTFLoader().loadAsync(import.meta.env.BASE_URL + 'models/lizards.glb');
        if (this.disposed) return;
        for (const name of names) {
            const pet = new Lizard(name, scene);
            pet.visible = false;
            this.pets.push(pet);
            this.add(pet);
        }
        scene.traverse(node => {
            if (node instanceof THREE.Mesh) node.material.dispose();
        });
    }

    private headPosition(pet: Lizard): THREE.Vector3 {
        return pet.head.localToWorld(this.point.set(-.19,.06,0));
    }

    public pick(event: PointerEvent, bouquet: Bouquet): Lizard | undefined {
        if (!this.visible || !this.controls.enabled) return;
        const rect = this.canvas.getBoundingClientRect();
        const x = (event.clientX - rect.left) / rect.width * 2 - 1;
        const y = 1 - (event.clientY - rect.top) / rect.height * 2;
        this.ray.setFromCamera(new THREE.Vector2(x,y),this.camera);
        const direct = this.ray.intersectObjects(this.pets.filter(pet => pet.visible))[0];
        let pet = this.pets.find(item => direct && item.getObjectById(direct.object.id));
        let distance = direct?.distance;
        if (!pet) {
            // На телефоне мордочка может занимать меньше 10 пикселей.
            let nearest = event.pointerType === 'touch' ? 22 : 9;
            for (const candidate of this.pets) {
                if (!candidate.visible) continue;
                const point = this.headPosition(candidate).project(this.camera);
                if (point.z < -1 || point.z > 1) continue;
                const gap = Math.hypot((point.x-x)*rect.width, (point.y-y)*rect.height)/2;
                if (gap < nearest) {
                    nearest = gap;
                    pet = candidate;
                }
            }
            if (!pet) return;
            const head = this.headPosition(pet);
            distance = this.camera.position.distanceTo(head);
            head.project(this.camera);
            this.ray.setFromCamera(new THREE.Vector2(head.x,head.y),this.camera);
        }
        // Не позволяем найти питомца через весь букет или обратную сторону обёртки.
        const first = this.ray.intersectObjects(bouquet.colliders,false)[0];
        if (first && first.distance < distance - .24) return;
        if (bouquet.paper.group.visible) {
            const paper = this.ray.intersectObject(bouquet.paper.group)[0];
            if (paper && paper.distance < distance - .32) return;
        }
        return pet;
    }

    public greet(pet: Lizard): void {
        pet.greet();
        this.current = pet;
        this.label.textContent = pet.pet;
        this.remaining = 2.8;
        this.label.hidden = false;
        this.label.style.opacity = '1';
        if (!this.motion.matches) {
            this.label.getAnimations().forEach(animation => animation.cancel());
            this.label.animate([
                { opacity: 0, translate: '0 8px' },
                { opacity: 1, translate: '0 0' },
            ], { duration: 450, easing: 'ease-out' });
        }
        if (!this.found.has(pet.pet)) {
            this.found.add(pet.pet);
            try { localStorage.setItem(storageKey,JSON.stringify([...this.found])); }
            catch { /* Прогресс остаётся в памяти вкладки. */ }
        }
        if (this.pets.slice(2).includes(pet) && this.found.has('Гранат') && this.found.has('Чекушка')) {
            this.pets[2].greet();
            this.pets[3].greet();
        }
    }

    public update(dt: number, bouquet: Bouquet | undefined, introTime: number): void {
        this.visible = !!bouquet && introTime >= 5.8;
        this.stars.root.hidden = !bouquet || introTime < 18 || !this.controls.enabled;
        if (!this.visible || !bouquet) {
            this.label.hidden = true;
            return;
        }
        if (this.bouquet !== bouquet) {
            this.bouquet = bouquet;
            this.perches = [
                new Perch(bouquet.paper.outerSheet, 222 / 256, 0, 'rim', .82),
                new Perch(bouquet.paper.ribbon.rightLoop, .47, 0, 'rim', .79, true),
                new Perch(bouquet.stems[4].stem.leaves[1].collider, .5, .65, 'leaf', .76),
                new Perch(bouquet.stems[2].petals[1].petal.collider, .77, .52, 'petal', .69),
            ];
        }
        this.time += dt;
        this.pets.forEach((pet,i) => {
            const start = [5.9,6.7,7.9,12.6][i];
            const shown = i > 1 || (bouquet.paper.group.visible && (i === 0 || bouquet.paper.ribbon.visible));
            pet.visible = shown && introTime > start;
            if (!pet.visible) return;
            this.perches[i].place(pet, THREE.MathUtils.smoothstep(introTime,start,start+1));
            pet.update(dt,this.time+i,this.motion.matches);
        });
        this.label.hidden = !this.current || !this.controls.enabled;
        if (!this.current || !this.controls.enabled) return;
        this.remaining -= dt;
        const p = this.headPosition(this.current).project(this.camera);
        this.label.hidden = Math.abs(p.x) > 1 || Math.abs(p.y) > 1 || Math.abs(p.z) > 1;
        const x = THREE.MathUtils.clamp((1+p.x)*innerWidth/2,60,innerWidth-60);
        const y = THREE.MathUtils.clamp((1-p.y)*innerHeight/2-24,38,innerHeight-12);
        this.label.style.transform = `translate3d(${x}px, ${y}px, 0) translate(-50%, -100%)`;
        this.label.style.opacity = this.remaining < .45 ? '0' : '1';
        if (this.remaining <= 0) {
            this.current = undefined;
            if (this.found.size === names.length) {
                this.seal.showModal();
                this.controls.enabled = false;
                this.found.clear();
                try { localStorage.removeItem(storageKey); }
                catch { /* Новый поиск продолжится в памяти вкладки. */ }
            }
        }
    }

    public dispose(): void {
        this.disposed = true;
        this.stars.dispose();
        this.seal.remove();
        this.label.remove();
        this.pets.forEach(pet => pet.dispose());
    }
}
