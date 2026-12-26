import * as THREE from 'three';
import { SeededRandom } from '../utils/SeededRandom';

export class FallingPetals extends THREE.InstancedMesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial> {
    private readonly transformNode = new THREE.Object3D();
    private readonly seeds: THREE.Vector3[] = [];

    constructor() {
        const geo = new THREE.PlaneGeometry(1, 1, 8, 12);
        const pos = geo.attributes.position;
        const colors = [];
        for (let i = 0; i < pos.count; i++) {
            const u = pos.getX(i), v = pos.getY(i) + 0.5;
            const width = Math.sin(Math.PI * v) ** 0.55 * (0.32 + v * 0.5);
            pos.setXYZ(i, u * width, v - 0.5, 0.4 * u*u * width + 0.45 * v*v);
            colors.push(0.74 + 0.26*v, 0.06 + 0.56*v, 0.19 + 0.53*v);
        }
        geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
        super(geo, new THREE.MeshBasicMaterial({
            side: THREE.DoubleSide, vertexColors: true,
        }), 14);
        this.frustumCulled = false;
        const random = new SeededRandom(115);
        for (let i = 0; i < this.count; i++) {
            this.seeds.push(new THREE.Vector3(random.range(-4, 4), random.range(1, 4), random.range(2, 4)));
        }
    }

    public fall(time: number): void {
        this.visible = time > 0 && time < 5.6;
        if (!this.visible) return;
        this.seeds.forEach(({ x, y, z }, i) => {
            const t = time - i * 0.15;
            const size = THREE.MathUtils.smoothstep(t, 0, 0.45) * (1 - THREE.MathUtils.smoothstep(t, 2.6, 3.6));
            this.transformNode.scale.setScalar(size * (0.24 + i % 4 * 0.055));
            this.transformNode.position.set(x + Math.sin(t*3+i) * 0.72 + Math.sign(x)*t*0.52,
                y - 3.8*t + 1.8*(1-Math.exp(-2*t)), z + Math.sin(t*2+i));
            this.transformNode.rotation.set(t*3+i, t*2, 0.9*Math.sin(t*3+i));
            this.transformNode.updateMatrix();
            this.setMatrixAt(i, this.transformNode.matrix);
        });
        this.instanceMatrix.needsUpdate = true;
    }

    public override dispose(): void {
        this.geometry.dispose();
        this.material.dispose();
        super.dispose();
    }
}
