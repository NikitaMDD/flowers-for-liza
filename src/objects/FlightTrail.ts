import * as THREE from 'three';
import type { GlyphAtlas } from '../particles/GlyphAtlas';
import { SeededRandom } from '../utils/SeededRandom';

export class FlightTrail extends THREE.Points<THREE.BufferGeometry, THREE.ShaderMaterial> {
    constructor(atlas: GlyphAtlas, path: THREE.Curve<THREE.Vector3>) {
        const geometry = new THREE.BufferGeometry();
        const random = new SeededRandom(17);
        const letters = 'Лиза♡тепло✧улыбка✦нежность';
        const points: number[] = [];
        const data: number[] = [];
        // Равный шаг по проекции пути, даже когда бабочка замедляется на повороте.
        const last = path.getPoint(0);
        const p = new THREE.Vector3();
        let index = 0;
        for (let i = 1; i <= 1800; i++) {
            const t = i / 1800;
            path.getPoint(t, p);
            if (Math.hypot(p.x - last.x, p.y - last.y) < 0.41) continue;
            last.copy(p);
            points.push(p.x, p.y, p.z);
            data.push(t * 9, atlas.getGlyphIndex(letters[index++ % letters.length]), random.range(-0.45, 0.45));
        }
        geometry.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
        geometry.setAttribute('letter', new THREE.Float32BufferAttribute(data, 3));
        super(geometry, new THREE.ShaderMaterial({
            uniforms: {
                atlas: { value: atlas.texture }, grid: { value: atlas.gridSize },
                time: { value: 0 }, size: { value: 1 },
            },
            transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
            vertexShader: `
                attribute vec3 letter;
                uniform float time, grid, size;
                varying vec2 cell;
                varying float alpha;
                void main() {
                    float age = time - letter.x;
                    alpha = smoothstep(0.,.14,age) * (1.-smoothstep(.15,1.65,age));
                    cell = vec2(mod(letter.y,grid),grid-1.-floor(letter.y/grid));
                    vec3 drift = vec3(letter.z*.34, -.28 + letter.z*.27, .15) * age;
                    vec4 eye = modelViewMatrix * vec4(position + drift,1.);
                    gl_Position = projectionMatrix * eye;
                    gl_PointSize = size * (.75 + .35 * alpha) / max(1.,-eye.z);
                }`,
            fragmentShader: `
                uniform sampler2D atlas;
                uniform float grid;
                varying vec2 cell;
                varying float alpha;
                void main() {
                    vec2 uv = vec2(gl_PointCoord.x, 1.-gl_PointCoord.y);
                    float ink = texture2D(atlas,(cell+uv)/grid).a;
                    gl_FragColor = vec4(.32,.68,1.,ink*alpha);
                }`,
        }));
        this.renderOrder = 9;
    }

    public dispose(): void {
        this.geometry.dispose();
        this.material.dispose();
    }
}
