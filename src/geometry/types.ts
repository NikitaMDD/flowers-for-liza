import type {
    Vector3,
    Color,
} from 'three';

export interface ParametricSurface {
    getPoint(
        u: number,
        v: number,
        target: Vector3,
    ): Vector3;

    getNormal(
        u: number,
        v: number,
        target: Vector3,
    ): Vector3;

    getColor(
        u: number,
        v: number,
        target: Color,
    ): Color;
}