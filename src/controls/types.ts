import type { Vector3 } from 'three';

export interface PointerInteraction {
    position: Vector3;
    direction: Vector3;
    intensity: number;
    isPressed: boolean;
}

