const singularitySource = `${raySource}
uniform float pulseAge;

float surge() {
    return smoothstep(.0,.17,pulseAge)*exp(-1.36*pulseAge);
}

const vec3 center = vec3(0., 2.13, 0.);
const float radius = 1.17;
const vec3 amber = vec3(1.,.38,.095);
const vec3 ice = vec3(.12,.63,1.);

float shard(vec3 p, vec3 size, float spin) {
    p.xz = turn(spin) * p.xz;
    p.x += .21*p.y;
    p.z -= .13*p.y;
    vec3 q = abs(p);
    vec2 side = q.xz-size.xz;
    float d = max(side.x,side.y);
    d = max(d, dot(q.xz,vec2(.8,.6))-dot(size.xz,vec2(.56,.52)));
    vec2 cap = q.xz + max(0.,p.y)*size.xz/size.y*.68 - size.xz*.9;
    d = max(d, max(cap.x,cap.y));
    d = max(d, dot(p,vec3(.68,.46,-.52)) - size.y*.42);
    d = max(d, dot(p,vec3(-.72,.43,.52)) - size.y*.43);
    d = max(d, dot(p,vec3(.56,-.56,.53)) - size.y*.43);
    d = max(d, dot(p,vec3(-.5,-.6,-.60)) - size.y*.45);
    return d*.8 - .015;
}

vec2 field(vec3 p) {
    vec3 q = p - center;
    vec2 h = vec2(length(q)-radius,1.);
    float rock = shard(p-vec3(-3.23,1.14+.085*cos(.57*time),.92),vec3(.29,.91,.28),time*.14+.3);
    rock = min(rock,shard(p-vec3(3.45,1.02+.11*sin(.7*time),.43),vec3(.24,.68,.26),-time*.21));
    if(rock < h.x) h = vec2(rock,2.);

    vec3 orbit = q;
    orbit.xy = turn(-.27)*orbit.xy;
    orbit.xz = turn(time*.17+.53)*orbit.xz;
    float moon = length(orbit-vec3(2.72,.56,.0))-.245;
    if(moon < h.x) h = vec2(moon,3.);

    vec3 v = p;
    v.x = abs(v.x);
    float tower = shard(v-vec3(6.18,.0,-2.35),vec3(.57,2.48,.57),.71);
    tower = min(tower,shard(v-vec3(5.18,-.18,-3.4),vec3(.47,1.5,.42),-.6));
    tower = min(tower,shard(v-vec3(6.55,-.23,-3.25),vec3(.42,2.1,.4),-.92));
    tower = min(tower,shard(v-vec3(5.66,-.23,-1.81),vec3(.31,1.08,.29),-.34));
    if (tower < h.x) h = vec2(tower,4.);

    vec3 belt = q;
    belt.xy = turn(.32)*belt.xy;
    float bound = length(vec2(length(belt.xz)-3.67,belt.y))-.76;
    if(bound>0.18) return bound<h.x ? vec2(bound,5.) : h;
    belt.xz = turn(-.085*time)*belt.xz;
    vec3 cell = belt;
    float sector = floor((atan(cell.z,cell.x)+.1308997)/.2617994);
    float angle = sector*.2617994;
    cell.xz = turn(-angle)*cell.xz;
    cell -= vec3(3.67+.41*cos(angle*5.),.42*sin(3.*angle+.45*time),0.);
    cell.xy = turn(time*.46+angle)*cell.xy;
    float ember = (dot(abs(cell),vec3(.57735))-(.047+.026*cos(angle*7.)+.017*sin(5.*angle)))*.94;
    ember = min(ember,.23);
    if(ember < h.x) h = vec2(ember,5.);
    return h;
}

${marchSource}

float noise(vec2 p) {
    vec2 a = floor(p), f = fract(p);
    f = f*f*(3.-2.*f);
    return mix(mix(hash(a),hash(a+vec2(1.,0.)),f.x),
               mix(hash(a+vec2(0.,1.)),hash(a+1.),f.x),f.y);
}

float clouds(vec2 p) {
    mat2 warp = mat2(1.64,1.21,-1.21,1.64);
    float v = .5 * noise(p);
    p = warp*p + 4.82;
    v += .25*noise(p);
    p = warp*p + 7.3;
    v += .125*noise(p);
    p = warp*p + 5.6;
    v += .0625*noise(p);
    return v + .03125*noise(warp*p);
}

float dust(vec2 v, float scale, float cutoff) {
    vec2 id = floor(v*scale);
    float a = hash(id);
    vec2 q = fract(v*scale)-.2-.6*vec2(hash(id+18.), hash(id+89.));
    float r = length(q);
    float brightness = pow(a,14.);
    float star = exp(-r*r*mix(4300.,255.,brightness));
    if(a>.992) star += .36*exp(-r*11.)+exp(-min(abs(q.x),abs(q.y))*148.-r*11.);
    return step(cutoff,a)*star*(.25+brightness);
}

vec3 cosmos(vec3 d) {
    vec2 uv = vec2(atan(d.x,-d.z),asin(clamp(d.y,-1.,1.)));
    float high = smoothstep(-.055,.26,uv.y);
    vec3 c = mix(vec3(.025,.105,.19),vec3(.003,.009,.036),high);
    vec2 v = uv;
    v.y += .32*v.x-.12+.14*sin(3.5*v.x);
    v.x += time*.0012;
    vec2 shift = vec2(clouds(4.*v+7.),clouds(5.*v-2.));
    float t = clouds(v*vec2(4.,10.)+shift*2.5);
    float density = exp(-6.*abs(v.y+.18*shift.x-.09)) * pow(t,2.);
    float lacing = clouds(uv*47.+shift*3.);
    vec3 gas = mix(vec3(.13,.065,.39),vec3(.019,.32,.61),smoothstep(.28,.68,shift.x));
    c += gas * density * (1.2+2.4*lacing);
    c += vec3(.52,.82,1.) * pow(density*1.6,3.)*lacing;
    c *= .48+.8*smoothstep(.16,.69,t);
    c += vec3(.74,.9,1.) * (.58*dust(uv,157.,.35)+.91*dust(uv,72.,.50)+1.45*dust(uv,29.,.84))
        * smoothstep(-.05,.12,d.y);
    vec3 moonDir = normalize(vec3(-.396,.155,-1.));
    vec3 diff = (d-moonDir)/.055;
    float m = length(diff);
    c += vec3(.09,.29,.53)*exp(-4.*abs(m-1.));
    if(m<1.015) {
        float z = sqrt(max(0.,1.-m*m));
        vec3 n = normalize(diff + z*moonDir);
        float lit = clamp(dot(n,normalize(vec3(.95,-.38,-.13))),0.,1.);
        float surface = clouds(10.*n.xy);
        vec3 planet = vec3(.006,.018,.055)+vec3(.31,.62,.86)*pow(lit,1.2)*(.4+.64*surface);
        planet += vec3(.21,.75,1.)*pow(1.-z,5.)*(.17+lit*1.8);
        c = mix(c,planet,1.-smoothstep(.988,1.012,m));
    }
    return c;
}

float rangeHeight(float x, float k) {
    vec2 q = vec2(x*7.,k*14.5);
    float h = .61*noise(q) + .21*noise(q*3.2) + .12*noise(q*8.5);
    return h + .042*noise(q*22.)+.018*noise(q*72.);
}

vec3 landscape(vec3 d, vec3 c) {
    float az = atan(d.x,-d.z);
    float y = d.y + .071;
    float dawn = exp(-abs(az-.19)*3.);
    vec3 haze = mix(vec3(.035,.16,.32),vec3(1.,.305,.085),dawn);
    c += haze * exp(-8.*max(0.,y))*.97;
    if(y > .22) return c;
    for (int i=0;i<3;i++) {
        float k = float(i);
        float u = az*(1.+k*.32)+k*2.;
        float amplitude = .055+.151*smoothstep(.14,.66,abs(az));
        float h = amplitude*rangeHeight(u,k) - .019*k;
        float edge = rangeHeight(u-.002*sign(az)+.08*(h-y),k);
        float facing = clamp(20.*(edge-(h+.019*k)/amplitude),0.,1.);
        vec3 stone = mix(haze*.64,vec3(.008,.019,.046),k*.47);
        stone += haze*(.11+.21*facing)*smoothstep(0.,.08,y);
        stone += haze*.37*exp(-35.*abs(y));
        c = mix(c,stone,1.-smoothstep(h-.0009,h+.0009,y));
    }
    return mix(c,haze*.54,1.-smoothstep(-.02,.02,y));
}

vec3 plasma(float r, float phase, float side) {
    float spin = phase + surge()*2.1 + time*.43/sqrt(max(.35,r)) + 1.1*r;
    vec2 coord = vec2(cos(spin),sin(spin));
    float turbulent = noise(coord*6.2+r*7.+time*.14);
    float bands = r+.079*turbulent;
    float filaments = .56*noise(vec2(bands*18.,3.*coord.y+2.*coord.x))
                    + .3*noise(vec2(bands*47.,coord.x*8.))
                    + .14*noise(vec2(bands*95.,coord.y*9.));
    float fuel = smoothstep(1.19,1.45,r)*(1.-smoothstep(1.69,4.25,r));
    float heat = clamp((3.4-r)*.45+.2*side+.28*(turbulent-.5),0.,1.);
    vec3 fire = mix(vec3(1.,.095,.018),vec3(1.,.52,.125),heat);
    fire = mix(fire,vec3(1.,.92,.72),pow(heat,4.));
    fire += surge()*vec3(.53,1.1,1.65);
    return fire*fuel*(.46+5.6*pow(filaments,2.5))*(.6+.67*turbulent)*(1.+.29*side);
}

vec3 singularity(vec3 ro, vec3 rd, float depth, bool reflected, vec3 under) {
    vec3 oc = center - ro;
    float distanceAlong = dot(oc,rd);
    vec3 off = rd*distanceAlong-oc;
    float b = length(off);
    vec3 radial = off/max(.0001,b);
    float u = b/radius;
    vec3 axis = normalize(vec3(-.167,1.,.057));
    float tilt = dot(axis,normalize(-oc));
    vec3 dx = normalize(cross(axis,-rd)+vec3(.00001,0.,0.));
    vec3 dy = cross(-rd,dx);
    float x = dot(off,dx);
    float y = dot(off,dy);
    float side = dot(radial,dx);
    float visible = smoothstep(.0,.5,distanceAlong);
    float wave = u-1.-2.7*pulseAge;
    float shell = exp(-abs(wave)*6.)*(1.-smoothstep(.35,1.85,pulseAge));
    float warp = visible*(.36/(u*u+.12)+shell*.094);
    vec3 bend = normalize(rd-radial*warp);
    bool solid = under.r >= 0.;
    vec3 c = solid ? under : reflected ? mix(vec3(.009,.027,.08),vec3(.065,.18,.26),1.-smoothstep(.01,.27,rd.y)) :
                         landscape(rd,cosmos(bend));
    if (distanceAlong<0. || u>6.) return c;
    float a = b<.0001 ? 0. : atan(y,x);
    float delta = abs(u-1.);
    float rim = exp(-delta*19.);
    float outside = smoothstep(.997,1.005,u);
    float transmission = solid ? smoothstep(distanceAlong-1.2,distanceAlong+.2,depth) : 1.;
    if(!solid) c = mix(vec3(.0004,.0006,.001),c,outside);
    vec3 hot = mix(vec3(1.,.24,.035),vec3(1.,.81,.48),.5+.5*side);
    float spread = .115+.36*abs(sin(a))*clamp(1.-abs(tilt),.05,1.);
    float lensed = (u-1.)/spread;
    if(lensed>0. && lensed<1.42 && transmission>0.) {
        float band = 1.23+2.2*lensed;
        float face = smoothstep(-.02,.02,sin(a)*tilt);
        c += plasma(band,a,side)*mix(.18,1.27,face)*(.48+.52*abs(sin(a)))*transmission;
    }
    c += hot*(.58*rim+2.4*exp(-delta*114.))*transmission;
    c += vec3(1.,.92,.77)*2.2*exp(-abs(u-1.021)*270.)*transmission;
    c += amber*.13*exp(-delta*4.6)*transmission;

    float denom = dot(rd,axis);
    float t = abs(denom)<.00001 ? -1. : dot(oc,axis)/denom;
    vec3 disk = rd*t-oc;
    float r = length(disk);
    if (t>0. && t<depth && r<4.26 && (u>1. || t<distanceAlong)) {
        float angle = atan(disk.z,disk.x);
        float front = smoothstep(-.22,.14,distanceAlong-t);
        vec3 gas = plasma(r,angle,side);
        c += gas*(.52+front*.97);
    }
    float streak = exp(-abs(y)*26.-abs(x)*.56);
    float haze = exp(-abs(y)*3.-abs(x)*.55);
    c += vec3(1.,.46,.18)*(.36*streak+.23*haze)*(.08+.92*outside)*transmission;
    c += hot*.31*exp(-delta*3.1)*outside*transmission;
    float core = exp(-abs(y+tilt*1.68)*14.-pow(abs(x)*.34,3.));
    c += vec3(1.,.54,.31)*core*transmission*.67*(1.-smoothstep(.38,.72,abs(tilt)));
    c += vec3(1.,.6,.31)*exp(-abs(y+tilt*1.57)*115.-abs(x)*.51)*transmission*(1.-smoothstep(.29,.65,abs(tilt)));
    c += hot*.34*exp(-length(vec2(abs(x)-radius,y))*2.9)*transmission;
    c += (hot+ice*surge())*exp(-abs(y+.08)*22.-abs(abs(x)-radius)*1.9)*1.24*transmission;
    c += (hot+ice)*surge()*exp(-delta*3.2)*2.1*transmission;
    c += (ice+vec3(.42,.16,.03))*shell*(.24+exp(-abs(wave)*32.))*transmission;
    if(!reflected && u>1.02 && u<4.6 && transmission>.0) {
        vec2 st = vec2(a*12.732395+time*.64, u*27.);
        float seeds = dust(st,1.,.69)+.6*dust(st*1.75+time*.22,1.,.72);
        c += vec3(1.,.53,.2)*seeds*exp(-abs(y+.12)*1.4)*transmission*3.2;
    }
    return c;
}

float waves(vec2 p) {
    p *= vec2(1.7,9.5);
    p.x += time*.41;
    p.y += .8*noise(.5*p)+time*.63;
    return noise(p)+.41*noise(2.3*p+time*.4)+.18*noise(5.4*p-time*.7);
}

vec3 sea(vec3 p, vec3 rd, float t) {
    vec2 q = p.xz;
    float w = waves(q);
    vec2 grad = vec2(waves(q+vec2(.018,0.))-w,waves(q+vec2(0.,.007))-w);
    float wave = length(q)-pulseAge*4.8;
    float amplitude = (1.-smoothstep(1.,3.3,pulseAge))*exp(-abs(wave)*1.07);
    grad += q/max(.01,length(q))*cos(wave*12.)*amplitude*.42;
    vec3 n = normalize(vec3(grad.x*.43,1.,grad.y*.54));
    vec3 refl = reflect(rd,n);
    vec3 c = singularity(p,refl,80.,true,vec3(-1.));
    float travel = .01;
    for (int i=0;i<24;i++) {
        vec3 pos = p+refl*travel;
        vec2 h = field(pos);
        if ((h.y==1. && h.x<.01) || travel>16.) break;
        if (h.x<.009) {
            vec3 norm = normalAt(pos);
            float mag = max(0.,dot(norm,normalize(center-pos)));
            c = mix(vec3(.005,.013,.03)+amber*mag*.14,c,smoothstep(3.,13.,travel));
            break;
        }
        travel += h.x;
    }
    float shore = abs(dot(p.xz,normalize(vec2(eye.z,-eye.x))));
    float trail = exp(-shore*.84);
    c *= vec3(.76,.85,.97)*(.72+.25*w);
    c += mix(vec3(.005,.025,.047),vec3(.13,.052,.018),trail)*(.36+.64*w);
    c += vec3(.88,.41,.1)*pow(max(0.,w-.58),4.)*trail;
    c += vec3(1.,.26,.022)*(.11+.23*w)*trail;
    c += vec3(1.,.49,.14)*smoothstep(.7,1.25,w)*trail;
    c *= 1.-.76*exp(-1.85*length(vec2(abs(p.x)-3.3,p.z-.63)));
    c += (vec3(.22,.67,1.)+.34*amber)*amplitude*(.25+.75*pow(abs(cos(wave*8.+w)),8.));
    float fog = smoothstep(12.,29.,t);
    vec3 mist = mix(vec3(.035,.16,.32),vec3(1.,.305,.085),exp(-abs(atan(rd.x,-rd.z)-.19)*3.));
    return mix(c,mist*.54,fog);
}

vec3 mineral(vec3 p, vec3 n, vec3 rd, int material) {
    vec3 l = normalize(center-p);
    float fresnel = pow(1.-clamp(dot(n,-rd),0.,1.),3.);
    vec3 r = reflect(rd,n);
    float key = max(0.,dot(n,l));
    float back = max(0.,dot(n,normalize(vec3(-.45,.52,-.8))));
    vec3 c = vec3(.005,.012,.028)+vec3(.038,.08,.14)*max(0.,n.y);
    float cut = clouds(p.xy*3.+p.z);
    c += amber*(.23*key*key+.58*pow(max(0.,dot(l,r)),13.))*(.48+cut);
    c += ice*(.22*back+.16*fresnel)*cut;
    if(material==3) {
        c += singularity(p+n*.01,r,50.,true,vec3(-1.))*.61;
        c += vec3(.9,.37,.09)*fresnel;
    } else {
        vec2 uv = vec2(p.x+p.z*.67,p.y-.19*p.z);
        float vein = abs(noise(uv*4.+2.1*cut)-.53);
        float grain = noise(uv*vec2(125.,23.)+5.*cut);
        c *= .61+.5*grain;
        c += vec3(1.,.21,.055)*exp(-vein*115.)*smoothstep(.44,.77,cut)*(2.4+surge()*6.);
        c += amber*pow(key,9.)*.25;
        c *= .47+.87*cut;
    }
    return c;
}

vec3 render(vec2 pixel) {
    vec3 rd = ray(pixel);
    March m = march(eye,rd,${maxSteps});
    if(mode==1) return heat(float(m.count));
    vec3 p = eye+rd*m.travel;
    bool hit = m.status==1;
    vec3 n = !hit || m.material==0 ? vec3(0.,1.,0.) : normalAt(p);
    if(mode==2) return hit ? n*.5+.5 : vec3(.06,.035,.124);
    vec3 surface = vec3(-1.);
    if(hit && m.material==0) surface = sea(p,rd,m.travel);
    if(hit && m.material>1) surface = mineral(p,n,rd,m.material);
    vec3 c = singularity(eye,rd,m.travel,false,surface);
    vec2 uv = pixel/resolution-.5;
    c *= 1.-.8*dot(uv,uv);
    c = 1.-exp(-1.3*c);
    return pow(max(c,0.),vec3(.86));
}
`;

const glowSource = `precision highp float;
uniform sampler2D image;
uniform vec2 resolution;
out vec4 color;

vec3 light(vec2 uv, float mip) {
    vec4 s = textureLod(image, uv, mip);
    return s.rgb*s.a;
}

void main() {
    vec2 uv = gl_FragCoord.xy/resolution;
    vec2 dx = vec2(1./resolution.x,0.);
    vec2 dy = vec2(0.,1./resolution.y);
    vec3 center = textureLod(image,uv,0.).rgb;
    vec3 horizontal = .5*(textureLod(image,uv-dx,0.).rgb+textureLod(image,uv+dx,0.).rgb);
    vec3 vertical = .5*(textureLod(image,uv-dy,0.).rgb+textureLod(image,uv+dy,0.).rgb);
    float edge = smoothstep(.23,.77,length(horizontal-vertical));
    vec3 c = mix(center,.5*(horizontal+vertical),.25*edge);
    vec3 glow = .18*light(uv,2.3)+.35*light(uv,3.8)+.58*light(uv,5.3)+.94*light(uv,6.6);
    vec3 flare = vec3(0.);
    for(int i=1;i<=5;i++) {
        float k = float(i);
        vec2 d = dx*k*k*2.;
        flare += (light(uv+d,2.+k*.3)+light(uv-d,2.+k*.3))*.025;
    }
    c += (glow + flare)*vec3(1.,.79,.57)*(1.-c);
    float grain = fract(52.982*fract(dot(gl_FragCoord.xy, vec2(.06711,.005837))));
    color = vec4(c+(grain-.5)*.017,1.);
}
`;
