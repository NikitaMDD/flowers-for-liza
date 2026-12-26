import * as THREE from 'three';

import vertexShader from '../shaders/particles/vertex.glsl?raw';
import fragmentShader from '../shaders/particles/fragment.glsl?raw';

import { lightingConfig } from '../config/lighting';

import type {
    GlyphParticle,
    GlyphRendererOptions,
} from './types';

export class GlyphRenderer {
    public readonly mesh: THREE.Mesh<
        THREE.InstancedBufferGeometry,
        THREE.ShaderMaterial
    >;

    private readonly geometry: THREE.InstancedBufferGeometry;
    private readonly material: THREE.ShaderMaterial;

    private readonly positions: THREE.InstancedBufferAttribute;
    private readonly colors: THREE.InstancedBufferAttribute;
    private readonly glyphIndices: THREE.InstancedBufferAttribute;
    private readonly sizes: THREE.InstancedBufferAttribute;
    private readonly normals: THREE.InstancedBufferAttribute;

    private readonly count: number;

    constructor(options: GlyphRendererOptions) {
        const { atlas, count } = options;

        this.count = count;

        this.geometry = this.createGeometry();

        this.positions = this.createAttribute('aPosition', 3);
        this.positions.setUsage(THREE.DynamicDrawUsage);
        this.normals = this.createAttribute('aNormal', 3);
        this.colors = this.createAttribute('aColor', 3);
        this.glyphIndices = this.createAttribute('aGlyphIndex', 2);
        this.sizes = this.createAttribute('aSize', 1);

        this.material = new THREE.ShaderMaterial({
            vertexShader,
            fragmentShader,

            uniforms: {
                uAtlas: {
                    value: atlas.texture,
                },
                uGridSize: {
                    value: atlas.gridSize,
                },
                uScatter: { value: 0 },
                uFill: { value: 0 },
                uAmbient: {
                    value: lightingConfig.ambient,
                },

                uDiffuse: {
                    value: lightingConfig.diffuse,
                },

                uSpecular: {
                    value: lightingConfig.specular,
                },

                uShininess: {
                    value: lightingConfig.shininess,
                },

                uRimStrength: {
                    value: lightingConfig.rimStrength,
                },

                uRimPower: {
                    value: lightingConfig.rimPower,
                },

                uLightDirection: {
                    value: new THREE.Vector3(
                        lightingConfig.lightDirection.x,
                        lightingConfig.lightDirection.y,
                        lightingConfig.lightDirection.z,
                    ).normalize(),
                },

                uLightColor: {
                    value: new THREE.Color(
                        lightingConfig.lightColor,
                    ),
                },

                uRimColor: {
                    value: new THREE.Color(
                        lightingConfig.rimColor,
                    ),
                },

                uTurn: { value: 0 },
                uDoubleSided: {
                    value: false,
                },

                uAlwaysVisible: {
                    value: false,
                },
            },

            transparent: true,
            depthWrite: true,
            depthTest: true,
        });

        this.mesh = new THREE.Mesh(
            this.geometry,
            this.material,
        );

        this.mesh.frustumCulled = false;
    }

    private createGeometry(): THREE.InstancedBufferGeometry {
        const plane = new THREE.PlaneGeometry(1, 1);

        const geometry = new THREE.InstancedBufferGeometry();

        geometry.setAttribute(
            'position',
            plane.getAttribute('position'),
        );

        geometry.setAttribute(
            'uv',
            plane.getAttribute('uv'),
        );

        geometry.setIndex(plane.getIndex());

        geometry.instanceCount = this.count;

        plane.dispose();

        return geometry;
    }

    private createAttribute(
        name: string,
        itemSize: number,
    ): THREE.InstancedBufferAttribute {
        const array = new Float32Array(
            this.count * itemSize,
        );

        const attribute = new THREE.InstancedBufferAttribute(
            array,
            itemSize,
        );

        this.geometry.setAttribute(name, attribute);

        return attribute;
    }

    public setParticle(
        index: number,
        particle: GlyphParticle,
    ): void {
        if (index < 0 || index >= this.count) {
            throw new RangeError(`Invalid particle index: ${index}`);
        }

        const {
            position,
            color,
            glyphIndex,
            size,
        } = particle;

        this.positions.setXYZ(
            index,
            position.x,
            position.y,
            position.z,
        );

        this.colors.setXYZ(
            index,
            color.r,
            color.g,
            color.b,
        );

        this.glyphIndices.setXY(
            index,
            glyphIndex,
            particle.reverseGlyphIndex ?? glyphIndex,
        );

        this.sizes.setX(index, size);

        const normal = particle.normal ?? particle.position;

        this.normals.setXYZ(
            index,
            normal.x,
            normal.y,
            normal.z,
        );
    }

    public update(): void {
        this.positions.needsUpdate = true;
        this.normals.needsUpdate = true;
        this.colors.needsUpdate = true;
        this.glyphIndices.needsUpdate = true;
        this.sizes.needsUpdate = true;
    }

    public dispose(): void {
        this.geometry.dispose();
        this.material.dispose();
    }

    public getPositionArray(): Float32Array {
        return this.positions.array as Float32Array;
    }

    public updatePositions(): void {
        this.positions.needsUpdate = true;
    }
}