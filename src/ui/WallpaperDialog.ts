import type { WallpaperFrame } from '../export/renderWallpaper';
import './wallpaper.css';

const phone = [
    ['9:20', 1440, 3200],
    ['9:16', 1440, 2560],
    ['9:20', 1080, 2400],
] as const;
const desktop = [
    ['Full HD', 1920, 1080],
    ['QHD', 2560, 1440],
    ['4K', 3840, 2160],
] as const;
type Format = readonly [string, number, number];

type RenderFrame = (frame: WallpaperFrame, preview: boolean) => HTMLCanvasElement;

export class WallpaperDialog {
    private render!: RenderFrame;
    private readonly trigger = document.createElement('button');
    private readonly dialog = document.createElement('dialog');
    private readonly preview = document.createElement('div');
    private readonly size = document.createElement('select');
    private readonly scale = document.createElement('input');
    private readonly clock = document.createElement('input');
    private readonly save = document.createElement('button');
    private readonly status = document.createElement('div');
    private readonly devices: HTMLButtonElement[] = [];
    private formats: readonly Format[] = [];
    private portrait = innerHeight > innerWidth;
    private pending = 0;
    private revision = 0;
    private busy = false;

    constructor(container: HTMLElement, capture: () => RenderFrame) {
        this.trigger.className = 'wallpaper-trigger';
        this.trigger.type = 'button';
        this.trigger.textContent = 'Забрать с собой ♡';
        this.trigger.hidden = true;
        this.trigger.setAttribute('aria-haspopup','dialog');
        this.dialog.className = 'wallpaper';
        this.dialog.setAttribute('aria-labelledby','wallpaper-heading');
        this.dialog.innerHTML = `
            <button type="button" class="wp-close" aria-label="Закрыть">×</button>
            <section>
                <h2 id="wallpaper-heading">Забрать с собой ♡</h2>
                <div class="wp-devices" role="group" aria-label="Обои для устройства">
                    <button type="button">Телефон</button><button type="button">Компьютер</button>
                </div>
                <label>Разрешение</label>
                <label>Масштаб <output>100%</output></label>
                <label>Оставить место для часов</label>
            </section>`;
        this.preview.className = 'wp-preview';
        this.dialog.prepend(this.preview);
        const section = this.dialog.querySelector('section')!;
        this.devices = Array.from(section.querySelectorAll('button'));
        this.devices.forEach((button,i) => {
            button.onclick = () => this.setDevice(i === 0);
        });
        const [resolution, scale, clock] = section.querySelectorAll('label');
        this.size.onchange = () => {
            if (this.portrait) this.phoneIndex = this.size.selectedIndex;
            else this.desktopIndex = this.size.selectedIndex;
            this.refresh();
        };
        resolution.append(this.size);
        this.scale.type = 'range';
        this.scale.min = '60';
        this.scale.max = '180';
        this.scale.value = '100';
        this.scale.oninput = () => {
            scale.querySelector('output')!.textContent = this.scale.value + '%';
            this.refresh();
        };
        scale.append(this.scale);
        this.clock.type = 'checkbox';
        this.clock.checked = true;
        this.clock.onchange = this.refresh;
        clock.prepend(this.clock);
        this.save.className = 'wp-save';
        this.save.textContent = 'Сохранить PNG';
        this.save.onclick = () => this.download();
        this.status.className = 'wp-status';
        this.status.setAttribute('role','status');
        section.append(this.save,this.status);
        this.trigger.onclick = () => {
            this.render = capture();
            this.dialog.showModal();
            this.setDevice(this.portrait);
        };
        this.dialog.querySelector<HTMLButtonElement>('.wp-close')!.onclick = () => this.dialog.close();
        this.dialog.onclose = () => {
            this.revision++;
            cancelAnimationFrame(this.pending);
            this.preview.replaceChildren();
            this.setBusy(false);
        };
        container.append(this.trigger,this.dialog);
    }

    public get open(): boolean { return this.dialog.open; }

    public show(visible: boolean): void {
        if (this.trigger.hidden === visible) this.trigger.hidden = !visible;
    }

    private setDevice(portrait: boolean) {
        this.portrait = portrait;
        this.devices.forEach((button,i) => button.setAttribute('aria-pressed',String((i===0) === portrait)));
        this.clock.parentElement!.hidden = !portrait;
        this.dialog.classList.toggle('landscape-frame',!portrait);
        const ratio = Math.max(screen.width,screen.height) / Math.min(screen.width,screen.height);
        const customHeight = Math.round(ratio * 720) * 2;
        const adaptive: Format[] = ratio >= 1.65 && ratio <= 2.5 && !phone.some(([, ,h]) => h === customHeight)
            ? [['Мой экран',1440,customHeight]] : [];
        this.formats = portrait ? [...phone,...adaptive] : desktop;
        this.size.replaceChildren(...this.formats.map(([title,w,h]) => new Option(`${title} · ${w} × ${h}`)));
        this.size.selectedIndex = this.portrait ? this.phoneIndex : this.desktopIndex;
        this.refresh();
    }

    private phoneIndex = 0;
    private desktopIndex = 0;

    private frame(): WallpaperFrame {
        const [,width,height] = this.formats[this.size.selectedIndex];
        return { width, height, scale: this.scale.valueAsNumber/100, clock: this.portrait && this.clock.checked };
    }

    private refresh = (): void => {
        cancelAnimationFrame(this.pending);
        this.status.textContent = '';
        this.save.disabled = true;
        this.pending = requestAnimationFrame(() => {
            try {
                const canvas = this.render(this.frame(),true);
                canvas.setAttribute('aria-label','Предпросмотр обоев');
                this.preview.replaceChildren(canvas);
                this.save.disabled = false;
            } catch {
                this.preview.replaceChildren();
                this.status.textContent = 'Не удалось создать предпросмотр. Попробуй другой формат.';
            }
        });
    };

    private setBusy(busy: boolean) {
        this.busy = busy;
        for (const control of [...this.devices,this.scale,this.clock,this.size,this.save]) control.disabled = busy;
        this.save.textContent = busy ? 'Готовлю PNG…' : 'Сохранить PNG';
    }

    private async download() {
        if (this.busy) return;
        this.setBusy(true);
        this.status.textContent = '';
        const version = ++this.revision;
        const frame = this.frame();
        try {
            await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
            if (!this.open || version !== this.revision) return;
            const canvas = this.render(frame,false);
            const blob = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve,'image/png'));
            canvas.width = canvas.height = 0;
            if (!blob) throw new Error('Empty PNG');
            if (!this.open || version !== this.revision) return;
            const url = URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.download = `flowers-for-liza-${frame.width}x${frame.height}.png`;
            link.href = url;
            link.textContent = 'Открыть PNG';
            link.target = '_blank';
            link.rel = 'noopener';
            this.status.replaceChildren(link);
            link.click();
            link.removeAttribute('download');
            window.setTimeout(() => {
                URL.revokeObjectURL(url);
                link.remove();
            }, 120000);
        } catch {
            this.status.textContent = 'Не удалось сохранить PNG. Попробуй меньшее разрешение.';
        } finally {
            if (version === this.revision) this.setBusy(false);
        }
    }

    public dispose(): void {
        cancelAnimationFrame(this.pending);
        this.revision++;
        this.dialog.remove();
        this.trigger.remove();
    }
}
