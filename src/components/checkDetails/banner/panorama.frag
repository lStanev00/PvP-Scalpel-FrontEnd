#version 300 es
precision highp float;

in vec2 uv;
out vec4 pixel;
uniform sampler2D landscape;
uniform vec3 lightColor;
uniform vec2 drift;
uniform int effect;
uniform float time;

float hash(vec2 p) {
    vec3 v = fract(p.xyx * vec3(.1031, .1030, .0973));
    v += dot(v, v.yzx + 33.33);
    return fract((v.x + v.y) * v.z);
}

float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3. - 2. * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x),
               mix(hash(i + vec2(0, 1)), hash(i + vec2(1)), f.x), f.y);
}

float motes(vec2 p, float scale) {
    vec2 field = p * scale + vec2(-drift.x, drift.y) * time * 1.8;
    float seed = hash(floor(field));
    vec2 center = .5 + .31 * sin(vec2(57., 129.) * seed + time * vec2(.63, .28));
    vec2 d = fract(field) - center;
    float distance2 = dot(d, d);
    float spark = exp(-distance2 * 650.) + .18 * exp(-distance2 * 65.);
    return spark * (.5 + .5 * sin(time * 1.5 + 137. * seed)) * smoothstep(.34, 1., seed);
}

// Every 13 seconds a single, soft accent passes through the scene.
float signature(vec2 p) {
    float t = (mod(time + 9., 13.) - 1.8) / 3.6;
    if (t <= 0. || t >= 1.) return 0.;
    float pulse = sin(t * 3.141593);
    if (effect <= 1) {
        // Arrow or descending meteor, with a bright tip and fading trail.
        float head = (t - .5) * 3.6;
        float tail = head - p.x;
        float y = p.y - (effect == 0 ? .14 - .082 * p.x : -.16 + .34 * p.x);
        float beam = exp(-abs(y) * 180.) * exp(-max(0., tail) * 3.) * step(0., tail);
        float tip = exp(-length(vec2(tail, y)) * 36.);
        return pulse * (beam + tip);
    }
    if (effect == 2) {
        float r = length(p);
        float mark = pow(abs(cos(12. * atan(p.y, p.x) + 2. * t)), 14.);
        return pulse * (.38 + mark) * exp(-abs(r - .23 - t * .17) * 95.);
    }
    if (effect == 3) {
        float offset = .17 * noise(vec2(p.y * 10., 4. * t)) + .043 * noise(vec2(57. * p.y, t));
        float strike = abs(p.x + p.y * .38 - .48 + offset);
        return pulse * pulse * exp(-strike * 140.) * (1. - smoothstep(.06, .32, p.y));
    }
    if (effect == 4) {
        float arc = abs(length((p - vec2(.02, -1.5)) * vec2(.55, 1.)) - 1.64);
        return pulse * exp(-arc * 100. - abs(p.x - (t - .5) * 2.6) * 3.);
    }
    float ray = noise(vec2(16. * (p.x + .36 * p.y + .2 * t), t));
    return .23 * ray * ray * pulse * (1. - smoothstep(.0, .55, p.y));
}

void main() {
    // Local units in panorama heights, centered on the celestial body.
    vec2 p = (uv - vec2(.5, 129. / 360.)) * vec2(2080. / 360., 1.);
    float lake = smoothstep(.758, .88, uv.y) * (1. - smoothstep(.4, 1.4, abs(p.x)));
    float ripple = sin(uv.y * 177. + time * 1.55 + p.x * 5.) + .52 * sin(uv.y * 365. - time);
    vec2 st = uv + lake * vec2(.0018 * ripple, .0011 * sin(uv.y * 131. + time));
    vec3 base = texture(landscape, st).rgb;
    float haze = noise(p * vec2(3., 12.) - time * drift * .52);
    float mist = .11 * haze * haze * exp(-abs(p.y - .28) * 6.);
    float light = mist + motes(p, 6.) + .45 * motes(p, 13.) + signature(p);
    base *= 1. + lake * .07 * ripple + .045 * sin(time * 1.32) * exp(-2. * length(p));
    pixel = vec4(base + lightColor * light, 1.);
}
