const fs=require('fs');
const p='components/dua/DuaLibrary.tsx'; let s=fs.readFileSync(p,'utf8');
s=s.replace('        <div className="flex flex-col gap-3">\n          {situation !== "all" ? (','        <div data-testid="dua-group" className="flex flex-col gap-3">\n          {situation !== "all" ? (');
fs.writeFileSync(p,s,'utf8');
