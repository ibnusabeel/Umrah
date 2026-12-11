const fs=require('fs');
let p='components/home/ProgressSummaryCard.tsx'; let s=fs.readFileSync(p,'utf8');
s=s.replace('        {none ? (\n          <p className="mt-3 max-w-[20rem] text-body text-[color:rgba(255,250,240,.7)]">{t("home.progress.none")}</p>\n        ) : (','        {none ? (\n          <p className="mt-3 max-w-[20rem] text-body text-[color:rgba(255,250,240,.7)]">{t("home.progress.none")}</p>\n        ) : (false) ? (');
const start=s.indexOf('        ) : (false) ? (');
if(start>=0){
  const endMarker='        )}';
  const end=s.indexOf(endMarker,start);
  if(end>=0){
    const replacement=`        ) : null}

        <div className="sr-only">
          <ul className="space-y-1">
            <li><TermText text={tawafSentence} /></li>
            <li><TermText text={saiSentence} /></li>
            <li>{t("home.progress.steps", { n: stepsDone })}</li>
          </ul>
        </div>
`;
    s=s.slice(0,start)+replacement+s.slice(end+endMarker.length);
  }
}
fs.writeFileSync(p,s,'utf8');
