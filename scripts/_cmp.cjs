
const fs=require('fs'),path=require('path'),crypto=require('crypto');
const roots={root:'C:/Users/ibnus/code/umrah',deliv:'C:/Users/ibnus/code/umrah/deliverables/umrah-buddy'};
const skip=new Set(['node_modules','.next','out','.git','coverage','playwright-report','test-results','shots','.tmp','.ocr','.claude','.dsh','.company','.github']);
function walk(base){const out={};const stack=[''];
 while(stack.length){const rel=stack.pop();const dir=path.join(base,rel);
  let ents;try{ents=fs.readdirSync(dir,{withFileTypes:true});}catch(e){continue;}
  for(const e of ents){const r=rel?rel+'/'+e.name:e.name;
   if(e.isDirectory()){ if(skip.has(e.name)||r==='deliverables')continue; stack.push(r);}
   else{ if(/png$|jpe?g$|pdf$|zip$|gz$/i.test(e.name))continue;
    try{out[r]=crypto.createHash('sha256').update(fs.readFileSync(path.join(base,r))).digest('hex');}catch(err){}}}}
 return out;}
const A=walk(roots.root),B=walk(roots.deliv);
const del=[],mod=[],onlyRoot=[],onlyD=[];
for(const k in A){ if(!(k in B)) onlyRoot.push(k); else if(A[k]!==B[k]) mod.push(k);}
for(const k in B) if(!(k in A)) onlyD.push(k);
console.log('root files',Object.keys(A).length,'deliv files',Object.keys(B).length);
console.log('onlyRoot('+onlyRoot.length+')',onlyRoot.slice(0,25).join(', '));
console.log('onlyDeliv('+onlyD.length+')',onlyD.slice(0,25).join(', '));
console.log('modified('+mod.length+')',mod.slice(0,50).join(', '));
