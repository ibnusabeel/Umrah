const fs=require('fs');
let p='app/(tabs)/page.tsx'; let s=fs.readFileSync(p,'utf8');
s=s.replace('className="col-span-2" />','className="col-span-2 min-h-[7.5rem]" />');
s=s.replace('className="col-span-2"\n        />','className="col-span-2 min-h-[7.5rem]"\n        />');
fs.writeFileSync(p,s,'utf8');
