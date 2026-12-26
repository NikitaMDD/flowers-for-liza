import type { OrbitControls } from 'three/addons/controls/OrbitControls.js';

export class ZoomHint {
    private readonly label = document.createElement('p');
    private shown = false;

    constructor(container: HTMLElement, private readonly controls: OrbitControls) {
        this.label.className = 'zoom-hint';
        this.label.innerHTML = `
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor"
                 stroke-width="1.5" stroke-linecap="round" aria-hidden="true">
                <circle cx="10" cy="10" r="7"/>
                <path d="M15 15l6 6M7 10h6M10 7v6"/>
            </svg>
            Попробуй приблизить букет`;
        container.append(this.label);
    }

    public showOnce(): void {
        if (this.shown) return;
        this.shown = true;
        this.label.classList.add('visible');
        this.controls.addEventListener('change', this.onChange);
    }

    private onChange = (): void => {
        // При resize дистанция и исходный ракурс меняются пропорционально.
        if (Math.abs(this.controls.getDistance() / this.controls.position0.z - 1) < 1e-6) return;
        this.label.classList.remove('visible');
        this.controls.removeEventListener('change', this.onChange);
    };

    public dispose(): void {
        this.controls.removeEventListener('change', this.onChange);
        this.label.remove();
    }
}
