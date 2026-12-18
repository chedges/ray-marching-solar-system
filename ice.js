function icePath(isRings, travel) {
  if (isRings) {
    const phase = travel * .145;
    const z = -13 - 46 * Math.sin(travel * .047 - .45);
    return {
      eye: [.17 * Math.sin(travel * .09), 4.45 * Math.cos(phase), z],
      yaw: Math.atan2(75,145+z) - .31 + .06 * Math.sin(travel * .07),
      pitch: .105 * Math.cos(phase) + .034 * Math.sin(phase),
    };
  }
  return {
    eye: [.5 * Math.sin(travel * .045), .6 + 1.25 * Math.sin(travel * .055), 5 - 57 * Math.sin(travel * .047)],
    yaw: .045 * Math.sin(travel * .025),
    pitch: .012 * Math.cos(travel * .05),
  };
}

function iceSource(isRings) {
  return `${raySource}
${diagnosticSource}
#define SOLAR
#define RINGS ${isRings ? 1 : 0}
uniform highp sampler2DArray maps;
float emission=0.;
const float pi=3.14159265;
#if RINGS
const float cellSize=4.;
const float slab=1.7;
const vec3 planet=vec3(-75.,0.,-145.);
const float planetRadius=58.;
const vec3 sun=vec3(-.47,.62,.63);
#else
const float cellSize=10.;
const float slab=12.3;
const vec3 planet=vec3(32.,15.,-118.);
const float planetRadius=18.;
const vec3 sun=normalize(vec3(-.54,.32,-1.));
#endif

float iceNoise(vec3 p) {
    vec3 i=floor(p),f=fract(p);
    f=f*f*(3.-2.*f);
    float a=hash(i.xy+i.z*vec2(17.7,43.1));
    float b=hash(i.xy+vec2(1.,0.)+i.z*vec2(17.7,43.1));
    float c=hash(i.xy+vec2(0.,1.)+i.z*vec2(17.7,43.1));
    float d=hash(i.xy+1.+i.z*vec2(17.7,43.1));
    float e=hash(i.xy+(i.z+1.)*vec2(17.7,43.1));
    float g=hash(i.xy+vec2(1.,0.)+(i.z+1.)*vec2(17.7,43.1));
    float h=hash(i.xy+vec2(0.,1.)+(i.z+1.)*vec2(17.7,43.1));
    float j=hash(i.xy+1.+(i.z+1.)*vec2(17.7,43.1));
    return mix(mix(mix(a,b,f.x),mix(c,d,f.x),f.y),mix(mix(e,g,f.x),mix(h,j,f.x),f.y),f.z);
}

vec2 iceUV(vec3 n) {
    return vec2(.5+atan(n.x,n.z)/(2.*pi),.5-asin(clamp(n.y,-1.,1.))/pi);
}

vec4 chunk(vec2 id) {
    vec3 rnd=vec3(hash(id+9.3),hash(id+47.8),hash(id+96.4));
#if RINGS
    vec3 center=vec3((id.x+rnd.x)*cellSize,(rnd.y-.5)*1.3,(id.y+rnd.z)*cellSize);
    float size=.09+.93*pow(hash(id+53.5),2.1);
#else
    vec3 center=vec3((id.x+rnd.x)*cellSize,(rnd.y-.5)*19.,(id.y+rnd.z)*cellSize);
    float size=.45+2.3*pow(hash(id+53.5),1.9);
#endif
    center.x=sign(id.x+.5)*max(abs(center.x),size+cellSize*.094);
    return vec4(center,size);
}

vec3 rockLocal(vec3 p,vec2 id,vec4 rock) {
    vec3 q=(p-rock.xyz)/rock.w;
    float seed=hash(id+21.6);
    q.xz=turn(seed*6.28+time*(seed-.5)*.032)*q.xz;
    q.xy=turn(seed*11.2)*q.xy;
    return q;
}
float chunkDistance(vec3 p,vec2 id,vec4 rock) {
    vec3 q=rockLocal(p,id,rock);
    float seed=hash(id+11.8);
    float shape=length(q)-1.;
    shape=max(shape,abs(dot(q,normalize(vec3(1.,.75,.3))))-.38-.28*seed);
    shape=max(shape,abs(dot(q,normalize(vec3(-.63,.4,-1.))))-.76+.22*seed);
    shape=max(shape,abs(dot(q,normalize(vec3(.2,-1.,.5))))-.72);
    shape=max(shape,dot(q,normalize(vec3(-.87,.55,.46)))-.61);
    shape=max(shape,dot(q,normalize(vec3(.7,.18,-.65)))-.65);
    if(shape<.24) {
        float uneven=dot(sin(q*7.+seed*8.),cos(q.zxy*5.));
        shape+=.035*max(0.,uneven+2.5)*(1.-smoothstep(.06,.24,shape));
    }
    return shape*rock.w;
}

vec2 field(vec3 p) {
    vec2 best=vec2(length(p-planet)-planetRadius,1.);
#if RINGS
    float r=length(p.xz-planet.xz);
    float empty=max(1.24*planetRadius-r,r-3.35*planetRadius)-1.03;
    if(empty>.3) return vec2(min(empty,best.x),1.);
#endif
    vec2 cell=floor(p.xz/cellSize);
    for(int x=-1;x<=1;x++) for(int z=-1;z<=1;z++) {
        vec2 id=cell+vec2(float(x),float(z));
        vec4 rock=chunk(id);
        float bound=length(p-rock.xyz)-rock.w;
        if(bound>best.x) continue;
#if RINGS
        float ringRadius=length(rock.xz-planet.xz)/planetRadius;
        if(ringRadius<1.24 || ringRadius>3.35) continue;
#endif
        float d=bound>.25*rock.w ? bound : chunkDistance(p,id,rock);
        if(d<best.x) best=vec2(d,0.);
    }
    vec2 lower=p.xz-(cell-1.)*cellSize;
    vec2 upper=(cell+2.)*cellSize-p.xz;
    float outside=min(min(lower.x,lower.y),min(upper.x,upper.y))-cellSize*.29;
    best.x=min(best.x,outside);
    return best;
}

March march(vec3 ro,vec3 rd,int limit) {
    float t=0.;
    March m=March(0.,0.,0,0,0);
    for(int i=0;i<${maxSteps};i++) {
        vec3 p=ro+rd*t;
        float height=abs(p.y)-slab;
        vec2 h;
        if(height>.08) {
            float entry=p.y*rd.y<0. ? height/abs(rd.y) : 341.;
            h=vec2(min(entry,length(p-planet)-planetRadius),1.);
        } else h=field(p);
        int state=h.x<max(.001,t*.00013) ? 1 : t>340. ? 2 : 0;
        m=March(t,h.x,int(h.y),i+1,state);
        if(state!=0 || i+1==limit) break;
        t+=h.x;
    }
    return m;
}

vec3 iceNormal(vec3 p) {
    vec2 e=vec2(.0015,0.);
    return normalize(vec3(field(p+e.xyy).x-field(p-e.xyy).x,field(p+e.yxy).x-field(p-e.yxy).x,field(p+e.yyx).x-field(p-e.yyx).x));
}

vec3 iceSky(vec3 rd) {
    vec2 uv=iceUV(rd);
    vec3 milky=textureLod(maps,vec3(fract(uv.x+.15),uv.y,12.),.0).rgb;
    vec3 p=rd*4.;
    float fog=iceNoise(p+2.6)*iceNoise(p*2.4-3.7);
    float band=exp(-pow(abs(dot(rd,normalize(vec3(.29,.89,.14)))+.12*(fog-.3))*4.,2.));
    vec3 sky=vec3(.0015,.003,.012)+milky*vec3(.4,.49,.68);
#if RINGS
    sky+=vec3(.06,.12,.23)*pow(fog,2.)*band;
    vec3 light=vec3(1.,.83,.58);
#else
    float mist=iceNoise(p*8.+fog*6.);
    sky+=mix(vec3(.34,.12,.55),vec3(.025,.58,.85),smoothstep(.16,.57,fog))*fog*band*(.55+.72*mist);
    sky+=vec3(.04,.12,.25)*exp(-3.*length(rd-sun));
    vec3 light=vec3(.6,.8,1.);
#endif
    for(int i=0;i<2;i++) {
        float count=i==0 ? 154. : 321.;
        vec2 grid=vec2(uv.x*2.,uv.y)*count;
        vec2 id=floor(grid),q=fract(grid)-.5;
        float seed=hash(id);
        float r=length(q);
        sky+=light*exp(-r*r*(i==0?230.:550.))*pow(seed,27.)*(i==0?1.9:1.1);
    }
    float glare=clamp(dot(rd,normalize(sun)),0.,1.);
    sky+=light*pow(glare,260.)*.6+light*pow(glare,22000.)*5.;
    return sky;
}

vec3 icePlanet(vec3 p,vec3 n,vec3 rd) {
    vec3 local=n;
    local.xz=turn(time*.007+.36)*local.xz;
    vec2 uv=iceUV(local);
#if RINGS
    vec3 albedo=textureLod(maps,vec3(uv,6.),.5).rgb;
    float ringShadow=smoothstep(.0,.08,abs(n.y));
    albedo*=.54+.46*ringShadow;
    vec3 air=vec3(1.,.58,.23);
#else
    float terrain=iceNoise(local*5.+3.7);
    float fine=iceNoise(local*23.+terrain*3.);
    vec3 albedo=mix(vec3(.22,.13,.12),vec3(.74,.79,.81),smoothstep(.3,.6,terrain));
    albedo=mix(albedo,vec3(.83,.71,.59),smoothstep(.67,.82,fine));
    float heart=length((local.xy-vec2(-.1,-.15))*vec2(1.,1.15));
    albedo=mix(albedo,vec3(.91,.83,.74),.7*(1.-smoothstep(.3,.45,heart+.15*terrain))*smoothstep(.45,.7,local.z));
    vec3 air=vec3(.06,.35,.66);
#endif
    float light=max(0.,dot(n,sun));
    float rim=pow(1.-max(0.,dot(n,-rd)),4.);
    vec3 ambient=RINGS==1 ? vec3(.095) : vec3(.12,.21,.32)*(.7+.45*n.y);
    return albedo*(ambient+1.12*pow(light,.7))+air*rim*(.32+.76*light);
}

vec3 rockSurface(vec3 p,vec3 n,vec3 rd) {
    vec2 cell=floor(p.xz/cellSize),which=cell;
    float nearest=1e6;
    for(int x=-1;x<=1;x++) for(int z=-1;z<=1;z++) {
        vec2 id=cell+vec2(float(x),float(z));
        float d=chunkDistance(p,id,chunk(id));
        if(d<nearest){nearest=d;which=id;}
    }
    vec4 rock=chunk(which);
    vec3 q=rockLocal(p,which,rock);
    float seed=hash(which+73.);
    float grain=iceNoise(q*16.+seed*30.);
    float strata=iceNoise(q*4.5+seed*27.);
    float scars=abs(sin(dot(q,vec3(1.4,.7,.3))*28.+strata*6.));
#if RINGS
    vec3 base=mix(vec3(.17,.23,.28),vec3(.8,.91,1.),seed*.73+.24);
    base*=.72+.35*strata+.21*grain;
    base=mix(base,vec3(.27,.2,.13),.16*(1.-smoothstep(.03,.15,scars)));
    vec3 fill=vec3(.17,.105,.049);
#else
    vec3 base=mix(vec3(.16,.12,.12),vec3(.63,.77,.81),smoothstep(.15,.8,seed));
    base*=.51+.49*strata+.3*grain;
    base=mix(base,vec3(.1,.24,.32),.32*(1.-smoothstep(.01,.11,scars)));
    vec3 fill=vec3(.082,.17,.26);
#endif
    vec2 uv=iceUV(normalize(q));
    float crater=textureLod(maps,vec3(uv,9.),1.5).r;
    base*=.50+.88*crater+.24*grain;
    float light=max(0.,dot(n,sun)+.32*(grain-.5));
    float fresnel=pow(1.-max(0.,dot(n,-rd)),4.);
    vec3 toPlanet=planet-p;
    if(dot(toPlanet,sun)>0. && length(cross(toPlanet,sun))<planetRadius) light*=.025;
    float sparkle=pow(max(0.,dot(reflect(rd,n),sun)),48.)*(.18+.8*grain);
    vec3 c=base*(fill+.97*pow(light,.74));
    c+=vec3(.65,.84,1.)*fresnel*(.22+.47*light)+vec3(1.,.86,.61)*sparkle*.5;
    return c;
}

vec3 ringHaze(vec3 ro,vec3 rd,float depth) {
#if RINGS
    if(abs(rd.y)<.0001) return vec3(0.);
    float t=-ro.y/rd.y;
    if(t<0. || t>depth) return vec3(0.);
    vec3 p=ro+rd*t;
    float r=length(p.xz-planet.xz)/planetRadius;
    if(r<1.24 || r>3.35) return vec3(0.);
    float bands=.46+.22*sin(r*109.)+.18*sin(r*293.)+.12*sin(r*871.);
    float gap=smoothstep(.01,.028,abs(r-1.985));
    float density=.42*bands*gap*min(3.,.32/max(.04,abs(rd.y)));
    float fade=1.-exp(-t*.033);
    return vec3(.74,.56,.35)*density*fade;
#else
    return vec3(0.);
#endif
}

vec3 render(vec2 pixel) {
    vec3 rd=ray(pixel);
    March m=march(eye,rd,${maxSteps});
    if(mode==1) return heat(float(m.count));
    vec3 p=eye+rd*m.travel;
    vec3 n=m.status==1?iceNormal(p):vec3(0.);
    if(mode==2) return m.status==1?.5+.5*n:vec3(.02,.035,.075);
    vec3 c=iceSky(rd);
    if(m.status==1) {
        c=m.material==1?icePlanet(p,n,rd):rockSurface(p,n,rd);
        float haze=1.-exp(-m.travel*.0016);
        c=mix(c,iceSky(rd),haze*.35);
    }
    c+=ringHaze(eye,rd,m.travel);
    vec2 uv=pixel/resolution-.5;
    c*=1.-.38*dot(uv,uv);
    emission=.4*smoothstep(.7,1.3,max(c.r,max(c.g,c.b)));
    return c;
}
`;
}

const ringsSource = iceSource(true);
const kuiperSource = iceSource(false);
