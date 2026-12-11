const fs=require('fs');
for (const p of ['app/learn/page.tsx','app/places/page.tsx']) {
  let s=fs.readFileSync(p,'utf8');
  s=s.replace('className="flex flex-col gap-3"','className="flex flex-col gap-3 sm:grid sm:grid-cols-2"');
  s=s.replace('className="grid grid-cols-1 gap-3 sm:grid-cols-2"','className="grid grid-cols-1 gap-3 sm:grid-cols-2"');
  fs.writeFileSync(p,s,'utf8');
}
