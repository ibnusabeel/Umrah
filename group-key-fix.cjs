const fs=require('fs');
const p='components/dua/DuaLibrary.tsx'; let s=fs.readFileSync(p,'utf8');
s=s.replace('          {SITUATION.filter((entry) => entry !== "maqam").map((entry) => {','          {SITUATION.map((entry) => {');
s=s.replace('          {group.map((dua) => (\n                    <DuaCard key={`${entry}-${dua.id}`} dua={dua} />\n                  ))}','          {group.map((dua, index) => (\n                    <DuaCard key={`${entry}-${dua.id}-${index}`} dua={dua} />\n                  ))}');
fs.writeFileSync(p,s,'utf8');
