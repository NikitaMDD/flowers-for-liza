uniform sampler2D uPrint;
uniform vec3 uColor;
uniform float uOpacity;
varying vec2 vUV;
varying vec2 vPaper;
varying float vCrease;
varying vec3 vNormal;
varying vec3 vView;

void main() {
    vec3 n = normalize(vNormal);
    vec3 view = normalize(vView);
    if (!gl_FrontFacing) n = -n;
    vec3 light = normalize(mat3(viewMatrix) * vec3(-0.45, 0.85, 0.65));
    float diffuse = max(0.0, dot(n, light));
    float rim = pow(1.0 - abs(dot(n, view)), 3.0);
    vec2 dist = min(vUV, 1.0 - vUV) / max(fwidth(vUV), vec2(0.00001));
    float edge = 1.0 - smoothstep(0.1, 1.4, min(dist.x, dist.y));
    float ink = texture2D(uPrint, vPaper).a;
    float shade = (0.17 + diffuse * 0.62 + rim * 0.32) * (0.77 + vCrease * 0.48);
    shade *= mix(0.52, 1.0, smoothstep(0.0, 0.46, vUV.y));
    vec3 color = uColor * shade + vec3(1., 0.55, 0.6) * (ink * 0.16 + edge * 0.2);
    float alpha = uOpacity * (0.84 + ink * 0.6 + rim * 0.35 + edge * 0.8);
    gl_FragColor = vec4(color, min(alpha, 0.92));
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
}
