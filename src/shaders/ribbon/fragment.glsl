varying float vShade;
uniform vec3 uColor;
uniform sampler2D uPrint;
varying vec3 vNormal;
varying vec3 vView;
varying vec3 vLocal;
varying vec2 vUV;

void main() {
    vec3 n = normalize(vNormal) * (gl_FrontFacing ? 1. : -1.);
    vec3 v = normalize(vView);
    vec3 l = normalize(mat3(viewMatrix) * vec3(-0.45, 0.8, 0.72));
    vec3 h = normalize(l + v);
    // Вдоль волокон блик растянут сильнее, чем поперёк.
    vec3 dx = dFdx(-vView), dy = dFdy(-vView);
    vec3 fiber = normalize(dx * dFdy(vUV.y) - dy * dFdx(vUV.y));
    float spec = pow(max(dot(n,h), 0.), 8.) * exp(-24. * pow(abs(dot(fiber,h)), 2.));
    float rim = pow(1. - abs(dot(n,v)), 3.);
    float edge = smoothstep(.44, .49, abs(vUV.y - .5));
    float ink = texture2D(uPrint, vec2(gl_FrontFacing ? vUV.x : 1. - vUV.x, vUV.y) * vec2(2.5, .28)).a;
    float shade = .18 + .55 * max(dot(n,l), 0.);
    float occlusion = mix(.48, 1., smoothstep(.68, 1.44, length(vLocal)));
    vec3 sheen = vec3(1., .52, .56) * (.32 * spec + .16 * rim + .12 * edge + .11 * ink);
    gl_FragColor = vec4((uColor * shade + sheen) * occlusion * vShade, 1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
}
