const fs=require('fs');
let p='components/settings/SettingsScreen.tsx'; let s=fs.readFileSync(p,'utf8');
s=s.replace('className="mt-1"','className="mt-1 w-full justify-between px-2"');
fs.writeFileSync(p,s,'utf8');
