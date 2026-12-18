const galaxyHome = [2.6 * Math.cos(.42), 0, 2.6 * Math.sin(.42)];

function placeHomePin({eye, basis}, focal) {
  const relative = galaxyHome.map((v, i) => v - eye[i]);
  const project = k => basis[k] * relative[0] + basis[k+1] * relative[1] + basis[k+2] * relative[2];
  const depth = project(6);
  const scale = focal * innerHeight / depth;
  const x = innerWidth / 2 + project(0) * scale;
  const y = innerHeight / 2 - project(3) * scale;
  const pin = document.getElementById('homePin');
  pin.hidden = depth <= 0 || x < 0 || y < 0 || x > innerWidth || y > innerHeight;
  pin.style.left = x + 'px';
  pin.style.top = y + 'px';
  pin.classList.toggle('below', y < 185);
  pin.style.setProperty('--offset', Math.max(68 - x, Math.min(0, innerWidth - 68 - x)) + 'px');
}

const galaxySource = `${raySource}
${diagnosticSource}
#define SOLAR
float emission=0.;
uniform highp sampler2D turbulence;
const vec3 home=vec3(${galaxyHome});
vec3 radiance=vec3(0.);
float transmission=1.;
vec3 densest=vec3(0.);

float cloud(vec2 q) {
    return textureLod(turbulence,q/256.,0.).r;
}

vec3 gas(vec3 p) {
    float r=length(p.xz);
    vec2 bar=turn(.45)*p.xz;
    float core=exp(-3.3*length(vec3(bar.x*.55,p.y*1.9,bar.y*1.45)));
    float disk=exp(-abs(p.y)*10.)*(1.-smoothstep(3.1,5.2,r));
    float stars=1.9*core+disk*exp(-.78*r);
    if(disk<.002) return vec3(stars,0.,0.);
    float winding=3.9*log((r+.4)/3.);
    vec2 v=turn(winding)*p.xz;
    vec2 q=v*vec2(2.2,4.3)+p.y*vec2(1.,-1.2);
    float n=cloud(q)*.48+cloud(q*2.67)*.28+cloud(q*6.8)*.16+cloud(q*17.4)*.08;
    float phase=atan(v.y,v.x)+1.65*(n-.5);
    float wave=cos(phase*4.+.55);
    float arm=pow(.5+.5*wave,3.)*(.79+.21*sin(phase*2.));
    float offset=v.y-home.z-.41*(v.x-home.x);
    float spur=exp(-offset*offset*14.)*smoothstep(1.45,2.15,v.x)*(1.-smoothstep(2.8,3.4,v.x));
    float lanes=.28+.72*smoothstep(.28,.69,n);
    float blue=disk*(arm+.65*spur+.095)*lanes*smoothstep(.58,1.6,r);
    float dust=disk*exp(-abs(p.y)*24.)*smoothstep(.39,.68,n+.09*sin(phase*4.))*smoothstep(.25,1.2,r);
    return vec3(stars,blue,dust);
}

March march(vec3 ro,vec3 rd,int limit) {
    vec3 inv=vec3(1./5.4,1./1.1,1./5.4);
    vec3 o=ro*inv,d=rd*inv;
    float a=dot(d,d),b=dot(o,d),c=dot(o,o)-1.;
    float disc=b*b-a*c;
    if(disc<=0.) return March(0.,0.,0,1,2);
    float start=max(0.,(-b-sqrt(disc))/a);
    float end=(-b+sqrt(disc))/a;
    if(end<=start) return March(0.,0.,0,1,2);
    float ds=(end-start)/clamp(ceil((end-start)/.083),8.,64.);
    float peak=0.;
    float t=start+.5*ds;
    if(limit==1) return March(0.,t,0,1,0);
    for(int i=2;i<=67;i++) {
        if(t>=end || transmission<.008) return March(t,0.,0,i,1);
        vec3 p=ro+rd*t;
        vec3 g=gas(p);
        float density=g.x+g.y+g.z;
        if(density>peak) { peak=density; densest=p; }
        vec3 old=vec3(1.,.67,.35)*g.x;
        vec3 young=vec3(.22,.51,1.)*g.y;
        radiance+=transmission*(old*4.4+young*6.7)*ds;
        transmission*=exp(-ds*(g.z*16.+.9*density));
        if(i==limit) return March(t,ds,0,i,0);
        t+=ds;
    }
    return March(t,0.,0,67,1);
}

float glints(vec2 uv,float freq,float threshold) {
    vec2 id=floor(uv*freq),f=fract(uv*freq)-.5;
    float h=hash(id);
    if(h<threshold) return 0.;
    f+=.6*(vec2(hash(id+5.),hash(id+23.))-.5);
    float r=length(f);
    return exp(-r*r*265.)+.18*exp(-r*9.)+
           smoothstep(.993,1.,h)*.65*exp(-min(abs(f.x),abs(f.y))*115.-r*9.);
}

float densityAt(vec3 p) { return dot(gas(p),vec3(1.)); }

vec3 render(vec2 pixel) {
    vec3 rd=ray(pixel);
    March m=march(eye,rd,${maxSteps});
    if(mode==1) return heat(float(m.count));
    if(mode==2) {
        if(m.status!=1) return vec3(.045,.022,.095);
        vec2 e=vec2(.025,0.);
        vec3 grad=vec3(densityAt(densest-e.xyy)-densityAt(densest+e.xyy),
                       densityAt(densest-e.yxy)-densityAt(densest+e.yxy),
                       densityAt(densest-e.yyx)-densityAt(densest+e.yyx));
        return .5+.5*grad/max(.00001,length(grad));
    }
    vec2 sky=vec2(atan(rd.z,rd.x),asin(rd.y));
    float dots=glints(sky,42.,.89)+.71*glints(sky,105.,.93)+.42*glints(sky,190.,.88);
    vec3 color=vec3(.003,.006,.021)+dots*vec3(.83,.91,1.)*transmission;
    if(m.status==1) {
        vec2 pos=(eye+rd*(eye.y/max(.001,-rd.y))).xz;
        float r=length(pos);
        float center=exp(-r*2.6);
        float d=length(pos-home.xz);
        float fine=cloud(pos*144.)+.47*cloud(pos*291.);
        float sparks=glints(pos,14.,.34)+glints(pos,40.,.45)+glints(pos,73.,.32);
        vec3 dustPink=vec3(1.,.15,.42)*smoothstep(.72,.96,cloud(pos*8.))*radiance.b;
        vec3 light=(radiance+dustPink)*(.56+.64*fine+2.75*sparks);
        light+=vec3(1.,.68,.35)*(center*.9+.25*exp(-r*.65));
        light+=vec3(1.,.85,.52)*(.55*exp(-d*33.)+2.*exp(-d*260.));
        color+=1.-exp(-light);
    }
    emission=smoothstep(.34,1.,max(color.r,color.b))*.63;
    return color;
}
`;
