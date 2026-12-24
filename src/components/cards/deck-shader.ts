/** One box of paper for each drawn card. The part that stands out of the deck shows its foil. */

export const VERTEX = `#version 300 es
in vec3 p;in vec3 nr;in vec4 card;in float chance;
uniform mat4 M;uniform float rise;uniform vec2 shift;
out vec3 P,N,L;out vec4 A;out float S;
void main(){
  // the front cards come up first
  float t=clamp(rise*1.9-min(card.x,260.)/260.*.9,0.,1.);t=1.-pow(1.-t,3.);
  float up=mix(min(card.y,.5),card.y,t);
  vec3 q=p*vec3(.27,88.+up,63.);L=q-vec3(0,up,0);q+=vec3(card.x,0,card.z); // all stand on the same table
  P=q;N=nr;A=vec4(card.x,up,card.z,card.w);S=chance;
  gl_Position=M*vec4(q,1);gl_Position.xy+=shift*gl_Position.w;
}`;

export const FRAGMENT = `#version 300 es
precision highp float;
in vec3 P,N,L;in vec4 A;in float S;uniform vec3 E;uniform float turn;out vec4 o;
vec3 bump(vec3 x,vec3 y){return clamp(1.-x*x-y,0.,1.);}
vec3 spec(float w){
  float x=clamp((w-400.)/300.,0.,1.);if(w<400.||w>700.)return vec3(0);
  return bump(vec3(3.54585104,2.93225262,2.41593945)*(x-vec3(.69549072,.49228336,.27699880)),vec3(.02312639,.15225084,.52607955))
        +bump(vec3(3.90307140,3.21182957,3.96587128)*(x-vec3(.11748627,.86755042,.66077860)),vec3(.84897130,.88445281,.73949448));}
float h1(float n){return fract(sin(n*127.1)*43758.5453);}
void main(){
  vec3 V=normalize(E-P),n=N,col;float up=A.y,tier=A.w;
  // 1 for the five rarest kinds, less for SR and R, none for the common cards
  float lines=tier<.5?1180.:tier<1.5?930.:tier<2.5?800.:700.;
  float shine=tier<3.5?1.:tier<4.5?.62:tier<5.5?.22:.06;
  if(abs(n.x)>.5){
    vec2 q=vec2(L.z,L.y-44.);float id=floor(atan(q.y,q.x)*30.),ga=atan(q.y,q.x)+(h1(id+S*90.)-.5)*.8;
    vec3 G=vec3(0,sin(ga),cos(ga)),T=vec3(0,cos(ga),-sin(ga)),k=vec3(0);
    for(int i=0;i<4;i++){
      vec3 at=i==0?vec3(-160.+turn*160.,330.,60.+turn*120.):i==1?vec3(500.,190.,260.):i==2?vec3(120.,40.+turn*90.,500.):vec3(-300.,120.,-420.);
      vec3 H=normalize(at-P)+V;float a=abs(dot(H,G)),b=dot(H,T);
      k+=exp(-b*b/.12)*(spec(a*lines)+.5*spec(a*lines*.5))*(i==3?.35:1.7);k+=pow(max(dot(normalize(H),n),0.),30.)*.1;}
    col=mix(vec3(.05,.055,.075)+k*.12,k*mix(.5,1.5,h1(id+S*7.))+vec3(.012,.02,.07),shine);
    col=mix(vec3(.75,.82,1.)*.8,col,smoothstep(.9,1.05,min(31.5-abs(L.z),88.-L.y)));
    col*=mix(1.,.12,smoothstep(up*.55,up*1.05,88.-L.y)); // darker where the neighbours stand close
  }else{
    float b=mix(mix(.18,.62,pow(S,1.6)),1.5,shine);
    col=vec3(.93,.96,1.05)*b*(n.y>.5?1.:.34);
    if(n.y<.5)col*=1.35*pow(smoothstep(14.,96.,P.y),2.8);
  }
  col*=1.25*exp(-max(length(E-P)-330.,0.)*.0032)*smoothstep(-40.,60.,P.x+20.);
  o=vec4(pow(col/(col*.55+.62),vec3(.5)),1);
}`;
