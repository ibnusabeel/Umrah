const fs=require('fs');
let p='components/dua/DuaLibrary.tsx'; let s=fs.readFileSync(p,'utf8');
s=s.replace('      <p role="status" aria-live="polite" className="min-h-[1.25rem] text-caption text-text-muted">','      <p data-testid="dua-result-count" role="status" aria-live="polite" className="min-h-[1.25rem] text-caption text-text-muted">');
fs.writeFileSync(p,s,'utf8');
