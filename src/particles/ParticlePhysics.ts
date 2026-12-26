import type {
    PointerInteraction,
} from '../controls/types';

import {
    particlePhysicsConfig,
} from '../config/particles';

export class ParticlePhysics {
    private readonly origins: Float32Array;
    private readonly positions: Float32Array;
    private readonly velocities: Float32Array;

    private moving = false;

    constructor(positions: Float32Array) {
        this.positions = positions;
        this.origins = positions.slice();

        this.velocities = new Float32Array(
            positions.length,
        );
    }

    public update(
        deltaTime: number,
        pointer: PointerInteraction | null,
    ): boolean {
        if (!this.moving && !pointer) return false;
        this.moving = false;

        const {
            interactionRadius,
            repulsionStrength,
            dragStrength,
            stiffness,
            damping,
            maxDeltaTime,
        } = particlePhysicsConfig;

        const dt = Math.min(deltaTime, maxDeltaTime);

        const radiusSquared =
            interactionRadius * interactionRadius;

        for (let i = 0; i < this.positions.length; i += 3) {
            const x = this.positions[i]!;
            const y = this.positions[i + 1]!;
            const z = this.positions[i + 2]!;

            const originX = this.origins[i]!;
            const originY = this.origins[i + 1]!;
            const originZ = this.origins[i + 2]!;

            let vx = this.velocities[i]!;
            let vy = this.velocities[i + 1]!;
            let vz = this.velocities[i + 2]!;

            // Возвращение к исходной позиции
            let fx = (originX - x) * stiffness;
            let fy = (originY - y) * stiffness;
            let fz = (originZ - z) * stiffness;

            // Затухание
            fx -= vx * damping;
            fy -= vy * damping;
            fz -= vz * damping;

            // Отталкивание от курсора
            if (pointer) {
                const dx = x - pointer.position.x;
                const dy = y - pointer.position.y;
                const dz = z - pointer.position.z;

                const distanceSquared =
                    dx * dx + dy * dy + dz * dz;

                if (
                    distanceSquared < radiusSquared &&
                    distanceSquared > 0.000001
                ) {
                    const distance = Math.sqrt(distanceSquared);

                    const falloff =
                        1 - distance / interactionRadius;

                    const influence =
                        falloff * falloff * pointer.intensity;

                    const repulsion =
                        influence * repulsionStrength;

                    const drag = pointer.isPressed
                        ? 0
                        : influence * dragStrength;

                    fx += (dx / distance) * repulsion;
                    fy += (dy / distance) * repulsion;
                    fz += (dz / distance) * repulsion;

                    fx += pointer.direction.x * drag;
                    fy += pointer.direction.y * drag;
                    fz += pointer.direction.z * drag;
                }
            }

            // Обновление скорости
            vx += fx * dt;
            vy += fy * dt;
            vz += fz * dt;

            // Обновление позиции
            this.positions[i] = x + vx * dt;
            this.positions[i + 1] = y + vy * dt;
            this.positions[i + 2] = z + vz * dt;

            if (Math.abs(vx) + Math.abs(vy) + Math.abs(vz) > 0.0001 ||
                Math.abs(x - originX) + Math.abs(y - originY) + Math.abs(z - originZ) > 0.00001) {
                this.moving = true;
            }

            // Сохраняем скорость для следующего кадра
            this.velocities[i] = vx;
            this.velocities[i + 1] = vy;
            this.velocities[i + 2] = vz;
        }

        if (!this.moving) {
            this.positions.set(this.origins);
            this.velocities.fill(0);
        }
        return true;
    }
}