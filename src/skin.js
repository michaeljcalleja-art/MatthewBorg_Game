const skinSurfaceGLSL = `
vec3 woolNormal(vec3 n,vec2 coord) {
 vec2 phase=coord*vec2(1230.,1560.);
 float filterWidth=length(fwidth(phase));
 vec2 yarn=sin(phase*6.28318)*cos(phase.yx*6.28318);
 return normalize(n+vec3(yarn,.0)*.09*(1.-smoothstep(.2,.82,filterWidth)));
}
vec3 skinRelief(vec3 n,vec3 p,vec2 coord,vec2 slopes) {
   vec3 dx=dFdx(p),dy=dFdy(p);
   vec2 a=dFdx(coord),b=dFdy(coord);
   vec3 t=dx*b.y-dy*a.y, bt=dy*a.x-dx*b.x;
   float inv=inversesqrt(max(max(dot(t,t),dot(bt,bt)),1.e-24))*sign(a.x*b.y-b.x*a.y);
   return normalize(n+inv*((slopes.r-.502)*t+(slopes.g-.502)*bt));
}
`;
