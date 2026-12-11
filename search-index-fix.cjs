const fs=require('fs');
let p='lib/data.ts'; let s=fs.readFileSync(p,'utf8');
s=s.replace('    haystack: [d.titleTH, d.titleEN, d.titleAR, d.translationTH, d.translationEN, d.situations.join(" ")]','    haystack: [d.titleTH, d.titleEN, d.titleAR, d.translationTH, d.translationEN]');
fs.writeFileSync(p,s,'utf8');
