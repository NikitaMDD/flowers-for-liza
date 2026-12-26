import * as THREE from 'three';
import type { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import type { WrappingPaper } from '../flowers/WrappingPaper';

export class CardController {
    private readonly dialog = document.createElement('dialog');
    private readonly sheet = document.createElement('div');
    private readonly ray = new THREE.Raycaster();
    private flight?: Animation;
    private reading = false;
    private restore?: () => void;

    constructor(
        private readonly canvas: HTMLCanvasElement,
        private readonly camera: THREE.PerspectiveCamera,
        private readonly controls: OrbitControls,
        private readonly getPaper: () => WrappingPaper | undefined,
    ) {
        this.dialog.className = 'card-reader';
        this.dialog.setAttribute('aria-label', 'Открытка для Лизы');
        this.sheet.className = 'gift-card';
        this.sheet.innerHTML = `
            <div class="gift-cover" aria-hidden="true">Для Лизы<span>♡</span></div>
            <div class="gift-message">
                <button type="button" aria-label="Закрыть открытку">×</button>
                <p>я подумал, что было бы здорово<br>подарить тебе цветы,<br>которые никогда не завянут.</p>
                <span aria-hidden="true">♡</span>
            </div>`;
        this.dialog.append(this.sheet);
        document.body.append(this.dialog);
        this.sheet.querySelector('button')!.onclick = this.close;
        this.dialog.oncancel = event => {
            event.preventDefault();
            this.close();
        };
        // На touch браузер может отправить click уже в открывшийся диалог.
        let pressedBackdrop = false;
        this.dialog.onpointerdown = event => {
            pressedBackdrop = this.reading && event.isPrimary && event.target === this.dialog;
        };
        this.dialog.onclick = event => {
            if (pressedBackdrop && event.target === this.dialog) this.close();
            pressedBackdrop = false;
        };
    }

    public get isOpen(): boolean {
        return this.dialog.open;
    }

    public hit(event: PointerEvent) {
        const paper = this.getPaper();
        if (!paper?.group.visible || !paper.ribbon.visible || this.dialog.open) return;
        const card = paper.ribbon.card.body;
        const bounds = this.canvas.getBoundingClientRect();
        const point = new THREE.Vector2(
            (event.clientX - bounds.left) / bounds.width * 2 - 1,
            1 - (event.clientY - bounds.top) / bounds.height * 2,
        );
        this.ray.setFromCamera(point, this.camera);
        const direct = this.ray.intersectObject(card, false)[0];
        if (!direct) {
            if (event.pointerType !== 'touch') return;
            const center = card.getWorldPosition(new THREE.Vector3()).project(this.camera);
            if (center.z < -1 || center.z > 1 ||
                Math.hypot((center.x - point.x) * bounds.width, (center.y - point.y) * bounds.height) > 44) return;
            this.ray.setFromCamera(new THREE.Vector2(center.x, center.y), this.camera);
        }
        // Сзади и сквозь упаковку карточка недоступна.
        const first = this.ray.intersectObject(paper.group)[0];
        return first?.object === card || first?.object.parent === card ? card : undefined;
    }

    public open(card: THREE.Mesh): void {
        if (this.dialog.open) return;
        this.reading = false;
        const enabled = this.controls.enabled;
        this.controls.enabled = false;
        this.dialog.showModal();
        const rect = this.canvas.getBoundingClientRect();
        const project = (x: number) => {
            const p = card.localToWorld(new THREE.Vector3(x, 0, 0)).project(this.camera);
            return new THREE.Vector2(rect.left + (1 + p.x) * rect.width / 2,
                rect.top + (1 - p.y) * rect.height / 2);
        };
        const origin = project(0);
        const axis = project(0.825).sub(origin);
        const scale = 2 * axis.length() / this.sheet.offsetWidth;
        const x = origin.x - innerWidth / 2;
        const y = origin.y - innerHeight / 2;
        card.visible = false;
        this.restore = () => {
            card.visible = true;
            this.controls.enabled = enabled;
            this.flight?.cancel();
            this.flight = undefined;
            this.dialog.close();
            this.restore = undefined;
        };
        this.flight = this.sheet.animate([
            { transform: `translate(${x}px, ${y}px) rotate(${Math.atan2(axis.y, axis.x)}rad) scale(${scale}) rotateY(-180deg)` },
            { transform: 'translate(0,0) rotate(0rad) scale(1) rotateY(0deg)' },
        ], {
            duration: matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 850,
            easing: 'cubic-bezier(.25,.65,.25,1)',
            fill: 'both',
        });
        this.flight.onfinish = () => { this.reading = true; };
    }

    private close = (): void => {
        const flight = this.flight;
        if (!flight || !this.reading) return;
        this.reading = false;
        if (!flight.effect?.getTiming().duration) return this.restore?.();
        this.dialog.classList.add('returning');
        flight.onfinish = () => {
            this.dialog.classList.remove('returning');
            this.restore?.();
        };
        flight.reverse();
    };

    public dispose(): void {
        this.flight?.cancel();
        this.restore?.();
        this.dialog.remove();
        this.canvas.style.cursor = '';
    }
}
