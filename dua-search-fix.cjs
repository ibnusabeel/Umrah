const fs=require('fs');
const p='components/dua/DuaLibrary.tsx'; let s=fs.readFileSync(p,'utf8');
const old=`      ) : results.length === 0 ? (
        renderEmpty()
      ) : grouped ? (`;
const neu=`      ) : results.length === 0 ? (
        renderEmpty()
      ) : searching ? (
        <div className="flex flex-col gap-3">
          {situation !== "all" ? (
            <h2 className="text-label font-semibold text-text">
              {filterLabel} ({results.length})
            </h2>
          ) : null}
          {results.map((dua) => (
            <DuaCard key={dua.id} dua={dua} query={query} />
          ))}
        </div>
      ) : grouped ? (`;
if(!s.includes(old)) console.log('pattern missing'); else { s=s.replace(old,neu); fs.writeFileSync(p,s,'utf8'); console.log('patched'); }
