import { WallpaperDialog } from '../ui/WallpaperDialog';
import { renderWallpaper } from '../export/renderWallpaper';
import { MusicPlayer } from '../ui/MusicPlayer';
import { music } from '../config/music';
import { BouquetSecrets } from '../secrets/BouquetSecrets';
import { ZoomHint } from '../ui/ZoomHint';
import { BouquetGestures } from '../controls/BouquetGestures';
import { BouquetOpening } from './BouquetOpening';
import { StarField } from '../objects/StarField';
import { Bouquet } from '../flowers/Bouquet';
import { bouquetConfig } from '../config/bouquet';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

import { lilyConfig } from '../config/flowers/lily';
import { GlyphAtlas } from '../particles/GlyphAtlas';

import { uniqueGlyphs } from '../config/words';

import { CardController } from '../controls/CardController';
import { PointerController } from '../controls/PointerController';
import { PostProcessing } from './PostProcessing';

import {
    FlowerBranch,
} from '../flowers/FlowerBranch';

import {
    alstroemeriaConfig,
} from '../config/flowers/alstroemeria';

import type {
    FlowerView,
} from '../flowers/types';

// Запас для раскрытых лепестков при стартовом ракурсе.
const flowerRadius = 4.65;

export class Scene {

    private readonly stars = new StarField();
    private readonly wallpaper: WallpaperDialog;
    private readonly player?: MusicPlayer;
    private readonly zoomHint?: ZoomHint;
    private readonly opening: BouquetOpening;
    private skyTime = 0;
    private readonly scene: THREE.Scene;
    private readonly camera: THREE.PerspectiveCamera;
    private readonly renderer: THREE.WebGLRenderer;
    private readonly controls: OrbitControls;
    private readonly cardController: CardController;
    private readonly pointerController: PointerController;
    private readonly postProcessing: PostProcessing;

    private readonly container: HTMLElement;

    private readonly atlas: GlyphAtlas;
    private flower: FlowerBranch | Bouquet;

    private readonly presets = structuredClone({ lily: lilyConfig, alstroemeria: alstroemeriaConfig });
    private readonly bouquet = structuredClone(bouquetConfig);
    private view: FlowerView = this.initialView();

    private initialView(): FlowerView {
        const name = new URLSearchParams(location.search).get('flower');
        return name === 'lily' || name === 'alstroemeria' ? name : 'bouquet';
    }

    private createFlower(): FlowerBranch | Bouquet {
        return this.view === 'bouquet'
            ? new Bouquet(this.atlas, this.presets, this.bouquet)
            : new FlowerBranch(this.atlas, this.presets[this.view]);
    }

    private disposed = false;
    private disposeDebugPanel?: () => void;

    private previousTime = 0;

    private readonly secrets: BouquetSecrets;
    private readonly gestures: BouquetGestures;

    constructor(container: HTMLElement) {
        this.container = container;

        this.scene = new THREE.Scene();
        this.scene.background = this.stars.background;

        this.camera = new THREE.PerspectiveCamera(
            45,
            container.clientWidth / container.clientHeight,
            0.1,
            100,
        );

        const centerY = this.frameCenter();
        this.camera.position.set(0, centerY, this.frameDistance());

        this.renderer = new THREE.WebGLRenderer({
            antialias: true,
            powerPreference: 'high-performance',
        });

        this.renderer.setPixelRatio(
            this.pixelRatio(),
        )

        this.renderer.setSize(
            container.clientWidth,
            container.clientHeight,
        )

        container.appendChild(this.renderer.domElement);

        this.postProcessing = new PostProcessing(
            this.renderer,
            this.scene,
            this.camera,
        );

        this.pointerController = new PointerController(
            this.renderer.domElement,
        );

        this.controls = new OrbitControls(
            this.camera,
            this.renderer.domElement,
        );

        this.controls.target.y = centerY;
        this.setupControls();
        this.controls.update();
        this.controls.saveState();

        this.atlas = new GlyphAtlas(uniqueGlyphs);

        this.flower = this.createFlower();

        this.scene.add(this.flower.group);
        const debug = import.meta.env.DEV && new URLSearchParams(location.search).has('debug');
        if (!debug && this.flower instanceof Bouquet) {
            this.zoomHint = new ZoomHint(container, this.controls);
        }
        if (music.enabled && (music.src || import.meta.env.DEV)) {
            this.player = new MusicPlayer(container);
        }
        this.opening = new BouquetOpening(
            this.atlas, this.camera, this.controls,
            !debug && this.flower instanceof Bouquet ? this.flower : undefined,
        );
        this.stars.resize(container.clientWidth, container.clientHeight, this.renderer.getPixelRatio());
        this.scene.add(this.stars, this.opening);
        this.cardController = new CardController(
            this.renderer.domElement, this.camera, this.controls,
            () => this.flower instanceof Bouquet ? this.flower.paper : undefined,
        );

        this.secrets = new BouquetSecrets(this.renderer.domElement, this.camera, this.controls);
        this.scene.add(this.secrets);
        this.gestures = new BouquetGestures(
            this.renderer.domElement, this.camera, this.controls, this.opening,
            this.cardController, this.secrets, () => this.flower, debug,
        );
        this.gestures.sparks.resize(container.clientWidth, container.clientHeight, this.renderer.getPixelRatio());
        this.scene.add(this.gestures.sparks);
        this.wallpaper = new WallpaperDialog(container, () => {
            // Смена ориентации устройства не должна менять уже выбранный кадр.
            const source = this.camera.clone();
            return (frame, preview) => renderWallpaper(this.renderer, this.scene, source,
                this.stars, this.gestures.sparks, this.postProcessing.bloomPass, frame, preview);
        });


        window.addEventListener('resize', this.handleResize);

        if (import.meta.env.DEV && debug) {
            void import('../debug/createDebugPanel').then(({ createDebugPanel }) => {
                if (this.disposed) return;
                this.disposeDebugPanel = createDebugPanel(
                    () => this.flower.petals.map(
                        ({ petal }) => petal.mesh.material,
                    ),

                    this.postProcessing.bloomPass,

                    this.controls,

                    this.presets,
                    this.bouquet,
                    this.view,
                    (view) => {
                        this.view = view;
                        const distance = this.frameDistance();
                        this.controls.maxDistance = Math.max(25, distance * 1.4);
                        this.controls.target0.set(0, this.frameCenter(), 0);
                        this.controls.position0.set(0, this.frameCenter(), distance);
                        this.controls.reset();
                    },
                    () => {
                        if (this.flower instanceof Bouquet) this.flower.paper.updateSettings(this.bouquet.paper);
                    },
                    this.rebuildFlower,
                    () => this.flower.rebuildCenter(),

                    (progress) => {
                        this.flower.setBloomProgress(progress);
                    },
                );
            });
        }
    }

    private rebuildFlower = (): void => {
        // При изменении ширины букета сохраняем выбранный пользователем зум.
        const distance = this.frameDistance();
        this.controls.maxDistance = Math.max(25, distance * 1.4);
        this.camera.position.sub(this.controls.target)
            .multiplyScalar(distance / this.controls.position0.z)
            .add(this.controls.target);
        this.controls.position0.z = distance;

        this.scene.remove(this.flower.group);

        this.flower.dispose();

        this.flower = this.createFlower();

        this.scene.add(this.flower.group);
    };

    private setupControls(): void {
        this.controls.enableDamping = true;
        this.controls.dampingFactor = 0.12;

        this.controls.enablePan = true;
        this.controls.screenSpacePanning = true;
        this.controls.zoomToCursor = false;
        this.controls.touches.TWO = THREE.TOUCH.DOLLY_PAN;

        this.controls.minDistance = 2;
        this.controls.maxDistance = Math.max(25, this.frameDistance() * 1.4);

        this.controls.rotateSpeed = 0.6;
        this.controls.zoomSpeed = 0.8;

        this.controls.autoRotate = false;
        this.controls.autoRotateSpeed = 0.5;
    }

    private frameCenter(): number {
        return this.view === 'bouquet' ? -1.32
            : (flowerRadius - this.presets[this.view].stem.height) / 2;
    }

    private frameDistance(): number {
        const mixed = this.view === 'bouquet';
        const halfHeight = mixed ? 7.35 : flowerRadius - this.frameCenter();
        const halfWidth = mixed ? 6.05 * Math.max(1, this.bouquet.spread) : flowerRadius;
        const halfFov = THREE.MathUtils.degToRad(this.camera.fov / 2);
        return (mixed ? 2.2 : 1.1) + Math.max(halfHeight, halfWidth / this.camera.aspect) * 1.1 / Math.tan(halfFov);
    }

    private pixelRatio(): number {
        return Math.min(window.devicePixelRatio, matchMedia('(pointer: coarse)').matches ? 1.5 : 2);
    }

    private handleResize = (): void => {
        const width = this.container.clientWidth;
        const height = this.container.clientHeight;

        if (!width || !height) {
            return;
        }

        const pixelRatio = this.pixelRatio();

        const previous = this.frameDistance();
        this.camera.aspect = width / height;
        const distance = this.frameDistance();
        this.controls.maxDistance = Math.max(25, distance * 1.4);
        this.controls.position0.z = distance;
        this.camera.position.sub(this.controls.target)
            .multiplyScalar(distance / previous)
            .add(this.controls.target);
        this.camera.updateProjectionMatrix();

        this.stars.resize(width, height, pixelRatio);
        this.gestures.sparks.resize(width, height, pixelRatio);
        this.renderer.setPixelRatio(pixelRatio);
        this.renderer.setSize(width, height);

        this.postProcessing.resize(
            width,
            height,
            pixelRatio,
        );
    };

    private animate = (time: number): void => {
        const deltaTime = this.previousTime
            ? Math.min(
                (time - this.previousTime) / 1000,
                0.1,
            )
            : 0;

        this.previousTime = time;

        // Останавливаем симуляцию на выбранном кадре до закрытия предпросмотра.
        if (this.wallpaper.open) return;
        this.wallpaper.show(this.view === 'bouquet' && !this.opening.playing);
        this.skyTime += deltaTime;
        this.stars.material.uniforms.time.value = this.skyTime;
        this.opening.visible = this.view === 'bouquet';
        // Пока читают открытку, вступление не должно включить управление камерой.
        if (this.opening.visible && !this.cardController.isOpen) this.opening.update(deltaTime);
        if (!this.opening.playing) this.zoomHint?.showOnce();
        this.gestures.update(deltaTime);
        if (this.controls.enabled) this.controls.update(deltaTime);

        this.camera.updateMatrixWorld();
        this.secrets.update(deltaTime, this.flower instanceof Bouquet ? this.flower : undefined, this.opening.seconds);

        const interaction = !this.controls.enabled ? null : this.pointerController.update(
            deltaTime,
            this.camera,
            this.flower.colliders,
        );

        this.flower.update(
            deltaTime,
            this.gestures.rotating ? null : interaction,
            this.pointerController.activeCollider,
        );

        this.postProcessing.render(deltaTime);
        this.player?.draw(
            this.renderer,
            this.opening.visible && !this.opening.playing,
            this.controls.getAzimuthalAngle(),
            this.controls.position0.z / this.controls.getDistance(),
            deltaTime, this.skyTime, this.opening.playerEntrance,
        );
    };

    public start(): void {
        this.renderer.setAnimationLoop(this.animate);

        setTimeout(() => {
            console.table({
                drawCalls: this.renderer.info.render.calls,
                triangles: this.renderer.info.render.triangles,
                geometries: this.renderer.info.memory.geometries,
                textures: this.renderer.info.memory.textures,
            });
        }, 1000);
    }

    public destroy(): void {
        this.disposed = true;
        this.disposeDebugPanel?.();
        this.renderer.setAnimationLoop(null);
        this.wallpaper.dispose();
        this.player?.dispose();
        this.zoomHint?.dispose();
        this.cardController.dispose();
        this.pointerController.dispose();

        window.removeEventListener('resize', this.handleResize);

        this.flower.dispose();
        this.opening.dispose();
        this.stars.dispose();
        this.atlas.dispose();

        this.secrets.dispose();
        this.gestures.dispose();
        this.controls.dispose();
        this.postProcessing.dispose();
        this.renderer.dispose();
        this.renderer.domElement.remove();
    }
}