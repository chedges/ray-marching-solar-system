const moonGroups = Object.keys(giantPoles).map(Number).map(parent => {
  const indices = solarMoons.flatMap((m, i) => m.parent === parent ? [i] : []);
  const extent = Math.max(...indices.map(i => solarMoons[i].orbit + solarMoons[i].radius));
  return { parent, indices, extent };
});
const solarSource = `${raySource}
${diagnosticSource}

uniform highp sampler2DArray maps;
uniform sampler2D rings;
const int moonCount = ${solarMoons.length};
const int firstMoon = 12;
uniform vec4 moonSpheres[moonCount];
uniform vec4 moonPreview;
const int earthMoon = ${solarMoons.findIndex(m => m.parent === 3)};
const vec3 moonTint[moonCount] = vec3[moonCount](${solarMoons.map(m => 'vec3(' + m.tint.join(',') + ')').join(',')});
const int hosts[moonCount] = int[moonCount](${solarMoons.map(m => m.parent).join(',')});
#define SOLAR
float emission = 0.;
const float pi = 3.14159265;
const vec2 worlds[9] = vec2[9](${solarStops.map(s=>'vec2('+s.x.toFixed(3)+','+s.radius.toFixed(3)+')').join(',')});
const vec3 key = vec3(-.734,.362,.574);

vec3 axis(int i) {
    ${moonGroups.map(({parent}) => `if (i==${parent}) return normalize(vec3(${giantPoles[parent].join(',')}));`).join('\n    ')}
    if (i==3) return normalize(vec3(.39,1.,-.12));
    if (i==4) return normalize(vec3(-.32,1.,.2));
    return normalize(vec3(-.05,1.,.07));
}

vec2 ringDistance(vec3 pos,int i) {
    float y = dot(pos,axis(i));
    float r = length(pos-axis(i)*y)/worlds[i].y;
    float edge = i==6 ? max(max(1.19-r,r-2.29),.032-abs(r-1.985)) :
                        min(abs(r-1.63)-.018,abs(r-1.79)-.011);
    return vec2(max(abs(y)-.008,edge*worlds[i].y),float(i+4));
}

vec2 field(vec3 p) {
    vec4 moon = moonSpheres[earthMoon];
    vec2 best = vec2(length(p-moon.xyz)-moon.w,9.);
    for(int i=0;i<9;i++) {
        vec3 pos = p-vec3(worlds[i].x,0.,0.);
        float d = length(pos)-worlds[i].y;
        if(d<best.x) best=vec2(d,float(i));
        if(i==6 || i==7) {
            vec2 ring = ringDistance(pos,i);
            if(ring.x<best.x) best=ring;
        }
    }
    ${moonGroups.map(({parent, indices, extent}) => `
    if(abs(p.x-worlds[${parent}].x) - ${(extent + .001).toFixed(4)} < best.x) {
        ${indices.map(i=>`{
            vec4 moon = moonSpheres[${i}];
            float d = length(p-moon.xyz)-moon.w;
            if(d<best.x) best=vec2(d,float(firstMoon+${i}));
        }`).join('\n        ')}
    }`).join('\n')}
    return best;
}

March march(vec3 ro,vec3 rd,int limit) {
    float t=0.;
    March m;
    for(int i=0;i<${maxSteps};i++) {
        vec2 h=field(ro+rd*t);
        int state=h.x<max(.00016,t*.000053) ? 1 : t>210. ? 2 : 0;
        m=March(t,h.x,int(h.y),i+1,state);
        if(state!=0 || i+1==limit) break;
        t+=h.x;
    }
    return m;
}

float noise2(vec2 p) {
    vec2 i=floor(p), f=fract(p);
    f=f*f*(3.-2.*f);
    return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),
        mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);
}

float fbm(vec2 p) {
    float n=0., a=.5;
    for(int i=0;i<6;i++) {
        n+=noise2(p)*a;
        a*=.51;
        p=mat2(1.63,-1.29,1.29,1.63)*p+7.42;
    }
    return n;
}

vec2 sphereUV(vec3 n) {
    return vec2(.5+atan(n.x,n.z)/(2.*pi),.5-asin(clamp(n.y,-1.,1.))/pi);
}

float stars(vec2 uv,float count) {
    vec2 cell=floor(uv*count);
    float s=hash(cell);
    vec2 q=fract(uv*count)-.16-.68*vec2(hash(cell+17.),hash(cell+43.));
    float r=length(q);
    float spark=exp(-r*r*mix(1600.,220.,pow(s,16.)));
    if(s>.988) spark+=exp(-r*13.)*.4+exp(-min(abs(q.x),abs(q.y))*152.-12.*r);
    return step(.62,s)*spark*pow(s,3.);
}

vec3 space(vec3 rd) {
    vec2 uv=sphereUV(rd);
    vec2 v=vec2(uv.x*2.,uv.y)*pi;
    vec2 p = v-vec2(pi,pi*.5);
    vec2 q = turn(.51)*p;
    q.y+=.12;
    float shift=fbm(q*3.+vec2(2.,time*.002));
    float f=fbm(q*vec2(5.,9.)+vec2(2.*shift,shift));
    float gas=exp(-5.4*abs(q.y+.28*shift-.16)) * pow(f,2.85);
    vec3 haze=mix(vec3(.42,.112,.48),vec3(.072,.35,.78),smoothstep(.28,.78,shift));
    vec3 sky=vec3(.003,.006,.018)+haze*gas*1.34;
    vec3 milky=textureLod(maps,vec3(fract(uv.x+.18),uv.y,12.),.0).rgb;
    sky+=milky*vec3(.28,.39,.56);
    float points=.73*stars(v,38.)+.53*stars(v,91.)+.42*stars(v,162.);
    sky+=points*mix(vec3(1.,.74,.5),vec3(.59,.8,1.),shift)*1.25;
    return sky;
}

vec3 burning(vec3 n, vec3 rd) {
    float facing=max(0.,dot(n,-rd));
    n.xz=turn(time*.021)*n.xz;
    vec2 uv=sphereUV(n);
    float map=textureLod(maps,vec3(uv,0.),.2).g;
    vec2 q=vec2(n.x+n.z*.37,n.y-n.z*.51)*5.;
    vec2 flow=vec2(fbm(q+.14*time),fbm(q+2.8-.13*time));
    float f=fbm(2.9*q+4.6*flow);
    float crust=fbm(q*13.+flow*12.+.08*time);
    float filament=pow(1.-abs(f-.52),14.);
    float intensity=clamp(.41+.78*(map-.5)+.7*(f-.5)+.99*(crust-.5)+.19*filament,0.,1.);
    vec3 fire=mix(vec3(.36,.012,.001),vec3(1.,.235,.014),smoothstep(.04,.54,intensity));
    fire=mix(fire,vec3(1.,.87,.42),smoothstep(.39,.92,intensity));
    fire*=.81+.21*facing;
    fire+=vec3(1.,.55,.13)*pow(1.-facing,3.7)*(.57+f);
    return fire;
}

vec3 corona(vec3 rd,float depth) {
    float t=dot(-eye,rd);
    if(t<0.) return vec3(0.);
    vec3 edge=eye+rd*t;
    float dist=length(edge)/worlds[0].y-1.;
    if(dist>2.6) return vec3(0.);
    vec3 c=vec3(0.);
    if(dist>-.012 && t<=depth+worlds[0].y) {
        float d=max(dist,0.);
        float a=atan(dot(edge,basis[1]),dot(edge,basis[0]));
        vec2 dir=vec2(cos(a),sin(a));
        float f=fbm(6.*dir+time*.05);
        float flicker=fbm(32.*dir+2.1*f-time*.19);
        float tongues=fbm(18.*dir+vec2(d*11.-time*.36,f*9.));
        float rays=pow(noise2(dir*181.+f),3.)*.32+flicker;
        c = vec3(1.,.235,.036)*exp(-d*4.)*(.38+.38*rays);
        c+= vec3(1.,.42,.08)*exp(-d*17.)*(.28+1.19*rays);
        float flame=smoothstep(.22,.74,tongues)*smoothstep(.2,.69,flicker);
        c+=vec3(1.,.35,.027)*flame*exp(-d*(4.+20.*(1.-f)))*2.36;
        c+=vec3(.92,.07,.006)*exp(-d*1.85)*.21;
        c+=vec3(1.,.83,.42)*exp(-d*103.)*.72;
        for(int j=0;j<5;j++) {
            float phase=float(j)*2.39996+.52;
            float angle=sin(a-phase);
            float radius=.074+.044*sin(phase+time*.17);
            float band=abs(length(vec2(angle,d+.027)) - radius*(1.+.27*flicker));
            c+=vec3(1.,.36,.071)*exp(-band*163.)*smoothstep(.22,.74,tongues)*step(0.,cos(a-phase));
        }
        c*=smoothstep(-.012,0.,dist);
    }
    const float interval=8.5;
    float slot=floor(time/interval);
    float seed=hash(vec2(slot,51.7));
    float delay=slot==0. ? 0. : 1.5*hash(vec2(slot,9.));
    float age=mod(time,interval)-1.15-delay;
    if(age>0. && age<3.8 && dist<.82) {
        float envelope=smoothstep(0.,.33,age)*(1.-smoothstep(2.05,3.8,age));
        float lift=smoothstep(0.,1.6,age);
        float decay=smoothstep(1.7,3.8,age);
        float height=(.36+.08*seed)*lift+.064*decay;
        float longitude=slot==0. ? .50 : seed*2.*pi;
        float z=slot==0. ? .26 : .16+.25*hash(vec2(slot,14.2));
        vec3 radial=vec3(vec2(cos(longitude),sin(longitude))*sqrt(1.-z*z),z);
        vec3 tangent=vec3(-sin(longitude),cos(longitude),0.);
        vec3 origin=eye/worlds[0].y;
        vec3 center=radial*(1.+height*.52);
        float nearT=max(0.,dot(center-origin,rd));
        if(length(origin+rd*nearT-center)<.68) {
            float closest=10., along=0., visibility=0., offset=0.;
            vec3 previous=normalize(radial-.21*tangent);
            const int segments=18;
            for(int j=1;j<=segments;j++) {
                float u=float(j)/float(segments);
                float arch=sin(pi*u);
                vec3 point=normalize(radial+(.42*u-.21)*tangent)*(1.+height*arch);
                point+=tangent*arch*(.017*sin(u*23.-age*5.+seed*11.)+.075*lift*arch);
                point+=cross(radial,tangent)*(.018*arch*sin(u*18.+age*3.));
                vec3 segment=point-previous;
                vec3 projected=segment-rd*dot(segment,rd);
                float s=clamp(dot(projected,origin-previous)/max(.0000001,dot(projected,projected)),0.,1.);
                vec3 delta=previous+s*segment-origin;
                float tr=dot(delta,rd);
                vec3 gap=rd*tr-delta;
                float distanceToArc=length(gap);
                float visible=1.-smoothstep(-.004,.012,tr-depth/worlds[0].y);
                if(distanceToArc<closest && visible>.001) {
                    closest=distanceToArc;
                    along=(float(j-1)+s)/float(segments);
                    visibility=visible;
                    offset=sign(dot(gap,cross(rd,segment)))*closest;
                }
                previous=point;
            }
            if(closest>.23) return c;
            float flow=noise2(vec2(along*31.-age*7.,age*.8+seed*9.));
            float spread=sin(pi*along)*(.022+.021*lift+.052*decay);
            float threads=0.;
            for(int j=0;j<5;j++) {
                float k=float(j)-2.;
                float wave=noise2(vec2(along*14.-age*2.2,4.1*k+seed+age*.7));
                float path=spread*(k*.51+.34*sin(k*2.+along*17.-age*4.)+.56*(wave-.5));
                float strand=(offset-path)/(.004+.005*wave);
                threads+=exp(-strand*strand)*(.25+wave*wave);
            }
            float haze=exp(-closest*closest/(.0014+.0008*age+spread*spread));
            float core=exp(-closest*closest/.00007)*(1.-decay);
            float knots=pow(max(0.,sin(along*67.-age*16.)),12.);
            float feet=exp(-min(along,1.-along)*24.);
            vec3 discharge=vec3(1.,.085,.006)*haze*(.13+.46*flow);
            discharge+=vec3(1.,.41,.07)*threads*(.64+.76*flow);
            discharge+=vec3(1.,.81,.37)*core*(.67+.55*knots+.9*feet);
            float disk=1.-smoothstep(-.18,0.,dist);
            discharge+=vec3(0.,.16,.74)*disk*(core+.56*threads);
            c+=discharge*envelope*visibility;
        }
    }
    return c;
}

vec3 airColor(int id) {
    if(id==2) return vec3(1.,.62,.25);
    if(id==3) return vec3(.08,.48,1.);
    if(id==4) return vec3(.96,.32,.14);
    if(id==5 || id==6) return vec3(.69,.51,.32);
    if(id==7) return vec3(.17,.75,.85);
    if(id==8) return vec3(.12,.29,1.);
    return vec3(0.);
}

vec3 atmosphere(vec3 rd,float t) {
    vec3 c=vec3(0.);
    for(int i=2;i<9;i++) {
        vec3 orig=eye-vec3(worlds[i].x,0.,0.);
        float z=dot(-orig,rd);
        if(z<=0. || z>t) continue;
        vec3 edge=(orig+rd*z)/worlds[i].y;
        float h=abs(length(edge)-1.);
        float sun=clamp(.29+.72*dot(edge,key),.035,1.);
        c+=airColor(i)*sun*(.53*exp(-h*59.)+.109*exp(-h*10.));
    }
    return c;
}

vec3 ringColor(vec3 local,int id,vec3 rd) {
    float r=length(local);
    float k=clamp((r-1.19)/1.10,.001,.999);
    vec4 data=textureLod(rings,vec2(k,.5),0.);
    float fine=.7+.19*noise2(vec2(r*275.,1.))+.11*sin(160.*r);
    vec3 base=id==7 ? vec3(.31,.68,.78) : mix(vec3(.53,.37,.21),vec3(1.,.9,.71),data.a);
    float shadow=dot(local,key)<0. ? smoothstep(.96,1.025,length(cross(local,key))) : 1.;
    float lit= id==7 ? .72 : .31+.62*data.a+.2*data.r;
    return base*fine*lit*(.18+.91*shadow)+.065*space(rd);
}

float moonShadow(int planet, vec3 point) {
    float light=1.;
    for(int i=0;i<moonCount;i++) {
        if(hosts[i]!=planet) continue;
        vec4 moon=moonSpheres[i];
        vec3 d=moon.xyz-point;
        if(dot(d,key)>0.) {
            float edge=length(cross(d,key))/moon.w;
            light=min(light,.19+.81*smoothstep(.76,1.12,edge));
        }
    }
    return light;
}

vec3 moonSurface(int i, vec3 n, vec3 rd, float pixelRadius) {
    vec4 moon=moonSpheres[i];
    vec2 host=worlds[hosts[i]];
    vec3 local=moon.xyz-vec3(host.x,0.,0.)+moon.w*n;
    float sun=dot(local,key)<0. ? smoothstep(.94,1.04,length(cross(local,key))/host.y) : 1.;
    float face=clamp(dot(n,-rd),0.,1.);
    float day=max(0.,dot(n,key));
    vec3 p=n;
    p.xz=turn(.019*time+float(i)*2.41)*p.xz;
    vec2 uv=sphereUV(p);
    float lod=max(0.,log2(380./pixelRadius));
    float rock=textureLod(maps,vec3(uv,9.),lod).r;
    vec2 q=p.xy+p.z*vec2(.49,-.38);
    float f=fbm(q*5.+float(i)*11.);
    float grain=fbm(q*23.+f*3.);
    vec3 color=moonTint[i]*(.26+rock*1.06+f*.45+grain*.28);
    if(i==${solarMoons.findIndex(m=>m.name==='Io')}) {
        float hot=smoothstep(.49,.72,f+.36*(grain-.5));
        color=mix(color,vec3(.78,.23,.045),hot);
        color*=1.-.79*smoothstep(.65,.78,grain);
    } else if(i==${solarMoons.findIndex(m=>m.name==='Europa')}) {
        float fault=abs(sin(10.*q.x+6.*q.y+f*4.));
        color=mix(.55*color+.45*moonTint[i],vec3(.63,.32,.17),.76*(1.-smoothstep(.02,.21,fault)));
    } else if(i==${solarMoons.findIndex(m=>m.name==='Titan')}) {
        color=moonTint[i]*(.9+.12*f+.08*sin(p.y*17.+f));
        color+=vec3(.24,.46,.65)*pow(1.-face,2.);
    } else if(i==${solarMoons.findIndex(m=>m.name==='Triton')}) {
        color=mix(color,vec3(.98,.88,.82),smoothstep(.58,.89,abs(p.y)+.3*f));
    }
    float rim=pow(1.-face,3.);
    float bounce=max(0.,dot(n,-normalize(local)));
    vec3 fill=vec3(.06,.08,.13)+airColor(hosts[i])*(.045+.33*bounce);
    vec3 lit=color*(fill+sun*(.12+pow(day,.61))) + rim*vec3(.32,.41,.52)*(.29+sun*day);
    return lit/(1.+.75*max(0.,max(lit.r,max(lit.g,lit.b))-.83));
}

vec3 surface(int id,vec3 n,vec3 rd) {
    if(id==0) return burning(n,rd);
    vec3 pole=axis(id);
    vec3 side=normalize(cross(pole,vec3(0.,0.,1.)));
    vec3 local=vec3(dot(n,side),dot(n,pole),dot(n,cross(side,pole)));
    float speed=id==2 || id==7 ? .023 : -.033;
    local.xz=turn(time*speed+(id==3?-.3:id==5?.84:0.))*local.xz;
    vec2 uv=sphereUV(local);
    float lod=max(0.,log2(750./resolution.y));
    vec3 albedo=textureLod(maps,vec3(uv,float(id)),lod).rgb;
    float diffuse=dot(n,key);
    float day=smoothstep(-.17,.19,diffuse);
    float grazing=1.-clamp(dot(-rd,n),0.,1.);
    vec3 night=vec3(.008,.013,.028);
    if(id==3) {
        float cloud=textureLod(maps,vec3(uv+vec2(.00057*time,.0),11.),lod).r;
        vec3 lights=textureLod(maps,vec3(uv,10.),lod).rgb;
        night+=lights*vec3(1.1,.89,.56)*(1.-.45*cloud);
        float ocean=smoothstep(.009,.09,albedo.b-albedo.r);
        albedo+=vec3(.04,.17,.29)*ocean;
        albedo=mix(albedo,vec3(1.),smoothstep(.045,.82,cloud)*.95);
        albedo+=vec3(1.,.93,.81)*pow(max(0.,dot(reflect(rd,n),key)),58.)*ocean*.61;
    }
    if(id==6) {
        float t=-dot(n,pole)/dot(key,pole);
        float r=length(n+key*t);
        if(t>0. && r>1.19 && r<2.29) {
            float opacity=textureLod(rings,vec2((r-1.19)/1.10,.5),.0).a;
            albedo*=1.-.59*opacity*smoothstep(.01,.042,abs(r-1.985));
        }
    }
    if(id==1 || id==4 || id==9) {
        vec2 texel=vec2(.0007,.0014);
        float dx=textureLod(maps,vec3(uv+vec2(texel.x,0.),float(id)),lod).r-albedo.r;
        float dy=textureLod(maps,vec3(uv+vec2(0.,texel.y),float(id)),lod).r-albedo.r;
        diffuse+=clamp((dx+dy)*.8,-.13,.13);
    }
    if(id==7 || id==8) {
        float wind=fbm(local.xz*4.+local.y*6.+time*.019);
        float band=local.y+.029*(wind-.5);
        float wisps=fbm(vec2(wind*5.2+local.z,band*51.));
        float mist=fbm(vec2(local.x+wind,band*14.+wind*.29));
        albedo*=.79+.33*mist+.15*wisps;
        if(id==8) {
            albedo*=vec3(.64,.82,1.18);
            float storm=length((local.xy-vec2(-.25,-.31))*vec2(1.,2.3));
            float swirl=1.-smoothstep(.09,.175,storm+.07*wind);
            albedo*=1.-.38*swirl*smoothstep(.68,.86,local.z);
            albedo+=vec3(.59,.79,.95)*smoothstep(.65,.84,wisps)*smoothstep(.42,.73,wind);
        }
    }
    float light=pow(max(0.,diffuse),.64);
    vec3 c=albedo*(.075+.12*day+.99*light)+night*(1.-day);
    if(id>=5 && id<=8 && diffuse>0.) c*=moonShadow(id,vec3(worlds[id].x,0.,0.)+n*worlds[id].y);
    c=mix(c,vec3(.66)+.34*(1.-exp(-max(c-.66,0.)*2.94)),step(.66,c));
    c+=airColor(id)*(.21*pow(grazing,2.8)+.73*pow(grazing,8.))*(.14+.92*day);
    c+=vec3(.16,.28,.49)*pow(grazing,6.)*(1.-day)*.42;
    return c;
}

vec3 render(vec2 pixel) {
    vec3 rd=ray(pixel);
    March m=march(eye,rd,${maxSteps});
    if(mode==1) return heat(float(m.count));
    vec3 point=eye+rd*m.travel;
    int id=m.material;
    bool hit=m.status==1;
    vec3 n=vec3(0.);
    if(hit) {
        if(id>=firstMoon) n=normalize(point-moonSpheres[id-firstMoon].xyz);
        else if(id==10 || id==11) n=axis(id-4)*sign(dot(-rd,axis(id-4)));
        else n=normalize(point-(id==9 ? moonSpheres[earthMoon].xyz : vec3(worlds[id].x,0.,0.)));
    }
    if(mode==2) return hit ? .5+.5*n : vec3(.045,.022,.095);
    vec3 c;
    if(!hit) c=space(rd);
    else if(id>=firstMoon) {
        int i=id-firstMoon;
        float radius=moonSpheres[i].w*focal*resolution.y/distance(eye,moonSpheres[i].xyz);
        c=moonSurface(i,n,rd,radius);
    }
    else if(id==10 || id==11) {
        int i=id-4;
        c=ringColor((point-vec3(worlds[i].x,0.,0.))/worlds[i].y,i,rd);
    } else c=surface(id,n,rd);
    c+=corona(rd,m.travel)+atmosphere(rd,m.travel);
    if(moonPreview.w>=0. && moonPreview.z>0.) {
        vec2 q=(pixel-moonPreview.xy)/moonPreview.z;
        float edge=length(q);
        if(edge<1.+1./moonPreview.z) {
            vec3 centerRay=ray(moonPreview.xy);
            vec3 right=normalize(basis[0]-centerRay*dot(basis[0],centerRay));
            vec3 up=cross(right,centerRay);
            vec3 normal=normalize(right*q.x+up*q.y-centerRay*sqrt(max(0.,1.-dot(q,q))));
            int i=int(moonPreview.w+.5);
            vec3 closeup=i==earthMoon ? surface(9,normal,centerRay) : moonSurface(i,normal,centerRay,moonPreview.z);
            float coverage=1.-smoothstep(1.-1./moonPreview.z,1.+1./moonPreview.z,edge);
            c=mix(c,closeup,coverage);
        }
    }
    vec2 v=pixel/resolution-.5;
    c*=1.-.54*dot(v,v);
    emission=smoothstep(.67,1.,max(c.r,max(c.g,c.b)))*((hit && id!=0) ? .16 : .85);
    return c;
}
`;
