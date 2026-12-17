const fs=require('node:fs'),crypto=require('node:crypto')
const path='dist/index.html'
let page=fs.readFileSync(path,'utf8').replace(/(src|href)="([a-z]+\.js)(?:\?v=[a-f0-9]+)?"/g,(_,a,name)=>{
 const hash=crypto.createHash('sha256').update(fs.readFileSync('dist/'+name)).digest('hex').slice(0,12)
 return a+'="'+name+'?v='+hash+'"'
})
fs.writeFileSync(path,page)
