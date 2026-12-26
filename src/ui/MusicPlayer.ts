import type { WebGLRenderer } from 'three';
import { MusicDuo } from './MusicDuo';
import { music } from '../config/music';
import './music.css';

export class MusicPlayer {
    private readonly duo = new MusicDuo();
    private readonly root = document.createElement('div');
    private readonly button = document.createElement('button');
    private readonly status = document.createElement('span');
    private readonly picker = document.createElement('input');
    private readonly audio = new Audio();
    private readonly motion = matchMedia('(prefers-reduced-motion: reduce)');
    private readonly events = new AbortController();
    private localUrl?: string;
    private desired = false;
    private requestId = 0;
    private fadeTimer?: number;
    private track = [music.artist, music.title].filter(Boolean).join(' — ');

    constructor(container: HTMLElement) {
        this.root.className = 'music-player';
        this.root.hidden = true;
        this.button.type = 'button';
        this.button.innerHTML = `
            <span aria-hidden="true" class="music-notes"><i>♪</i><i>♫</i><i>♪</i></span>`;
        this.status.setAttribute('role','status');
        this.picker.type = 'file';
        this.picker.accept = 'audio/*';
        this.picker.hidden = true;
        this.root.append(this.button, this.status, this.picker);
        container.append(this.root);

        const audio = this.audio;
        audio.preload = 'none';
        audio.volume = 0;
        audio.loop = music.loop;
        if (music.src) audio.src = import.meta.env.BASE_URL + music.src.replace(/^\/+/, '');
        this.button.onclick = () => {
            if (!audio.src) this.picker.click();
            else if (this.desired) this.stop();
            else this.start();
        };
        this.picker.onchange = () => {
            const file = this.picker.files?.[0];
            if (!file) return;
            this.picker.value = '';
            this.localUrl = URL.createObjectURL(file);
            this.track = file.name;
            audio.src = this.localUrl;
            this.start();
        };
        const options = { signal: this.events.signal };
        audio.addEventListener('playing', () => {
            if (!this.desired || audio.paused) return;
            this.render(true);
            this.fade(music.volume, music.fadeInDuration);
        }, options);
        audio.addEventListener('waiting', () => this.render(false), options);
        const paused = () => {
            if (!audio.paused) return;
            this.desired = false;
            clearInterval(this.fadeTimer);
            audio.volume = 0;
            this.render(false);
        };
        audio.addEventListener('pause', paused, options);
        audio.addEventListener('ended', paused, options);
        audio.addEventListener('error', () => this.fail(), options);
        this.render(false);
    }

    private render(playing: boolean): void {
        const action = !this.audio.src ? 'Выбрать музыку с устройства'
            : this.desired ? 'Приостановить музыку' : 'Включить музыку';
        this.button.title = [action, this.track].filter(Boolean).join(' · ');
        this.button.setAttribute('aria-label', this.button.title);
        this.button.setAttribute('aria-pressed', String(playing));
        this.root.classList.toggle('playing', playing);
    }

    private start(): void {
        const id = ++this.requestId;
        clearInterval(this.fadeTimer);
        this.status.textContent = '';
        this.desired = true;
        if (this.audio.error) this.audio.load();
        if (!this.audio.paused && this.audio.readyState >= 3) {
            this.fade(music.volume, music.fadeInDuration);
            this.render(true);
            return;
        }
        this.render(false);
        this.audio.play().catch(() => {
            if (id === this.requestId) this.fail();
        });
    }

    private stop(): void {
        this.requestId++;
        this.desired = false;
        this.render(this.root.classList.contains('playing'));
        if (this.audio.volume === 0) this.audio.pause();
        else this.fade(0, music.fadeOutDuration);
    }

    private fade(target: number, duration: number): void {
        clearInterval(this.fadeTimer);
        const from = this.audio.volume;
        const start = performance.now();
        this.fadeTimer = window.setInterval(() => {
            const t = duration > 0 ? Math.min(1, (performance.now()-start)/duration) : 1;
            this.audio.volume = Math.max(0, Math.min(1, from + (target-from)*t*t*(3-2*t)));
            if (t >= 1) {
                clearInterval(this.fadeTimer);
                if (!this.desired) this.audio.pause();
            }
        }, 25);
    }

    private fail(): void {
        this.requestId++;
        clearInterval(this.fadeTimer);
        this.desired = false;
        this.audio.pause();
        this.audio.volume = 0;
        if (this.localUrl && this.audio.error) {
            this.releaseFile();
            this.track = '';
        }
        this.render(false);
        this.status.textContent = 'Не удалось включить музыку. Нажми ещё раз.';
    }

    private releaseFile(): void {
        this.audio.removeAttribute('src');
        this.audio.load();
        if (this.localUrl) URL.revokeObjectURL(this.localUrl);
        this.localUrl = undefined;
    }

    public draw(renderer: WebGLRenderer, visible: boolean, angle: number, zoom: number,
        dt: number, time: number, entrance: number): void {
        if (this.root.hidden === visible) this.root.hidden = !visible;
        if (!visible) return;
        // Область WebGL и кнопка перемещаются вместе через getBoundingClientRect.
        if (entrance < 1 || this.root.style.transform) {
            const remaining = 1 - entrance;
            this.root.style.transform = remaining
                ? `translateY(calc((100% + max(6px, 1.5dvh, env(safe-area-inset-bottom))) * ${remaining}))`
                : '';
            this.root.inert = entrance < .5;
        }
        this.duo.draw(renderer, this.button.getBoundingClientRect(), angle, zoom, dt, time,
            this.audio.currentTime, this.root.classList.contains('playing'), this.motion.matches);
    }

    public dispose(): void {
        this.requestId++;
        this.events.abort();
        clearInterval(this.fadeTimer);
        this.audio.pause();
        this.releaseFile();
        this.duo.dispose();
        this.root.remove();
    }
}
