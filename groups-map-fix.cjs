const fs=require('fs');
let p='components/dua/DuaLibrary.tsx'; let s=fs.readFileSync(p,'utf8');
s=s.replace('            const group = results.filter((dua) => dua.situations.includes(entry));','            const group = results.filter((dua) => dua.situations.some((s) => s === entry));');
fs.writeFileSync(p,s,'utf8');
