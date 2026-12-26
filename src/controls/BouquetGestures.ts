import type { BouquetSecrets } from '../secrets/BouquetSecrets';
import * as THREE from 'three';
import type { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import type { BouquetOpening } from '../core/BouquetOpening';
import { Bouquet } from '../flowers/Bouquet';
import type { FlowerBranch } from '../flowers/FlowerBranch';
import type { CardController } from './CardController';
import { Sparks } from '../objects/Sparks';

export class BouquetGestures {
    public readonly sparks = new Sparks();
    private readonly events = new AbortController();
    private readonly motion = matchMedia('(prefers-reduced-motion: reduce)');
    private readonly ray = new THREE.Raycaster();
    private readonly pointers = new Set<number>();
    private readonly last = new THREE.Vector2();
    private tap?: PointerEvent;
    private readonly bounds = new THREE.Sphere();
    private trace = false;
    private idle = 0;

    constructor(
        private readonly canvas: HTMLCanvasElement,
        private readonly camera: THREE.PerspectiveCamera,
        private readonly controls: OrbitControls,
        private readonly opening: BouquetOpening,
        private readonly card: CardController,
        private readonly secrets: BouquetSecrets,
        private readonly flower: () => Bouquet | FlowerBranch,
        private readonly debug: boolean,
    ) {
        const options = { signal: this.events.signal };
        canvas.addEventListener('pointerdown', this.down, { ...options, capture: true });
        canvas.addEventListener('pointermove', this.move, options);
        window.addEventListener('pointerup', this.up, options);
        window.addEventListener('pointercancel', this.up, options);
        canvas.addEventListener('wheel', this.cancel, options);
        window.addEventListener('blur', this.reset, options);
        document.addEventListener('visibilitychange', this.reset, options);
    }

    private cancel = (): void => {
        this.idle = 0;
        this.tap = undefined;
        this.trace = false;
    };

    private reset = (): void => {
        this.cancel();
        this.pointers.clear();
    };

    private down = (event: PointerEvent): void => {
        this.cancel();
        if (!this.controls.enabled && !(this.opening.playing && this.opening.seconds >= 6.7)) return;
        this.pointers.add(event.pointerId);
        if (this.pointers.size > 1 || !event.isPrimary || event.button !== 0) return;
        this.tap = event;
        this.last.set(event.clientX, event.clientY);
        if (!this.controls.enabled || this.motion.matches) return;
        // На touch достаточно приблизительно определить фон для искр.
        // Точные попадания проверяем только после тапа, вращение доступно везде.
        if (event.pointerType === 'touch') {
            this.setRay(event);
            this.trace = !this.flower().colliders.some(({ geometry, matrixWorld }) => {
                if (!geometry.boundingSphere) geometry.computeBoundingSphere();
                this.bounds.copy(geometry.boundingSphere!).applyMatrix4(matrixWorld);
                return this.ray.ray.intersectsSphere(this.bounds);
            });
        } else {
            this.trace = !this.pickFlower(event) && !this.card.hit(event) &&
                !this.petAt(event) && !this.butterflyAt(event);
        }
    };

    private move = (event: PointerEvent): void => {
        this.idle = 0;
        if (this.tap && this.moved(event, this.tap)) this.tap = undefined;
        if (!this.controls.enabled) return;
        if (event.pointerType === 'mouse' && !event.buttons) {
            this.canvas.style.cursor = this.card.hit(event) || this.butterflyAt(event) || this.petAt(event) ? 'pointer' : '';
        }
        if (!this.trace || this.tap || this.motion.matches || !this.pointers.has(event.pointerId)) return;
        const bounds = this.canvas.getBoundingClientRect();
        const dx = event.clientX - this.last.x, dy = event.clientY - this.last.y;
        const steps = Math.min(12, Math.floor(Math.hypot(dx, dy) / 9));
        for (let i = 1; i <= steps; i++) {
            this.sparks.emit(this.last.x + dx*i/steps - bounds.left, this.last.y + dy*i/steps - bounds.top);
        }
        if (steps) this.last.set(event.clientX, event.clientY);
    };

    private moved(event: PointerEvent, start: PointerEvent): boolean {
        return start.pointerId !== event.pointerId ||
            Math.hypot(event.clientX - start.clientX, event.clientY - start.clientY) > 8;
    }

    private up = (event: PointerEvent): void => {
        if (!this.pointers.delete(event.pointerId)) return;
        const tap = this.tap;
        this.cancel();
        if (!tap || event.type === 'pointercancel' ||
            this.moved(event, tap) || event.timeStamp - tap.timeStamp > 500) return;

        this.camera.updateMatrixWorld();
        const card = this.card.hit(tap);
        if (card) return this.card.open(card);
        if (!this.controls.enabled) return;
        const pet = this.petAt(tap);
        if (pet) return this.secrets.greet(pet);
        const hit = this.pickFlower(event);
        const butterfly = this.butterflyAt(event);
        if (butterfly && (!hit || this.camera.position.distanceTo(butterfly.position) < hit.distance)) {
            butterfly.flutter();
        } else {
            if (!(hit?.object instanceof THREE.Mesh) || this.motion.matches) return;
            const flower = this.flower();
            const stems = flower instanceof Bouquet ? flower.stems : [flower];
            const collider = hit.object;
            const head = stems.find(stem => stem.colliders.includes(collider))?.headAt(collider);
            if (!head) return;
            head.sway();
        }
        if (!this.motion.matches) {
            const rect = this.canvas.getBoundingClientRect();
            this.sparks.emit(event.clientX - rect.left, event.clientY - rect.top, true);
        }
    };

    private petAt(event: PointerEvent) {
        const bouquet = this.flower();
        if (bouquet instanceof Bouquet) return this.secrets.pick(event, bouquet);
    }

    private setRay(event: PointerEvent): void {
        const rect = this.canvas.getBoundingClientRect();
        this.camera.updateMatrixWorld();
        this.ray.setFromCamera(new THREE.Vector2(
            (event.clientX - rect.left) / rect.width * 2 - 1,
            1 - (event.clientY - rect.top) / rect.height * 2,
        ), this.camera);
    }

    private pickFlower(event: PointerEvent) {
        this.setRay(event);
        return this.ray.intersectObjects(this.flower().colliders, false)[0];
    }

    private butterflyAt(event: PointerEvent) {
        if (!this.opening.visible) return;
        const rect = this.canvas.getBoundingClientRect();
        const p = new THREE.Vector3();
        return this.opening.butterflies.find(butterfly => {
            p.copy(butterfly.position).applyMatrix4(this.camera.matrixWorldInverse);
            const radius = 0.43 * rect.height * this.camera.projectionMatrix.elements[5] *
                butterfly.scale.x / -p.z;
            p.applyMatrix4(this.camera.projectionMatrix);
            return p.z >= -1 && p.z <= 1 && Math.hypot(
                rect.left + (1+p.x)*rect.width/2 - event.clientX,
                rect.top + (1-p.y)*rect.height/2 - event.clientY,
            ) <= Math.max(event.pointerType === 'touch' ? 22 : 0, radius);
        });
    }

    public get rotating(): boolean {
        return this.pointers.size > 0 && !this.tap;
    }

    public update(dt: number): void {
        this.sparks.update(dt);
        if (this.debug || !this.opening.visible || !this.controls.enabled || this.pointers.size ||
            this.motion.matches || document.hidden || this.controls.target.distanceToSquared(this.controls.target0) > .0001 ||
            Math.abs(this.controls.getDistance() / this.controls.position0.z - 1) > .001) {
            this.idle = 0;
            return;
        }
        this.idle += dt;
        const speed = THREE.MathUtils.smoothstep(this.idle, 6, 8) * 0.052;
        if (speed) {
            this.camera.position.sub(this.controls.target)
                .applyAxisAngle(this.camera.up, -speed * dt).add(this.controls.target);
        }
    }

    public dispose(): void {
        this.events.abort();
        this.sparks.dispose();
    }
}
