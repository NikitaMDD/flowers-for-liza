import * as THREE from 'three';
import { gsap } from 'gsap';
import type { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import type { GlyphAtlas } from '../particles/GlyphAtlas';
import type { Bouquet } from '../flowers/Bouquet';
import { tieHeight } from '../flowers/WrappingPaper';
import { arrangement } from '../config/bouquet';
import { Butterfly } from '../objects/Butterfly';
import { FallingPetals } from '../objects/FallingPetals';
import { FlightTrail } from '../objects/FlightTrail';

const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const duration = 18;

export class BouquetOpening extends THREE.Group {
    private readonly first = new Butterfly();
    private readonly second = new Butterfly();
    public readonly butterflies = [this.first, this.second];
    private readonly petals = new FallingPetals();
    private readonly path: THREE.CatmullRomCurve3;
    private readonly trail: FlightTrail;
    private readonly timeline = gsap.timeline({ paused: true });
    private readonly motion = matchMedia('(prefers-reduced-motion: reduce)');
    private readonly tangent = new THREE.Vector3();
    private elapsed = 0;
    public playing = false;

    public get playerEntrance(): number {
        return THREE.MathUtils.smootherstep(this.elapsed, duration, duration + 1.45);
    }

    public get seconds(): number { return this.elapsed; }

    constructor(
        atlas: GlyphAtlas,
        camera: THREE.PerspectiveCamera,
        private readonly controls: OrbitControls,
        bouquet?: Bouquet,
    ) {
        super();
        const edge = (controls.position0.z - 4) * camera.aspect * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
        this.path = new THREE.CatmullRomCurve3([
            v(-edge-0.8, -2, 4), v(-4, 0, 5), v(-1.6, 1.8, 6), v(1.7, 0.45, 5),
            v(5.2, -2, 2), v(0, -4.4, -4.4), v(-6.5, -1.3, .2),
            v(-4, 1.8, 5.6), v(.6, 3.2, 6.1), v(4.28, 4.15, 4.25),
        ]);
        this.trail = new FlightTrail(atlas, this.path);
        this.add(this.first, this.second, this.trail, this.petals);
        this.playing = !!bouquet && !this.motion.matches;
        if (bouquet && this.playing) {
            controls.enabled = false;
            this.arrange(bouquet);
        } else {
            this.elapsed = duration + 2;
        }
        this.update(0);
    }

    private arrange(bouquet: Bouquet): void {
        const paper = bouquet.paper.group;
        const ribbon = bouquet.paper.ribbon;
        const wrap = { amount: 0 };
        this.timeline.to(wrap, {
            amount: 1, duration: 2.9, ease: 'power2.inOut',
            onUpdate: () => {
                paper.visible = wrap.amount > 0;
                paper.scale.set(wrap.amount, Math.sqrt(wrap.amount), wrap.amount);
                paper.position.y = tieHeight * (1 - paper.scale.y);
                paper.rotation.y = -1.6 * (1 - wrap.amount);
            },
        }, 3);
        paper.visible = false;
        ribbon.scale.setScalar(0.001);
        this.timeline.to(ribbon.scale, { x: 1, y: 1, z: 1, duration: 1.4, ease: 'back.out(1.1)' }, 5.3);

        bouquet.stems.forEach((stem, i) => {
            const lily = arrangement[i].species === 'lily';
            const finish = stem.getBloomProgress();
            const motion = { growth: 0, bloom: 0 };
            const scatter = { value: 1 };
            stem.group.traverse(node => {
                if (node instanceof THREE.Mesh && node.material.uniforms?.uScatter) {
                    node.material.uniforms.uScatter = scatter;
                }
            });
            stem.group.visible = false;
            stem.setBloomProgress(0);
            const start = 3.65 + i * 0.24;
            this.timeline.to(motion, {
                growth: 1, duration: 2.95, ease: 'power1.inOut',
                onUpdate: () => {
                    stem.group.visible = motion.growth > 0;
                    stem.group.scale.setScalar(motion.growth);
                    stem.group.position.y = tieHeight * (1 - motion.growth);
                },
            }, start);
            this.timeline.to(scatter, { value: 0, duration: 2.7, ease: 'power2.out' }, start + 0.9);
            this.timeline.to(motion, {
                bloom: finish, duration: lily ? 3.5 : 3.8, ease: 'sine.inOut',
                onUpdate: () => stem.setBloomProgress(motion.bloom),
            }, lily ? 9.6 + i * 0.38 : 6.95 + i * 0.36);
        });
    }

    public update(dt: number): void {
        const still = this.motion.matches;
        if (still) this.elapsed = duration + 2;
        else this.elapsed += dt;
        const time = this.elapsed;
        if (this.playing) {
            this.timeline.time(time, false);
            if (time >= duration) {
                this.playing = false;
                this.controls.enabled = true;
                this.controls.update();
                this.timeline.kill();
            }
        }

        this.trail.visible = time < 10.65;
        if (this.trail.visible) {
            this.trail.material.uniforms.time.value = time;
            this.trail.material.uniforms.size.value = this.controls.domElement!.clientHeight *
                Math.min(devicePixelRatio, 2) * Math.min(this.controls.position0.z * 0.028, 0.68);
        }
        this.petals.fall(time - 14.25);
        if (time < 9) {
            this.path.getPoint(time / 9, this.first.position);
            this.path.getTangent(time / 9, this.tangent);
            this.first.rotation.z = -Math.atan2(this.tangent.x, this.tangent.y);
            this.first.scale.setScalar(1.32 - 0.58 * THREE.MathUtils.smoothstep(time, 2, 9));
        } else {
            const t = time - 9;
            this.first.position.set(4.28 + .24*Math.sin(t*.9), 4.15 + .32*Math.sin(t*1.6), 4.25 + .22*Math.sin(t));
            this.first.rotation.z = THREE.MathUtils.lerp(-1.17, 0.6, THREE.MathUtils.smoothstep(t, 0, 1.6));
            this.first.scale.setScalar(0.74);
        }
        this.first.rotation.x = -0.3 + 0.2 * Math.cos(time*2);
        this.first.rotation.y = 0.35 * Math.sin(time*2.7);
        this.first.flap(still ? 0 : time);

        this.second.visible = time >= 14.9;
        const u = THREE.MathUtils.smootherstep(time, 14.9, 17.9);
        this.second.position.set(-4.45 + .22*Math.cos(time) - (1-u)*7,
            -2.4 + 0.55*Math.sin(time*1.4) + (1-u)*5, 4.45 + .25*Math.cos(time*1.1));
        this.second.rotation.set(-0.25, 0.42, -0.86 + 0.35*Math.sin(time*1.8));
        this.second.scale.setScalar(0.67*u);
        this.second.flap(still ? 0 : time + 0.43);
        if (!this.playing) {
            for (const butterfly of this.butterflies) butterfly.fly(dt, still);
        }
    }

    public dispose(): void {
        this.timeline.kill();
        this.first.dispose();
        this.second.dispose();
        this.trail.dispose();
        this.petals.dispose();
    }
}
