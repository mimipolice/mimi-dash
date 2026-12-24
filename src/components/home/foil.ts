/** The holographic card behind the figure. Everything is measured on a stage 900 high whose right edge is at 1440. */

export const VERTEX = `#version 300 es
in vec2 a;void main(){gl_Position=vec4(a,0,1);}`;

export const FRAGMENT = `#version 300 es
precision highp float;
uniform vec2 res,shift;uniform vec3 view;uniform sampler2D art;uniform vec4 artBox;uniform vec3 rot;uniform int print;uniform float veil;
out vec4 o;
const float PI=3.14159265;
const vec3 center=vec3(1240.,470.,0.);const vec2 size=vec2(1190.,1456.);
float h1(float n){return fract(sin(n*127.1)*43758.5453);}
vec3 bump(vec3 x,vec3 y){vec3 v=1.-x*x;return clamp(v-y,0.,1.);}
// wavelength in nm to colour (Zucconi)
vec3 spec(float w){
  float x=clamp((w-400.)/300.,0.,1.);if(w<400.||w>700.)return vec3(0);
  return bump(vec3(3.54585104,2.93225262,2.41593945)*(x-vec3(.69549072,.49228336,.27699880)),vec3(.02312639,.15225084,.52607955))
        +bump(vec3(3.90307140,3.21182957,3.96587128)*(x-vec3(.11748627,.86755042,.66077860)),vec3(.84897130,.88445281,.73949448));}
float rr(vec2 p,vec2 b,float r){vec2 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,q.y),0.)-r;}
mat3 R(vec3 a){vec3 s=sin(a),c=cos(a);
  return mat3(c.z,s.z,0,-s.z,c.z,0,0,0,1)*mat3(c.y,0,-s.y,0,1,0,s.y,0,c.y)*mat3(1,0,0,0,c.x,s.x,0,-s.x,c.x);}
// a grating of engraved lines in direction ga throws every wavelength of a light to its own angle
vec3 foil(vec3 P,vec3 V,mat3 M,float ga,float rough,float dn){
  vec3 g=M*vec3(cos(ga),sin(ga),0.),t=M*vec3(-sin(ga),cos(ga),0.),n=M*vec3(0,0,-1);
  vec3 c=vec3(0);
  for(int i=0;i<4;i++){
    vec3 at=i==0?vec3(420,-900,-1100):i==1?vec3(1650,-250,-900):i==2?vec3(900,1500,-1500):vec3(-900,300,-1000);
    float power=i==0?1.5:i==1?1.15:i==2?.8:.5;
    vec3 H=normalize(at-P)+V;float a=abs(dot(H,g)),b=dot(H,t);
    c+=power*exp(-b*b/(rough*rough))*(spec(a*dn)+.45*spec(a*dn*.5))*.62;
    c+=power*vec3(.95,.97,1.)*pow(max(dot(normalize(H),n),0.),90.)*.5;}
  return c;}
vec3 tone(vec3 x){return (x*(2.51*x+.03))/(x*(2.43*x+.59)+.14);}
void main(){
  vec2 css=vec2(gl_FragCoord.x,res.y-gl_FragCoord.y)+shift;
  vec2 px=(css*view.z-view.xy);
  vec3 e=vec3(720.,450.,-1900.),d=normalize(vec3(px,0)-e);mat3 M=R(rot);vec3 N=M[2];
  float t=dot(center-e,N)/dot(d,N);vec3 P=e+d*t;vec2 u=vec2(dot(P-center,M[0]),dot(P-center,M[1]));
  float D=rr(u,size*.5,34.);
  vec3 col=vec3(0);
  if(D<1.){
    vec3 V=-d;vec2 q=u-vec2(-262.,-96.);float r=length(q),th=atan(q.y,q.x);
    float nS=190.,sec=(th/(2.*PI)+.5)*nS,id=floor(sec),f=fract(sec);
    float n2=r>300.+420.*h1(id+77.)?2.:1.;float id2=id*2.+floor(f*n2);float f2=fract(f*n2);
    float edge=smoothstep(0.,1.3/max(r*2.*PI/nS/n2,1.),min(f2,1.-f2));
    vec3 k=foil(P,V,M,th+(h1(id2+3.)-.5)*.75,.13+.12*h1(id2+9.),mix(620.,1050.,h1(id2+31.)));
    vec3 rays=(k*mix(.16,1.9,pow(h1(id2+20.),1.7))*2.1+vec3(.012,.02,.06)*(.4+h1(id2+5.))*1.2)*edge;
    vec3 base=rays*mix(.06,1.,smoothstep(110.,560.,r))*vec3(.86,.9,1.22);
    if(print==1){ // a full picture is printed on the card, the foil shines through its light parts
      vec2 a=(u+size*.5-18.)/(size-36.);vec3 ink=pow(texture(art,clamp(a,0.,1.)).rgb,vec3(2.2));
      base=ink*.85+rays*(.12+.5*dot(ink,vec3(.3,.6,.1)));}
    float fr=smoothstep(-15.,-15.8,D),fr2=smoothstep(-18.2,-17.4,D);
    float st=pow(.5+.5*sin(u.y*.0052+u.x*.004+1.1+rot.y*3.),6.)+.35*pow(.5+.5*sin(u.y*.011+2.),12.);
    base=mix(mix(vec3(.03,.035,.06),vec3(.8,.88,1.1),st),base,fr);base=mix(base,vec3(0),fr*fr2);
    if(print==2){ // the figure stands in front of the card and throws its shadow on it
      vec2 s=(px-vec2(-30.,24.)-artBox.xy)/artBox.zw;
      if(s.x>-.1&&s.x<1.1&&s.y>-.1)base*=1.-.8*textureLod(art,clamp(s,0.,1.),2.6).a;}
    float ed=smoothstep(-2.2,-.6,D);base+=ed*(foil(P,V,M,0.,1.2,600.)*.5+.25);
    col=base*smoothstep(.6,-.6,D);}
  col=pow(tone(col*.95),vec3(1./2.2));
  col*=smoothstep(180.,760.,px.x-px.y*.12+60.);
  col*=smoothstep(veil*.25,veil+.001,css.y); // under the words of the menu on a phone
  o=vec4(col,1);
}`;
