import * as THREE from 'three';

// Экранные координаты сохраняют след под пальцем при вращении камеры.
export class Sparks extends THREE.Points<THREE.BufferGeometry, THREE.ShaderMaterial> {
    private static readonly capacity = 128;
    private readonly origins = new THREE.BufferAttribute(new Float32Array(Sparks.capacity * 3), 3);
    private readonly motion = new THREE.BufferAttribute(new Float32Array(Sparks.capacity * 4), 4);
    private next = 0;
    private time = 1;
    private until = 0;

    constructor() {
        super(new THREE.BufferGeometry(), new THREE.ShaderMaterial({
            uniforms: { time: { value: 1 }, viewport: { value: new THREE.Vector2() }, ratio: { value: 1 } },
            transparent: true, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending,
            vertexShader: `
                attribute vec4 motion;
                uniform float time, ratio;
                uniform vec2 viewport;
                varying float strength, warm;
                void main() {
                    float age = time - position.z;
                    float t = clamp(age / max(.01, motion.z), 0., 1.);
                    vec2 p = position.xy + motion.xy * t * (1.55 - .55*t);
                    p.y += 24. * t*t;
                    warm = step(0.,motion.w);
                    strength = (1.-t)*(1.-t);
                    gl_Position = vec4(p / viewport * vec2(2.,-2.) + vec2(-1.,1.),0.,1.);
                    gl_PointSize = max(1.,ratio * abs(motion.w) * (1.-.7*t));
                }`,
            fragmentShader: `
                varying float strength, warm;
                void main() {
                    vec2 p = abs(gl_PointCoord - .5) * 2.;
                    float star = exp(-7.*length(p)) + exp(-30.*p.x*p.y - 3.*dot(p,p));
                    vec3 tint = mix(vec3(.48,.8,1.),vec3(1.,.61,.38),warm);
                    gl_FragColor = vec4(tint,star*strength);
                }`,
        }));
        this.geometry.setAttribute('position', this.origins.setUsage(THREE.DynamicDrawUsage));
        this.geometry.setAttribute('motion', this.motion.setUsage(THREE.DynamicDrawUsage));
        this.frustumCulled = false;
        this.renderOrder = 20;
        this.visible = false;
    }

    public emit(x: number, y: number, burst = false): void {
        const count = burst ? 15 : 1;
        for (let i = 0; i < count; i++) {
            const angle = (i + Math.random()) * 2 * Math.PI / count;
            const distance = burst ? 24 + Math.random()*52 : 5 + Math.random()*13;
            this.origins.setXYZ(this.next, x, y, this.time);
            this.motion.setXYZW(this.next, distance*Math.cos(angle), distance*Math.sin(angle)-10,
                burst ? 0.65 + Math.random()*0.35 : 0.5,
                (burst ? 1 : -1) * (9 + Math.random()*14));
            this.next = (this.next + 1) % Sparks.capacity;
        }
        this.origins.needsUpdate = this.motion.needsUpdate = true;
        this.until = this.time + 1;
    }

    public update(dt: number): void {
        this.time += dt;
        this.visible = this.time < this.until;
        this.material.uniforms.time.value = this.time;
    }

    public resize(width: number, height: number, ratio: number): void {
        this.material.uniforms.viewport.value.set(width, height);
        this.material.uniforms.ratio.value = ratio;
        this.until = 0;
    }

    public dispose(): void {
        this.geometry.dispose();
        this.material.dispose();
    }
}
