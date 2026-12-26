import * as THREE from 'three';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import type { StarField } from '../objects/StarField';

export interface WallpaperFrame {
    width: number;
    height: number;
    scale: number;
    clock: boolean;
}

export function wallpaperCamera(source: THREE.PerspectiveCamera, frame: WallpaperFrame) {
    const camera = source.clone();
    const { width, height, clock, scale } = frame;
    // Оставляем оптическую ось и перспективу при смене формата кадра.
    // 6.05 и 7.35 — полуширина и полувысота букета на общем плане.
    const fit = (aspect: number) => Math.min(1, aspect * 7.35 / 6.05);
    camera.zoom *= scale * fit(width/height) / fit(source.aspect);
    camera.setViewOffset(width, height, 0, clock ? -height * .085 : 0, width, height);
    return camera;
}

// Буферы WebGL начинаются с нижнего ряда, ImageData — с верхнего.
function flipRows(pixels: Uint8Array, width: number, height: number) {
    const stride = 4 * width;
    const row = new Uint8Array(stride);
    for (let y = 0; y < Math.floor(height / 2); y++) {
        const top = y * stride, bottom = (height - 1 - y) * stride;
        row.set(pixels.subarray(top, top + stride));
        pixels.copyWithin(top, bottom, bottom + stride);
        pixels.set(row, bottom);
    }
}

export function renderWallpaper(
    renderer: THREE.WebGLRenderer, scene: THREE.Scene, source: THREE.PerspectiveCamera,
    stars: StarField, sparks: THREE.Object3D, glow: UnrealBloomPass,
    frame: WallpaperFrame, preview: boolean,
): HTMLCanvasElement {
    const factor = preview ? Math.min(1, 1200 / Math.max(frame.width, frame.height)) : 1;
    const w = Math.round(frame.width * factor), h = Math.round(frame.height * factor);
    const gl = renderer.getContext();
    const limit = Math.min(renderer.capabilities.maxTextureSize, gl.getParameter(gl.MAX_RENDERBUFFER_SIZE));
    if (Math.max(w,h) > limit || gl.isContextLost()) throw new Error('Unsupported render size');

    const camera = wallpaperCamera(source, frame);
    const previous = renderer.getRenderTarget();
    const starCount = stars.geometry.drawRange.count;
    const ratio = stars.material.uniforms.ratio.value;
    const showSparks = sparks.visible;
    const linear = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType });
    const output = new THREE.WebGLRenderTarget(w, h, { depthBuffer: false });
    // Только свечение считаем в уменьшенном разрешении для экономии видеопамяти.
    const bloomSize = new THREE.Vector2(w,h).multiplyScalar(Math.min(1,1200/Math.max(w,h)));
    const bloom = new UnrealBloomPass(bloomSize, glow.strength, glow.radius, glow.threshold);
    const convert = new OutputPass();
    const pixels = new Uint8Array(w*h*4);
    try {
        sparks.visible = false;
        stars.resize(frame.width/2, frame.height/2, 2 * factor);
        renderer.setRenderTarget(linear);
        renderer.render(scene, camera);
        if (glow.enabled) bloom.render(renderer, output, linear, 0, false);
        convert.render(renderer, output, linear, 0, false);
        renderer.readRenderTargetPixels(output, 0, 0, w, h, pixels);
        if (gl.isContextLost() || !pixels.some(value => value > 0)) throw new Error('Empty frame');
    } finally {
        renderer.setRenderTarget(previous);
        sparks.visible = showSparks;
        stars.geometry.setDrawRange(0,starCount);
        stars.material.uniforms.ratio.value = ratio;
        bloom.dispose();
        convert.dispose();
        linear.dispose();
        output.dispose();
    }
    flipRows(pixels,w,h);
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) throw new Error('Canvas unavailable');
    ctx.putImageData(new ImageData(new Uint8ClampedArray(pixels.buffer), w, h), 0, 0);
    return canvas;
}
