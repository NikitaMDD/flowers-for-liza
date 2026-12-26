import * as THREE from 'three';

import { pointerConfig } from '../config/particles';

import type { PointerInteraction } from './types';

export class PointerController {
    private readonly element: HTMLElement;

    private readonly pointer = new THREE.Vector2();

    private readonly screenPosition = new THREE.Vector2();
    private readonly previousScreenPosition = new THREE.Vector2();
    private readonly pressPosition = new THREE.Vector2();

    private readonly raycaster = new THREE.Raycaster();

    private readonly intersection = new THREE.Vector3();
    private readonly previousIntersection = new THREE.Vector3();

    private readonly direction = new THREE.Vector3();

    private readonly interaction: PointerInteraction = {
        position: this.intersection,
        direction: this.direction,
        intensity: 0,
        isPressed: false,
    };

    private readonly pointers = new Set<number>();

    private active = false;
    private pressed = false;
    private dragging = false;
    private hasIntersection = false;

    private pressTime = 0;
    private intensity = 0;

    private pointerType = '';

    public activeCollider: THREE.Mesh | null = null;

    constructor(element: HTMLElement) {
        this.element = element;

        this.element.addEventListener(
            'pointermove',
            this.handlePointerMove,
        );

        this.element.addEventListener(
            'pointerdown',
            this.handlePointerDown,
        );

        this.element.addEventListener(
            'pointerleave',
            this.handlePointerLeave,
        );

        window.addEventListener(
            'pointerup',
            this.handlePointerUp,
        );

        window.addEventListener(
            'pointercancel',
            this.handlePointerUp,
        );

        window.addEventListener(
            'blur',
            this.reset,
        );
    }

    private updateCoordinates(event: PointerEvent): void {
        const rect = this.element.getBoundingClientRect();

        const x = event.clientX - rect.left;
        const y = event.clientY - rect.top;

        this.pointer.set(
            (x / rect.width) * 2 - 1,
            -(y / rect.height) * 2 + 1,
        );

        this.screenPosition.set(x, y);

        if (!this.active) {
            this.previousScreenPosition.copy(
                this.screenPosition,
            );
        }

        this.active = true;
        this.pointerType = event.pointerType;
    }

    private handlePointerMove = (
        event: PointerEvent,
    ): void => {
        if (!event.isPrimary) {
            return;
        }

        this.updateCoordinates(event);

        if (this.pressed) {
            const distance =
                this.screenPosition.distanceTo(
                    this.pressPosition,
                );

            if (distance > pointerConfig.dragThreshold) {
                this.dragging = true;
            }
        }
    };

    private handlePointerDown = (
        event: PointerEvent,
    ): void => {
        this.pointers.add(event.pointerId);

        if (!event.isPrimary || event.button !== 0) {
            return;
        }

        this.updateCoordinates(event);

        this.pressed = true;
        this.dragging = false;

        this.pressTime = performance.now();

        this.pressPosition.copy(this.screenPosition);
    };

    private handlePointerUp = (
        event: PointerEvent,
    ): void => {
        this.pointers.delete(event.pointerId);

        if (!event.isPrimary) {
            return;
        }

        this.pressed = false;
        this.dragging = false;

        if (
            event.pointerType !== 'mouse' ||
            event.type === 'pointercancel'
        ) {
            this.active = false;
        }
    };

    private handlePointerLeave = (): void => {
        this.active = false;
    };

    private reset = (): void => {
        this.active = false;
        this.pressed = false;
        this.dragging = false;
        this.hasIntersection = false;
        this.intensity = 0;

        this.pointers.clear();
    };

    public update(
        deltaTime: number,
        camera: THREE.Camera,
        collider: THREE.Sphere | THREE.Mesh | THREE.Mesh[],
    ): PointerInteraction | null {

        const previousCollider = this.activeCollider;

        this.activeCollider = null;

        const {
            maxSpeed,
            acceleration,
            decay,
            holdIntensity,
            holdDelay,
        } = pointerConfig;

        const distance =
            this.screenPosition.distanceTo(
                this.previousScreenPosition,
            );

        this.previousScreenPosition.copy(
            this.screenPosition,
        );

        // Короткое касание обрабатывает BouquetGestures. Физика букв
        // нужна только при удержании, пока палец не начал вращать букет.
        const waitingForHold = this.pointerType === 'touch' && this.pressed &&
            performance.now() - this.pressTime < holdDelay;

        const isPinching = this.pointers.size > 1;

        if (
            !this.active ||
            // После затухания силы неподвижный курсор больше не требует raycast.
            (!this.pressed && distance === 0 && this.intensity < .001) ||
            this.dragging ||
            waitingForHold ||
            isPinching
        ) {
            this.hasIntersection = false;
            this.intensity = 0;

            return null;
        }

        this.raycaster.setFromCamera(
            this.pointer,
            camera,
        );

        let hit: THREE.Vector3 | null = null;

        if (collider instanceof THREE.Sphere) {
            hit = this.raycaster.ray.intersectSphere(
                collider,
                this.intersection,
            );
        } else {
            const colliders = Array.isArray(collider)
                ? collider
                : [collider];

            for (const object of colliders) {
                object.updateWorldMatrix(true, false);
            }

            const intersections =
                this.raycaster.intersectObjects(
                    colliders,
                    false,
                );

            const firstHit = intersections[0];

            if (firstHit?.object instanceof THREE.Mesh) {
                const object = firstHit.object;

                this.activeCollider = object;

                if (previousCollider !== object) {
                    this.hasIntersection = false;
                }

                this.intersection.copy(firstHit.point);

                object.worldToLocal(this.intersection);

                hit = this.intersection;
            }
        }

        if (!hit) {
            this.hasIntersection = false;
            this.intensity = 0;

            return null;
        }

        const speed =
            distance / Math.max(deltaTime, 0.001);

        const normalizedSpeed = THREE.MathUtils.clamp(
            speed / maxSpeed,
            0,
            1,
        );

        const isHolding =
            this.pressed &&
            !this.dragging &&
            performance.now() - this.pressTime >= holdDelay;

        const targetIntensity = isHolding
            ? holdIntensity
            : normalizedSpeed;

        const smoothing = targetIntensity > this.intensity
            ? acceleration
            : decay;

        this.intensity = THREE.MathUtils.damp(
            this.intensity,
            targetIntensity,
            smoothing,
            deltaTime,
        );

        if (this.hasIntersection && distance > 0) {
            this.direction
                .subVectors(
                    this.intersection,
                    this.previousIntersection,
                )
                .normalize();
        } else {
            this.direction.set(0, 0, 0);
        }

        this.previousIntersection.copy(
            this.intersection,
        );

        this.hasIntersection = true;

        if (this.intensity < 0.001) {
            return null;
        }

        this.interaction.intensity = this.intensity;
        this.interaction.isPressed = isHolding;

        return this.interaction;
    }

    public dispose(): void {
        this.element.removeEventListener(
            'pointermove',
            this.handlePointerMove,
        );

        this.element.removeEventListener(
            'pointerdown',
            this.handlePointerDown,
        );

        this.element.removeEventListener(
            'pointerleave',
            this.handlePointerLeave,
        );

        window.removeEventListener(
            'pointerup',
            this.handlePointerUp,
        );

        window.removeEventListener(
            'pointercancel',
            this.handlePointerUp,
        );

        window.removeEventListener(
            'blur',
            this.reset,
        );
    }
}