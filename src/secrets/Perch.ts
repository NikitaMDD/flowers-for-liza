import { ParametricGeometry } from 'three/addons/geometries/ParametricGeometry.js';
import * as THREE from 'three';
import type { Lizard } from './Lizard';

// Точка опоры и две касательные в локальной сетке листа, лепестка или края ткани.
export class Perch {
    private readonly origin = new THREE.Vector3();
    private readonly along = new THREE.Vector3();
    private readonly up = new THREE.Vector3();
    private readonly side = new THREE.Vector3();
    private readonly frame = new THREE.Matrix4();
    private fitted?: THREE.BufferGeometry;
    private readonly previous = new THREE.Matrix4();
    private previousGrowth = 0;

    constructor(
        private readonly mesh: THREE.Mesh,
        private readonly u: number,
        private readonly v: number,
        private readonly axis: 'rim' | 'leaf' | 'petal',
        private readonly size: number,
        private readonly reverse = false,
    ) {}

    public place(pet: Lizard, growth: number): void {
        const geometry = this.mesh.geometry;
        if (!(geometry instanceof THREE.PlaneGeometry || geometry instanceof ParametricGeometry)) return;
        const params = geometry.parameters;
        const cols = 'slices' in params ? params.slices : params.widthSegments;
        const rows = 'stacks' in params ? params.stacks : params.heightSegments;
        const col = Math.round(this.u * cols);
        const row = Math.round(this.v * rows);
        const index = row * (cols + 1) + col;
        this.mesh.updateWorldMatrix(true,false);
        if (this.fitted === geometry && this.previousGrowth === growth && this.previous.equals(this.mesh.matrixWorld)) return;
        this.previous.copy(this.mesh.matrixWorld);
        this.previousGrowth = growth;
        const read = (out: THREE.Vector3, i: number) => out
            .fromBufferAttribute(geometry.attributes.position,i).applyMatrix4(this.mesh.matrixWorld);
        const du = this.along;
        const dv = this.up;
        read(du,index+1).sub(read(this.origin,index-1));
        read(dv,index+cols+1).sub(read(this.origin,index-(row ? cols+1 : 0)));
        read(this.origin,index);
        if (this.axis === 'rim') {
            if (this.reverse) du.negate();
            // Лапки обхватывают край с двух сторон.
            dv.set(0,1,.12);
        } else {
            this.side.crossVectors(du,dv);
            if (this.axis === 'leaf') {
                du.copy(dv);
                this.side.negate();
            }
            du.negate();
            dv.copy(this.side);
        }
        du.normalize();
        this.side.crossVectors(du,dv).normalize();
        dv.crossVectors(this.side,du).normalize();
        this.frame.makeBasis(du,dv,this.side);
        pet.quaternion.setFromRotationMatrix(this.frame);
        // Голова над складкой, туловище уходит под бумагу.
        if (this.axis === 'rim' && !this.reverse) {
            pet.rotateY(.48);
            pet.rotateZ(-.35);
        }
        if (this.axis === 'petal') pet.rotateY(-.33);
        pet.scale.setScalar(this.size);
        pet.position.copy(this.origin).addScaledVector(dv,this.size * (this.axis === 'rim' ? .128 : .158));
        if (this.fitted !== geometry) {
            pet.updateMatrix();
            const transform = pet.matrix.clone().invert().multiply(this.mesh.matrixWorld);
            // Только ближайший участок сетки. Переводим его в координаты питомца.
            const triangles: THREE.Triangle[] = [];
            const vertex = (i: number) => new THREE.Vector3()
                .fromBufferAttribute(geometry.attributes.position,i).applyMatrix4(transform);
            for (let y = Math.max(0,row-13); y < Math.min(rows,row+13); y++) {
                for (let x = Math.max(0,col-14); x < Math.min(cols,col+14); x++) {
                    const i = y*(cols+1)+x;
                    const a = vertex(i), b = vertex(i+1), c = vertex(i+cols+1), d = vertex(i+cols+2);
                    if (Math.min(a.lengthSq(),b.lengthSq(),c.lengthSq(),d.lengthSq()) > 1) continue;
                    triangles.push(new THREE.Triangle(a,b,c),new THREE.Triangle(b,c,d));
                }
            }
            const candidate = new THREE.Vector3();
            pet.grip(point => {
                const result = point.clone();
                let best = Infinity;
                for (const triangle of triangles) {
                    triangle.closestPointToPoint(point,candidate);
                    const gap = candidate.distanceToSquared(point);
                    if (gap < best) {
                        best = gap;
                        result.copy(candidate);
                    }
                }
                return result;
            });
            this.fitted = geometry;
        }
        pet.scale.multiplyScalar(growth);
    }
}
