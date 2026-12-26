attribute float shade;
varying float vShade;
varying vec3 vNormal;
varying vec3 vView;
varying vec3 vLocal;
varying vec2 vUV;

void main() {
    vec4 pos = modelViewMatrix * vec4(position, 1.);
    vView = -pos.xyz;
    vNormal = normalMatrix * normal;
    vUV = uv;
    vShade = shade;
    vLocal = position;
    gl_Position = projectionMatrix * pos;
}
