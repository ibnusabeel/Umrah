const fs=require('fs');
const p='components/dua/DuaLibrary.tsx'; let s=fs.readFileSync(p,'utf8');
s=s.replace('      ) : searching ? (\n        <div className="flex flex-col gap-3">','      ) : searching ? (\n        <div data-testid="dua-group" className="flex flex-col gap-3">');
fs.writeFileSync(p,s,'utf8');
