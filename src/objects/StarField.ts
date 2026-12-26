import * as THREE from 'three';
import { SeededRandom } from '../utils/SeededRandom';

export class StarField extends THREE.Points<THREE.BufferGeometry, THREE.ShaderMaterial> {
    // Фон создаётся один раз и используется также при экспорте обоев.
    public readonly background = createSky();

    constructor() {
        const random = new SeededRandom(457);
        const geometry = new THREE.BufferGeometry();
        const stars = new Float32Array(800 * 3);
        for (let i = 0; i < stars.length; i += 3) {
            stars[i] = random.range(-1, 1);
            stars[i+1] = random.range(-1, 1);
            stars[i+2] = random.next();
        }
        geometry.setAttribute('position', new THREE.BufferAttribute(stars, 3));
        super(geometry, new THREE.ShaderMaterial({
            uniforms: { time: { value: 0 }, ratio: { value: 1 } },
            depthWrite: false, transparent: true, blending: THREE.AdditiveBlending,
            vertexShader: `
                uniform float time, ratio;
                varying vec3 tint;
                void main() {
                    float seed = position.z;
                    float bright = pow(seed, 5.);
                    float pulse = .76 + .24 * sin(time * (.45 + seed) + seed * 477.);
                    tint = mix(vec3(.48,.67,1.),vec3(1.,.75,.8),fract(seed*17.))
                         * pulse * (.12 + .52 * bright);
                    gl_Position = vec4(position.xy,.99999,1.);
                    gl_PointSize = ratio * (2.5 + 5. * bright);
                }`,
            fragmentShader: `
                varying vec3 tint;
                void main() {
                    vec2 p = gl_PointCoord - .5;
                    float r = dot(p,p);
                    float glow = exp(-65.*r) + .1*exp(-16.*r);
                    gl_FragColor = vec4(tint * glow, 1.);
                }`,
        }));
        this.frustumCulled = false;
        this.renderOrder = -10;
    }

    public resize(width: number, height: number, ratio: number): void {
        this.geometry.setDrawRange(0, THREE.MathUtils.clamp(Math.round(width * height / 2900), 95, 800));
        this.material.uniforms.ratio.value = ratio;
    }

    public dispose(): void {
        this.background.dispose();
        this.geometry.dispose();
        this.material.dispose();
    }
}

function createSky(): THREE.CanvasTexture {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 768;
    const ctx = canvas.getContext('2d')!;
    ctx.scale(canvas.width, canvas.height);
    const night = ctx.createLinearGradient(0,0,0,1);
    night.addColorStop(0, '#171b39');
    night.addColorStop(.52, '#261d38');
    night.addColorStop(1, '#16142c');
    ctx.fillStyle = night;
    ctx.fillRect(0,0,1,1);
    const glow = (x: number, y: number, radius: number, color: string) => {
        const gradient = ctx.createRadialGradient(x,y,0,x,y,radius);
        gradient.addColorStop(0,color);
        gradient.addColorStop(1,color.slice(0,7) + '00');
        ctx.fillStyle = gradient;
        ctx.fillRect(0,0,1,1);
    };
    glow(.48,.53,.58,'#b559823d');
    glow(.08,.14,.56,'#6269af38');
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.generateMipmaps = false;
    texture.minFilter = THREE.LinearFilter;
    return texture;
}
