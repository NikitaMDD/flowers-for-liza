attribute vec2 paperUV;
attribute float crease;
varying vec2 vUV;
varying vec2 vPaper;
varying float vCrease;
varying vec3 vNormal;
varying vec3 vView;

void main() {
    vUV = uv;
    vPaper = paperUV;
    vCrease = crease;
    vec4 eye = modelViewMatrix * vec4(position, 1.0);
    vNormal = normalMatrix * normal;
    vView = -eye.xyz;
    gl_Position = projectionMatrix * eye;
}
