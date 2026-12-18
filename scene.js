const sceneSource = `${raySource}
vec3 boxPosition() {
    return vec3(-3.07, 1.27 + 0.09*sin(time*0.88), 0.05);
}

vec3 ringPosition() {
    return vec3(-0.12, 1.65 + 0.065*sin(time*0.93 + 0.3), 0.1);
}

vec3 ballPosition() {
    return vec3(2.72, 1.29 + 0.11*cos(time*0.82), 0.32);
}

vec2 field(vec3 p) {
    vec3 q = p - ringPosition();
    q.xy = turn(-0.62) * q.xy;
    q.xz = turn(0.74 + 0.18*sin(time*0.47)) * q.xz;
    float ring = length(vec2(length(q.xy) - 1.25, q.z)) - 0.42;
    vec2 hit = vec2(ring, 1.0);

    q = p - boxPosition();
    q.xy = turn(-0.23 - 0.09*sin(time*0.56)) * q.xy;
    q.yz = turn(-0.39) * q.yz;
    q.xz = turn(time*0.24 + 0.57) * q.xz;
    vec3 b = abs(q) - 0.65;
    float box = length(max(b,0.0)) + min(0.,max(b.x,max(b.y,b.z))) - 0.165;
    if (box < hit.x) hit = vec2(box, 2.);

    float sphere = length(p - ballPosition()) - 1.1;
    if (sphere < hit.x) hit = vec2(sphere, 3.);

    q = p - vec3(1.75, 3.26 + 0.13*sin(time), -1.75);
    q.xy = turn(0.18) * q.xy;
    q.xz = turn(time*0.52) * q.xz;
    float crystal = dot(abs(q),vec3(0.57735027)) - 0.372;
    if (crystal < hit.x) hit = vec2(crystal,4.);

    float pearl = length(p - vec3(-2.89,3.39 + 0.15*cos(time),-2.1)) - 0.37;
    if (pearl < hit.x) hit = vec2(pearl,5.);
    return hit;
}

${marchSource}
float ridge(float x) {
    float i = floor(x);
    return mix(hash(vec2(i,17)), hash(vec2(i+1.,17)), fract(x));
}

float peaks(float x) {
    return .58*ridge(x)+.24*ridge(2.81*x)+.12*ridge(6.51*x)+.06*ridge(17.1*x);
}

vec3 sunDir() {
    return normalize(vec3(0.346,0.124,-1.));
}

float stars(vec2 p, float scale) {
    vec2 tile = floor(p*scale);
    float h = hash(tile);
    vec2 q = fract(p*scale)-0.15-0.7*vec2(hash(tile+27.),hash(tile+13.));
    float d = length(q);
    float light = 1.-smoothstep(0.,.024+.047*pow(h,9.),d);
    if(h>.98) light += 0.46*exp(-18.*d) + 0.4*exp(-min(abs(q.x),abs(q.y))*130. - 10.*d);
    return light * step(.64,h)*h;
}

vec3 sky(vec3 d) {
    float y = max(-.15,d.y);
    float x = atan(d.x,-d.z);
    float r = length(d-sunDir());
    float glow = exp(-5.3*r);
    vec3 col = mix(vec3(1.,.41,.48),vec3(.55,.17,.61),smoothstep(-.012,.135,y));
    col = mix(col,vec3(.18,.073,.37),smoothstep(.07,.275,y));
    col = mix(col,vec3(.036,.02,.115),smoothstep(.19,.405,y));
    col += glow*vec3(1.,.39,.09) + exp(-10.*abs(r-.106))*vec3(.23,.06,.0);
    col += (stars(vec2(x,y),24.) + .51*stars(vec2(x,y),55.))*smoothstep(.08,.29,y)*.93;
    float band = (y+.004)*73.;
    float gap = clamp(.46-2.75*y,0.,.5);
    float stripe = gap < .005 ? 1. : smoothstep(gap-.035,gap+.035,fract(band));
    vec3 sun = mix(vec3(1.,.26,.32),vec3(1.,.96,.66),smoothstep(.01,.202,y));
    col = mix(col,sun,(1.-smoothstep(.104,.1055,r))*stripe);

    float valley = smoothstep(0.,.34,abs(x-.28));
    for(int i=0;i<3;i++) {
        float layer = float(i);
        float u = x*(9.+layer*2.) + 28.4*layer;
        float h = (.034+.101*valley)*peaks(u) - layer*.015;
        float side = clamp(.5 + 20.*(peaks(u+.018)-peaks(u))*sign(.3-x),0.,1.);
        vec3 rock = mix(vec3(.44,.13,.48),vec3(.084,.045,.20),layer*.5);
        rock += vec3(.26,.064,.11)*(side*.24+glow);
        rock += vec3(.17,.04,.1)*exp(-60.*abs(y));
        col = mix(col,rock,1.-smoothstep(h-.0006,h+.0006,y));
    }
    vec3 mist = vec3(.49,.115,.405)+vec3(.42,.12,.04)*exp(-7.*abs(x-.3));
    return mix(col,mist,1.-smoothstep(-.065,.006,y));
}

float gridLine(vec2 p,float width) {
    vec2 f = abs(fract(p-.5)-.5);
    vec2 aa = vec2(width,width*(1.+length(p)*.27));
    vec2 line = 1.-smoothstep(max(vec2(0.),.009-aa),.009+aa,f);
    return max(line.x,line.y) * min(1.,.014/width);
}

vec3 floorColor(vec3 p) {
    float d = length(p.xz-eye.xz);
    vec2 g = p.xz/1.35;
    float line = gridLine(g,.0008*d);
    vec3 c = mix(vec3(.044,.026,.112),vec3(.24,.058,.265),exp(-.115*d));
    float light = exp(-.23*abs(p.x-.31*d));
    c += vec3(.28,.038,.118)*light*smoothstep(4.,18.,d);
    c += (vec3(.45,.094,.47)+vec3(.18,.04,.06)*light)*line;
    vec2 a = p.xz-boxPosition().xz;
    vec2 b = p.xz-ballPosition().xz;
    vec2 k = p.xz-ringPosition().xz;
    c += .22*vec3(.03,.7,1.)*exp(-.55*dot(a,a)) + .24*vec3(1.,.015,.38)*exp(-.4*dot(k,k));
    float shadow = max(exp(-1.2*dot(a,a)),max(exp(-1.2*dot(b,b)),exp(-.98*dot(k,k))));
    c *= 1. - .86*shadow;
    return mix(c,vec3(.49,.115,.405)+vec3(.42,.12,.04)*light,smoothstep(11.,32.,d));
}

vec3 studio(vec3 r) {
    float h = r.y;
    float s = length(r-sunDir());
    vec3 c = mix(vec3(1.,.53,.57),vec3(.40,.155,.68),smoothstep(.0,.24,h));
    c = mix(c,vec3(.098,.045,.25),smoothstep(.22,.6,h));
    c += vec3(.36,.28,.54)*smoothstep(.55,1.,h);
    c += vec3(1.,.62,.22)*exp(-s*4.) + 2.*(1.-smoothstep(.09,.11,s));
    float strip = smoothstep(.43,.47,h)*(1.-smoothstep(.54,.60,h));
    c += vec3(.64,.62,.92)*strip*smoothstep(.26,.66,-r.x);
    c += vec3(.92,.6,.6)*smoothstep(.92,.99,dot(r,normalize(vec3(.82,.48,.25))));
    return c;
}

vec3 paint(vec3 p, vec3 rd, vec3 n, int id, bool secondary) {
    vec3 r = reflect(rd,n);
    vec3 env = studio(r);
    if (r.y < 0.) {
        vec3 g = p - r*(p.y/r.y);
        env = mix(floorColor(g),vec3(.055,.019,.115),smoothstep(-.17,-.014,r.y));
        env += vec3(.41,.072,.35)*exp(-18.*abs(r.y+.16));
    }
    float f = pow(1.-clamp(dot(-rd,n),0.,1.),3.);
    float light = clamp(.45+.45*n.y-.26*n.x+.12*n.z,0.,1.);
    float rim = pow(max(0.,dot(n,normalize(vec3(.85,.3,-.53)))),2.);
    float edge = pow(max(0.,dot(n,normalize(vec3(-.78,.13,-.56)))),2.);
    float spec = pow(max(0.,dot(r,normalize(vec3(-.56,.78,.3)))),36.);
    vec3 color;
    if(id == 3) {
        color = env;
        if (!secondary) {
            float t=.015;
            for(int i=0;i<32;i++) {
                vec3 pos = p+r*t;
                vec2 hit = field(pos);
                if (pos.y<0. || t>10.) break;
                if (hit.x<.003) {
                    vec3 dye = hit.y==1. ? vec3(.96,.05,.46) : hit.y==2. ? vec3(.05,.74,.92) : vec3(1.,.61,.23);
                    color = dye*(.48+.45*normalAt(pos).y);
                    break;
                }
                t+=hit.x;
            }
        }
    } else {
        vec3 base = id==1 ? vec3(.96,.032,.395) : id==2 ? vec3(.01,.73,.89) :
                    id==4 ? vec3(1.,.35,.055) : vec3(1.,.55,.085);
        vec3 shadow = id==2 ? vec3(.018,.04,.255) : vec3(.245,.004,.16);
        color = mix(shadow,base,light);
        color += env*(.19+.3*f) * (.47+base*.66);
        color += base*pow(light,4.)*.28;
        color += spec*vec3(1.,.91,.87)*.86;
        color += vec3(.92,.26,.11)*rim + vec3(.01,.37,.77)*edge;
        color += vec3(.65,.53,.75)*max(vec3(0.),env-.87);
    }
    return mix(color,vec3(1.,.68,.83),.41*f);
}

vec3 reflection(vec3 p, vec3 rd) {
    vec3 r = vec3(rd.x,-rd.y,rd.z);
    float t = .005;
    for(int i=0;i<48;i++) {
        vec3 pos = p+r*t;
        vec2 hit = field(pos);
        if (t>12.) break;
        if(hit.x<.004) {
            return paint(pos,r,normalAt(pos),int(hit.y),true)*exp(-.31*t);
        }
        t += hit.x;
    }
    return studio(r)*.125;
}

vec3 render(vec2 pixel) {
    vec3 rd = ray(pixel);
    March m = march(eye,rd,${maxSteps});
    if(mode == 1) return heat(float(m.count));
    vec3 p = eye + rd*m.travel;
    bool ground = m.material == 0;
    vec3 n = (ground || m.status != 1) ? vec3(0.,1.,0.) : normalAt(p);
    if(mode == 2) return m.status==1 ? n*.5+.5 : vec3(.06,.035,.124);
    vec3 c;
    if (m.status != 1) {
        c = sky(rd);
    } else if (ground) {
        c = floorColor(p);
        if (m.travel < 18.) c += .62*reflection(p,rd)*(1.-smoothstep(10.,18.,m.travel));
    } else {
        c = paint(p,rd,n,m.material,false);
    }
    vec2 uv = pixel/resolution - .5;
    c *= 1. - .56*dot(uv,uv);
    return c + (hash(pixel)-.5)*.016;
}
`;
