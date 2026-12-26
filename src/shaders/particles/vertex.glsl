attribute vec3 aPosition;
attribute vec3 aNormal;
attribute vec3 aColor;
attribute vec2 aGlyphIndex;
attribute float aSize;

uniform float uGridSize;
uniform float uScatter;
uniform bool uDoubleSided;

uniform float uAmbient;
uniform float uFill;
uniform float uDiffuse;
uniform float uSpecular;
uniform float uShininess;

uniform float uRimStrength;
uniform float uRimPower;

uniform vec3 uLightDirection;
uniform vec3 uLightColor;
uniform vec3 uRimColor;

varying vec2 vUv;
varying vec2 vReverseUv;

varying vec3 vColor;
varying float vVisibility;

uniform bool uAlwaysVisible;

void main() {
    // Обе раскладки занимают одну сетку. При переходе через вертикаль
    // меняются только координаты в атласе, геометрия строки не скачет.
    vec2 columns = mod(aGlyphIndex, uGridSize);
    vec2 rows = uGridSize - floor(aGlyphIndex / uGridSize) - 1.0;
    vUv = (uv + vec2(columns.x, rows.x)) / uGridSize;
    vReverseUv = (1.0 - uv + vec2(columns.y, rows.y)) / uGridSize;

    // Position

    vec4 mvPosition =
        modelViewMatrix * vec4(aPosition, 1.0);

    // При сборке ветки каждая буква прилетает по своей дуге.
    if (uScatter > 0.0) {
        float seed = float(gl_InstanceID) * 2.39996;
        float radius = uScatter * (1.2 + fract(seed * .17) * 4.);
        mvPosition.xyz += vec3(cos(seed + uScatter*2.) * radius,
            sin(seed + uScatter*2.) * radius - uScatter*2., cos(seed * .31)*uScatter);
    }

    // Normal

    vec3 N = normalize(normalMatrix * aNormal);
    vec3 V = normalize(-mvPosition.xyz);

    vec3 L = normalize(
        mat3(viewMatrix) * uLightDirection
    );

    // Visibility

    float facing = dot(N, V);

    if (uDoubleSided) {
        if (facing < 0.0) {
            N = -N;
        }

        facing = abs(facing);
    }

    vVisibility = uAlwaysVisible
        ? 1.0
        : smoothstep(
            0.0,
            uDoubleSided ? 0.18 : 0.35,
            facing
        );

    // Ambient

    vec3 ambient = aColor * (uAmbient + uFill);

    // Diffuse

    float diffuseFactor = max(dot(N, L), 0.0);

    vec3 diffuse =
        aColor *
        uLightColor *
        diffuseFactor *
        uDiffuse;

    // Specular

    vec3 H = normalize(L + V);

    float specularFactor = pow(
        max(dot(N, H), 0.0),
        uShininess
    );

    vec3 specular =
        uLightColor *
        specularFactor *
        uSpecular *
        step(0.001, diffuseFactor);

    // Rim Light

    float rimFactor = pow(
        1.0 - clamp(facing, 0.0, 1.0),
        uRimPower
    );

    vec3 rim =
        uRimColor *
        rimFactor *
        uRimStrength;

    // Final color

    vColor = ambient + diffuse + specular + rim;

    // Размер букв меняется вместе с масштабом цветка на ветке.
    float glyphSize = aSize * length(modelViewMatrix[0].xyz);
    glyphSize *= 1.0 - uScatter * 0.75;
    if (uDoubleSided) {
        // Строки идут вдоль сечений y = const. Нормаль уже обращена к камере.
        vec3 tangent = normalize(cross(modelViewMatrix[1].xyz, N));
        if (dot(tangent, modelViewMatrix[0].xyz) < 0.0) tangent = -tangent;
        vec3 up = cross(N, tangent);
        mvPosition.xyz += (tangent * position.x + up * position.y) * glyphSize;
        // Небольшой зазор между касательной плоскостью и сеткой глубины.
        mvPosition.xyz += V * (0.035 * glyphSize);
    } else {
        mvPosition.xy += position.xy * glyphSize;
    }

    gl_Position = projectionMatrix * mvPosition;
}