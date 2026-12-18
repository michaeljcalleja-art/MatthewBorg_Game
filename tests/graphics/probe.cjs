// Offline RGBE preprocessing for the 1024 x 512 Poly Haven lat-long environment.
// Run with node tests/graphics/probe.cjs kloppenheim_06_1k.hdr > src/probe.js
const bytes=require("fs").readFileSync(process.argv[2]);
const size="-Y 512 +X 1024\n";let pos=bytes.indexOf(size)+size.length;
const env=[];let sun=0,peak=0,dir;
for(let y=0;y<512;y++){
 const row=new Uint8Array(4096);
 if(bytes[pos]!==2||bytes[pos+1]!==2)throw Error("RGBE scanline");
 pos+=4;
 for(let i=0;i<4096;){
 const run=bytes[pos++];if(run>128){row.fill(bytes[pos++],i,i+run-128);i+=run-128}
 else{row.set(bytes.subarray(pos,pos+run),i);i+=run;pos+=run}
 }
 const phi=Math.PI*(y+.5)/512;
 for(let x=0;x<1024;x++){
 let f=2**(row[x+3072]-136),r=row[x]*f,g=row[x+1024]*f,b=row[x+2048]*f;
 const a=2*Math.PI*(x+.5)/1024;
 if(g>peak){peak=g;sun=a;dir=[a,phi]}
 if(x%6===0&&y%6===0)env.push([a,phi,r,g,b]);
 }
}
// Rotate the measured sun azimuth to camera left. Cap the disk in the ambient
// integral since the directional light already models the direct component.
const light=[];
for(let j=0;j<8;j++)for(let i=0;i<16;i++){
 const theta=(i+.5)*Math.PI/8,phi=(j+.5)*Math.PI/8,weights=[0,0],rgb=[0,0,0,0,0,0];
 for(let [az,el,...c] of env){
 const d=Math.max(0,Math.cos(phi)*Math.cos(el)+Math.sin(phi)*Math.sin(el)*Math.cos(theta-az+sun-2.39));
 for(let k=0;k<2;k++){
 const w=Math.sin(el)*(k?d**12:d); weights[k]+=w;
 for(let l=0;l<3;l++)rgb[k*3+l]+=Math.min(1.6,c[l])*w;
 }
 }
 light.push(rgb.map((v,l)=>+(v/weights[Math.floor(l/3)]).toFixed(4)));
}
console.log('// Kloppenheim 06, CC0. Baked cosine irradiance and rough specular, RGB linear.\nconst outdoorProbe='+JSON.stringify({sunElevation:Math.PI*.5-dir[1],light})+';')
