// Глаз, носовой рог, верхняя и нижняя челюсти, спина, хвост и лапы.
const paths = [
    [[56,40],[45,31],[32,33],[24,17],[20,35],[9,40],[8,50],[30,50],[53,48]],
    [[45,31],[59,24],[75,30],[94,54],[125,46],[161,43],[196,49],[241,64],[284,64],[328,49]],
    [[328,49],[293,73],[252,83],[214,82],[192,78],[175,83]],
    [[53,48],[17,58],[27,64],[62,61],[81,81],[105,94],[139,99],[156,90]],
    [[91,83],[81,97],[66,94],[61,101]],
    [[101,90],[94,103],[83,104],[80,111]],
    [[175,83],[161,108],[182,125],[174,145],[152,148],[147,154],[183,154],[195,122],[184,106],[199,81]],
    [[143,99],[133,116],[141,129],[119,143],[100,143],[94,150],[124,150],[154,130],[148,115],[160,104]],
];
const eye = paths[0][0];

export class Constellation {
    public readonly root = document.createElement('div');
    private timer?: number;

    constructor() {
        this.root.className = 'ceratosaurus';
        const stars = new Map<string, number[]>();
        const lines = paths.map(path => {
            for (const point of path) stars.set(point.join(), point);
            return `<polyline points="${path.join(' ')}" pathLength="1"/>`;
        });
        stars.delete(eye.join());
        const dots = [...stars.values()].map(([x,y],i) =>
            `<circle cx="${x}" cy="${y}" r="${i%7 === 0 ? 2.15 : i%3 === 0 ? 1.55 : 1.08}"/>`);
        this.root.innerHTML = `
            <svg viewBox="0 0 340 166" aria-hidden="true">
                <g fill="none" stroke="#aad7ff" stroke-width="1.1">${lines.join('')}</g>
                <g fill="#e1f4ff">${dots.join('')}</g>
            </svg>
            <button type="button" aria-label="Соединить звёзды в созвездие"
                style="left:${eye[0]/340*100}%;top:${eye[1]/166*100}%">✦</button>`;
        this.root.querySelector('button')!.onclick = () => {
            this.root.classList.add('lit');
            window.clearTimeout(this.timer);
            this.timer = window.setTimeout(() => this.root.classList.remove('lit'), 6100);
        };
    }

    public dispose(): void {
        window.clearTimeout(this.timer);
        this.root.remove();
    }
}
