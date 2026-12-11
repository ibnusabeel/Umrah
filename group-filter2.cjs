const fs=require('fs');
const p='components/dua/DuaLibrary.tsx'; let s=fs.readFileSync(p,'utf8');
s=s.replace('          {SITUATION.map((entry) => {','          {SITUATION.filter((entry) => entry !== "maqam").map((entry) => {');
fs.writeFileSync(p,s,'utf8');
