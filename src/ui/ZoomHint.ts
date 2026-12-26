import { Spherical, Vector3, MathUtils } from 'three';
import type { OrbitControls } from 'three/addons/controls/OrbitControls.js';

export class ZoomHint {
    private readonly label = document.createElement('p');
    private readonly reset = document.createElement('button');
    private frame = 0;
    private shown = false;

    constructor(container: HTMLElement, private readonly controls: OrbitControls) {
        this.label.className = 'zoom-hint';
        this.label.innerHTML = `
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor"
                 stroke-width="1.5" stroke-linecap="round" aria-hidden="true">
                <circle cx="10" cy="10" r="7"/>
                <path d="M15 15l6 6M7 10h6M10 7v6"/>
            </svg>
            ${matchMedia("(pointer: coarse)").matches ? "Два пальца — зум и сдвиг" : "Колесо — зум, правая кнопка — сдвиг"}`;
        this.reset.className = 'camera-reset';
        this.reset.type = 'button';
        this.reset.title = 'Вернуть исходный ракурс';
        this.reset.textContent = '↺ В центр';
        this.reset.hidden = true;
        this.reset.onclick = this.center;
        container.append(this.label, this.reset);
    }

    public showOnce(): void {
        if (this.shown) return;
        this.shown = true;
        this.label.classList.add('visible');
        this.controls.addEventListener('change', this.onChange);
        this.controls.addEventListener('start', this.stop);
    }

    private center = (): void => {
        const c = this.controls;
        if (!c.enabled) return;
        const target = c.target.clone();
        const from = new Spherical().setFromVector3(c.object.position.clone().sub(target));
        // reset также сбрасывает накопленную инерцию жеста.
        c.reset();
        if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
        const offset = new Vector3();
        const start = performance.now();
        const tick = (now: number) => {
            const t = MathUtils.smoothstep(now - start, 0, 620);
            c.target.lerpVectors(target, c.target0, t);
            offset.setFromSphericalCoords(MathUtils.lerp(from.radius, c.position0.z, t),
                MathUtils.lerp(from.phi, Math.PI/2, t), from.theta * (1-t));
            c.object.position.copy(c.target).add(offset);
            c.update();
            if (t < 1) this.frame = requestAnimationFrame(tick);
        };
        tick(start);
    };

    private stop = (): void => { cancelAnimationFrame(this.frame); };

    private onChange = (): void => {
        // При resize дистанция и исходный ракурс меняются пропорционально.
        const c = this.controls;
        this.reset.hidden = c.target.distanceToSquared(c.target0) < .0001 &&
            Math.abs(c.getDistance() / c.position0.z - 1) < .001;
        if (this.reset.hidden) return;
        this.label.classList.remove('visible');
    };

    public dispose(): void {
        this.controls.removeEventListener('change', this.onChange);
        this.stop();
        this.controls.removeEventListener('start', this.stop);
        this.reset.remove();
        this.label.remove();
    }
}
