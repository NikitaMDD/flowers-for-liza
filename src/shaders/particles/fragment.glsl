uniform sampler2D uAtlas;
uniform float uTransmission;

varying vec2 vUv;
varying vec2 vReverseUv;
uniform float uTurn;
varying vec3 vColor;
varying float vVisibility;

void main() {
    float ink;
    if (uTurn <= 0.0) ink = texture2D(uAtlas, vUv).a;
    else if (uTurn >= 1.0) ink = texture2D(uAtlas, vReverseUv).a;
    else {
        float front = texture2D(uAtlas, vUv).a;
        float back = texture2D(uAtlas, vReverseUv).a;
        ink = mix(front, back, uTurn);
    }
    float transition = 4.0 * uTurn * (1.0 - uTurn);
    float alpha = ink * vVisibility * (1.0 - .28 * transition);

    if (alpha < 0.05) {
        discard;
    }

    #ifdef TRANSMITTED_GLYPHS
        alpha *= uTransmission;
    #endif

    gl_FragColor = vec4(mix(vColor, vec3(1.,.79,.72), .16*transition), alpha);

    #include <tonemapping_fragment>
    #include <colorspace_fragment>
}