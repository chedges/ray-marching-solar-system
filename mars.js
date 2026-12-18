const marsTerrain = (() => {
  const grids = [
    { west: 192, north: 40, ppd: 16, width: 2048, height: 1024, data: tharsisTile },
    { west: 284, north: -8, ppd: 128, width: 1536, height: 1024, data: molaTile },
    { west: 220, north: 24, ppd: 128, width: 1536, height: 1536, data: olympusTile },
  ];
  const width = Math.max(...grids.map(g => g.width));
  const height = Math.max(...grids.map(g => g.height));
  const origin = [288.52, -10.55], unitsPerDegree = .0463 * 128;
  function upload(gl) {
    const texture = gl.createTexture(), target = gl.TEXTURE_2D_ARRAY;
    gl.bindTexture(target, texture);
    gl.texParameteri(target, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(target, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texStorage3D(target, 1, gl.RG8, width, height, grids.length);
    grids.forEach((grid, i) => {
      const bytes = atob(grid.data);
      const pixels = new Uint8Array(bytes.length);
      for (let j = 0; j < bytes.length; j++) pixels[j] = bytes.charCodeAt(j);
      gl.texSubImage3D(target, 0, 0, 0, i, grid.width, grid.height, 1, gl.RG, gl.UNSIGNED_BYTE, pixels);
    });
    return texture;
  }

  const chapters = [
    { at: 0, label: 'Canyon', title: 'Valles Marineris',
      detail: 'Follow the canyon through windblown dust, then climb west toward Olympus Mons.' },
    { at: 36, label: 'Tharsis', title: 'Tharsis',
      detail: 'Cross the plateau and look for the chain of shield volcanoes rising above the plains.' },
    { at: 66, label: 'Olympus Mons', title: 'Olympus Mons',
      detail: 'Climb past the steep cliffs at the base of the volcano and follow its broad slopes to the summit.' },
    { at: 90, label: 'Caldera', title: 'Summit caldera',
      detail: 'Look down into the overlapping pits left by repeated collapses of the summit.' },
    { at: 116, label: 'Return', title: 'Back to the canyon',
      detail: 'Head southeast across Tharsis and descend into Valles Marineris.' },
  ];
  const route = [
    { at: 0, east: 288.52, north: -9.81, altitude: .87, yaw: -9, pitch: 11 },
    { at: 10, east: 289.8, north: -10.12, altitude: .94, yaw: -24, pitch: 14 },
    { at: 19, east: 290.4, north: -10.67, altitude: 1.28, yaw: -89, pitch: 15 },
    { at: 27, east: 289.8, north: -11.16, altitude: 2.4, yaw: -149, pitch: 19 },
    { at: 36, east: 286.5, north: -11.1, altitude: 7.8, yaw: -190, pitch: 23 },
    { at: 45, east: 273, north: -8.5, altitude: 17, yaw: -195, pitch: 25 },
    { at: 54, east: 255, north: -3.1, altitude: 21, yaw: -205, pitch: 23 },
    { at: 60, east: 244, north: 5.6, altitude: 18, yaw: -216, pitch: 17 },
    { at: 66, east: 234.5, north: 12.4, altitude: 14, yaw: -216, pitch: 12 },
    { at: 74, east: 230.6, north: 16.1, altitude: 10.6, yaw: -207, pitch: 9 },
    { at: 82, east: 228.3, north: 18.1, altitude: 11.4, yaw: -185, pitch: 15 },
    { at: 90, east: 227.2, north: 18.95, altitude: 13.2, yaw: -144, pitch: 35 },
    { at: 98, east: 226.15, north: 19.1, altitude: 12.2, yaw: -76, pitch: 32 },
    { at: 106, east: 225.45, north: 18.1, altitude: 11.6, yaw: -13, pitch: 22 },
    { at: 111, east: 225.7, north: 16.8, altitude: 13.4, yaw: 33, pitch: 23 },
    { at: 116, east: 228.2, north: 14.3, altitude: 17, yaw: 1, pitch: 18 },
    { at: 123, east: 241, north: 3.2, altitude: 22, yaw: -36, pitch: 22 },
    { at: 130, east: 258, north: -10, altitude: 22, yaw: -2, pitch: 27 },
    { at: 138, east: 279, north: -10.5, altitude: 14, yaw: 6, pitch: 24 },
    { at: 146, east: 286, north: -9.7, altitude: 4, yaw: 0, pitch: 20 },
    { at: 151, east: 288, north: -9.76, altitude: 1.45, yaw: -7, pitch: 13 },
  ];
  const duration = 154;
  const cycle = i => route[(i + route.length) % route.length];
  const span = i => (cycle(i + 1).at - cycle(i).at + duration) % duration;
  function slope(i, field) {
    const value = cycle(i)[field];
    const a = (value - cycle(i - 1)[field]) / span(i - 1);
    const b = (cycle(i + 1)[field] - value) / span(i);
    return a * b > 0 ? 2 * a * b / (a + b) : 0;
  }
  function path(travel) {
    const t = travel % duration;
    const i = route.findLastIndex(point => point.at <= t);
    const point = route[i], next = cycle(i + 1);
    const dt = span(i), u = (t - point.at) / dt;
    function interpolate(field) {
      return point[field] + (next[field] - point[field]) * u * u * (3 - 2 * u)
        + dt * u * (1 - u) * ((1 - u) * slope(i, field) - u * slope(i + 1, field));
    }
    const eye = [
      (origin[1] - interpolate('north')) * unitsPerDegree,
      interpolate('altitude'),
      (origin[0] - interpolate('east')) * unitsPerDegree,
    ];
    return { eye, yaw: interpolate('yaw') * Math.PI / 180, pitch: interpolate('pitch') * Math.PI / 180 };
  }
  return { path, upload, chapters, duration, grids, width, height, origin, unitsPerDegree };
})();

const windSliceOffset = [37, 17];
const marsSource = `${raySource}
${diagnosticSource}
#define SOLAR
float emission=0.;
uniform highp sampler2DArray elevation;
uniform highp sampler2D turbulence;
uniform bool storm;
const vec3 sun=normalize(vec3(-.22,.165,-1.));
float range;
const vec2 tileSize=vec2(${marsTerrain.width}.,${marsTerrain.height}.);
const vec3 grids[3]=vec3[3](${marsTerrain.grids.map(g => `vec3(${g.west},${g.north},${g.ppd})`).join(',')});
const vec2 sizes[3]=vec2[3](${marsTerrain.grids.map(g => `vec2(${g.width},${g.height})`).join(',')});
vec2 gridPosition(vec2 geo,int layer) {
    return (geo-grids[layer].xy)*vec2(1.,-1.)*grids[layer].z;
}
float sampleGrid(vec2 pos,int layer) {
    vec2 uv=clamp(pos,vec2(.5),sizes[layer]-.5)/tileSize;
    vec2 rg=textureLod(elevation,vec3(uv,float(layer)),0.).rg;
    return (dot(rg,vec2(256.,1.))*510.-8192.)*.00048;
}
float terrain(vec2 xz) {
    vec2 geo=vec2(${marsTerrain.origin})-xz.yx/${marsTerrain.unitsPerDegree};
    for(int i=1;i<3;i++) {
        vec2 pos=gridPosition(geo,i);
        vec2 margin=min(pos,sizes[i]-pos);
        float edge=min(margin.x,margin.y);
        if(edge<=0.) continue;
        float detail=sampleGrid(pos,i);
        if(edge>=64.) return detail;
        return mix(sampleGrid(gridPosition(geo,0),0),detail,smoothstep(0.,64.,edge));
    }
    return sampleGrid(gridPosition(geo,0),0);
}
March march(vec3 ro,vec3 rd,int limit) {
    float t=0.;
    float h=ro.y-terrain(ro.xz);
    range=mix(33.,138.,smoothstep(1.,13.,ro.y));
    vec2 geo=vec2(${marsTerrain.origin})-ro.zx/${marsTerrain.unitsPerDegree};
    vec2 pos=gridPosition(geo,0);
    vec2 dir=vec2(-rd.z,rd.x);
    vec2 limitXY=mix(pos,sizes[0]-pos,step(vec2(0.),dir))/max(abs(dir),vec2(.001));
    range=min(range,min(limitXY.x,limitXY.y)*${marsTerrain.unitsPerDegree}/grids[0].z);
    March result;
    for(int i=0;i<${maxSteps};i++){
        vec3 p=ro+t*rd;
        int state=h<.0015+t*.00065 ? 1 : t>=range || (p.y>10.21 && rd.y>0.) ? 2 : 0;
        if(state!=0) return March(t,max(0.,h),0,i+1,state);
        float advance=clamp(.49*h,.032+.006*t,range*.04);
        if(i>=${maxSteps}-28) advance=max(advance,(range-t)/float(${maxSteps}-i));
        vec3 q=p+rd*advance;
        float next=q.y-terrain(q.xz);
        if(next<0.) {
            float lo=0.,hi=advance;
            for(int j=0;j<7;j++){
                float mid=(lo+hi)*.5;
                q=p+rd*mid;
                if(q.y<terrain(q.xz)) hi=mid;
                else lo=mid;
            }
            advance=hi;
        }
        result=March(t,advance,0,i+1,0);
        if(i+1==limit) break;
        t+=advance;
        h=next;
    }
    return result;
}
float noise3(vec3 p){
    vec3 i=floor(p),f=fract(p);
    f=f*f*(3.-2.*f);
    vec2 rg=textureLod(turbulence,(i.xy+vec2(${windSliceOffset})*i.z+f.xy+.5)/256.,0.).rg;
    return mix(rg.r,rg.g,f.z);
}
float rock(vec3 p){
    return .52*noise3(p)+.27*noise3(p*2.15)+.14*noise3(p*4.51)+.07*noise3(p*9.4);
}
vec3 reliefNormal(vec3 p,float e){
    vec2 o=vec2(e,0.);
    return normalize(vec3(terrain(p.xz-o)-terrain(p.xz+o),2.*e,
                          terrain(p.xz-o.yx)-terrain(p.xz+o.yx)));
}
vec3 cliffs(vec3 p,vec3 n,float depth) {
    float shadow=1.,ao=0.,s=.07;
    for(int i=0;i<10;i++){
        vec3 q=p+sun*s;
        shadow=min(shadow,clamp(.3+5.*(q.y-terrain(q.xz))/s,0.,1.));
        ao+=clamp((terrain(p.xz+n.xz*s)-p.y)/s,-.25,.5);
        s*=1.75;
    }
    float footprint=depth/(focal*resolution.y);
    float rough=mix(rock(p*vec3(4.,7.,4.)),rock(p*.62),smoothstep(.013,.09,footprint));
    float chips=mix(rock(p*44.),.5,smoothstep(.005,.024,footprint));
    float veins=rock(vec3(p.xz*1.4,p.y*21.+rough*.88));
    veins=mix(veins,rough,smoothstep(.015,.095,footprint));
    vec3 iron=mix(vec3(.24,.076,.041),vec3(.84,.41,.19),smoothstep(.19,.87,veins+.24*(rough-.5)));
    vec3 sand=mix(vec3(.58,.21,.08),vec3(.97,.59,.28),rough);
    vec3 base=mix(iron,sand,smoothstep(.72,.98,n.y));
    float light=max(0.,dot(n,sun)+.31*(rough-.5)+.14*(chips-.5));
    vec3 fill=vec3(.29,.22,.26)+vec3(.19,.14,.105)*n.y;
    vec3 c=base*(fill+vec3(1.,.86,.64)*shadow*light*1.24);
    c*=clamp(.95-ao*.125,.55,1.12)*(.62+.55*rough+.33*chips);
    return c+vec3(.038,.021,.026);
}
vec3 sky(vec3 rd) {
    float d=length(rd-sun);
    vec3 c=mix(vec3(1.,.63,.39),vec3(.32,.105,.077),smoothstep(-.16,.75,rd.y));
    vec3 clouds=rd*vec3(4.,22.,4.)+vec3(.026*time,0.,0.);
    c+=vec3(.24,.15,.11)*(rock(clouds)-.5);
    c=mix(c,vec3(.76,.84,.98),.82*exp(-5.*d));
    return c+vec3(1.,.89,.67)*(.19*exp(-12.*d)+1.-smoothstep(.025,.028,d));
}
vec3 atmosphere(vec3 ro,vec3 rd,float depth,vec3 background,vec2 pixel) {
    float forward=pow(max(0.,dot(rd,sun)),8.);
    vec3 light=vec3(1.,.59,.35)+vec3(.06,.21,.31)*forward;
    vec3 base=mix(light,background,exp(-mix(.028,.006,smoothstep(2.,11.,ro.y))*depth));
    if(!storm) return base;
    float through=1.;
    vec3 scattered=vec3(0.);
    float high=smoothstep(2.,11.,ro.y);
    float ds=min(depth,mix(21.,94.,high))/20.;
    float jitter=hash(pixel);
    for(int i=0;i<20;i++){
        vec3 p=ro+rd*ds*(float(i)+jitter);
        vec3 q=p*mix(vec3(.32,.46,.32),vec3(.054,.26,.054),high)+vec3(-time*.23,.025*time,.064*time);
        float gust=noise3(q);
        float cloud=gust+.52*noise3(q*2.1+gust)+.25*noise3(q*4.5)+.12*noise3(q*9.);
        float billow=smoothstep(.73,1.29,cloud-mix(.13,.058,high)*p.y+.10*sin(time*.28));
        float density=billow*(.11+.21*gust)*mix(1.,.14,high);
        float alpha=1.-exp(-density*ds);
        vec3 dust=mix(vec3(.45,.15,.056),vec3(1.,.58,.25),clamp(.57+.19*p.y-.32*billow+.2*forward,0.,1.));
        scattered+=through*alpha*dust;
        through*=1.-alpha;
    }
    return scattered+through*base;
}
vec3 render(vec2 pixel){
    vec3 rd=ray(pixel);
    March m=march(eye,rd,${maxSteps});
    if(mode==1) return heat(float(m.count));
    bool hit=m.status==1;
    vec3 p=eye+m.travel*rd;
    vec3 n=hit ? reliefNormal(p,.024+.001*m.travel) : vec3(0.);
    if(mode==2) return hit ? .5+.5*n : vec3(.045,.022,.095);
    vec3 horizon=mix(vec3(.86,.45,.24),sky(rd),smoothstep(-.14,.09,rd.y));
    vec3 col=hit ? mix(cliffs(p,n,m.travel),horizon,smoothstep(.56*range,range,m.travel)) : horizon;
    col=atmosphere(eye,rd,hit ? m.travel : range,col,pixel);
    col+=vec3(.95,.7,.42)*.14*exp(-7.*length(rd-sun));
    col*=1.07-.47*dot(pixel/resolution-.5,pixel/resolution-.5);
    emission=.26*smoothstep(.81,1.,col.g);
    return col;
}`;
