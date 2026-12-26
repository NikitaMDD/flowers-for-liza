import * as THREE from 'three';

import {
    EffectComposer,
} from 'three/addons/postprocessing/EffectComposer.js';

import {
    RenderPass,
} from 'three/addons/postprocessing/RenderPass.js';

import {
    UnrealBloomPass,
} from 'three/addons/postprocessing/UnrealBloomPass.js';

import {
    OutputPass,
} from 'three/addons/postprocessing/OutputPass.js';

import {
    bloomConfig,
} from '../config/postprocessing';

// Уменьшаем только буферы размытия. Буквы и модели остаются в полном разрешении.
class SceneBloom extends UnrealBloomPass {
    override setSize(width: number, height: number): void {
        const scale = matchMedia('(pointer: coarse)').matches
            ? Math.min(1, 960 / Math.max(width, height)) : 1;
        super.setSize(Math.round(width * scale), Math.round(height * scale));
    }
}

export class PostProcessing {
    private readonly composer: EffectComposer;

    private readonly renderPass: RenderPass;
    public readonly bloomPass: UnrealBloomPass;
    private readonly outputPass: OutputPass;

    constructor(
        renderer: THREE.WebGLRenderer,
        scene: THREE.Scene,
        camera: THREE.Camera,
    ) {
        this.composer = new EffectComposer(renderer);

        this.composer.setPixelRatio(
            Math.min(
                renderer.getPixelRatio(),
                bloomConfig.maxPixelRatio,
            ),
        );

        const size = renderer.getSize(
            new THREE.Vector2(),
        );

        this.renderPass = new RenderPass(
            scene,
            camera,
        );

        this.bloomPass = new SceneBloom(
            size,
            bloomConfig.strength,
            bloomConfig.radius,
            bloomConfig.threshold,
        );

        this.bloomPass.enabled = bloomConfig.enabled;

        this.outputPass = new OutputPass();

        this.composer.addPass(this.renderPass);
        this.composer.addPass(this.bloomPass);
        this.composer.addPass(this.outputPass);
    }

    public render(deltaTime: number): void {
        this.composer.render(deltaTime);
    }

    public resize(
        width: number,
        height: number,
        pixelRatio: number,
    ): void {
        this.composer.setPixelRatio(
            Math.min(
                pixelRatio,
                bloomConfig.maxPixelRatio,
            ),
        );

        this.composer.setSize(width, height);
    }

    public dispose(): void {
        this.renderPass.dispose();
        this.bloomPass.dispose();
        this.outputPass.dispose();

        this.composer.dispose();
    }
}