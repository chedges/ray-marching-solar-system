const maxSteps = 100;
const raySource = `precision highp float;
precision highp int;

uniform vec2 resolution;
uniform vec2 framing;
uniform float time;
uniform int mode;
uniform vec3 eye;
uniform mat3 basis;
uniform float focal;

struct March {
    float travel;
    float distanceToScene;
    int material;
    int count;
    int status;
};

vec3 ray(vec2 pixel) {
    return normalize(basis * vec3((pixel - resolution * (0.5 + framing)) / resolution.y, focal));
}

mat2 turn(float a) {
    float s = sin(a), c = cos(a);
    return mat2(c,s,-s,c);
}

`;

const diagnosticSource = `float hash(vec2 p) {
    vec3 v = fract(p.xyx * vec3(.1031,.1030,.0973));
    v += dot(v, v.yzx + 33.33);
    return fract((v.x + v.y)*v.z);
}

vec3 heat(float count) {
    float x = clamp((count-3.)/53.,0.,1.);
    vec3 c = mix(vec3(.065,.025,.19),vec3(.23,.18,.91),smoothstep(.0,.22,x));
    c = mix(c,vec3(.1,.92,.94),smoothstep(.22,.42,x));
    c = mix(c,vec3(1.,.28,.26),smoothstep(.42,.75,x));
    return mix(c,vec3(1.,.95,.44),smoothstep(.75,1.,x));
}

`;

const marchSource = `vec2 scene(vec3 p) {
    vec2 obj = field(p);
    return p.y < obj.x ? vec2(p.y,0.) : obj;
}

March march(vec3 ro, vec3 rd, int limit) {
    float t = 0.;
    March m;
    for(int i = 0; i < ${maxSteps}; i++) {
        vec2 h = scene(ro + rd*t);
        int status = h.x < max(0.0008,t*0.00016) ? 1 : t > 48. ? 2 : 0;
        m = March(t,h.x,int(h.y),i+1,status);
        if (status != 0 || i+1 == limit) break;
        t += h.x;
    }
    return m;
}

vec3 normalAt(vec3 p) {
    vec2 e = vec2(0.001,-0.001);
    return normalize(e.xyy * field(p+e.xyy).x + e.yyx * field(p+e.yyx).x
        + e.yxy * field(p+e.yxy).x + e.xxx * field(p+e.xxx).x);
}

${diagnosticSource}
`;
