const fs=require('fs');
const p='app/(tabs)/page.tsx'; let s=fs.readFileSync(p,'utf8');
s=s.replace('        <div className="flex min-w-0 shrink items-center gap-2">\n          <BrandMark size="sm" />\n          <div className="min-w-0">\n            <h1 className="truncate font-ui text-[0.68rem] font-semibold uppercase tracking-[0.12em] text-text">Umrah Buddy</h1>\n            <p className="sr-only">{t("app.tagline")}</p>\n          </div>\n        </div>','        <div className="flex shrink-0 items-center gap-2">\n          <BrandMark size="sm" />\n          <h1 className="sr-only">Umrah Buddy</h1>\n        </div>');
fs.writeFileSync(p,s,'utf8');
const p2='components/home/LanguageSwitch.tsx'; let t=fs.readFileSync(p2,'utf8');
t=t.replace('"grid size-11 min-w-11 place-items-center rounded-full px-1 font-ui text-caption transition-colors duration-fast"','"grid size-11 min-w-11 place-items-center rounded-full px-1 font-ui text-[0.7rem] transition-colors duration-fast"');
fs.writeFileSync(p2,t,'utf8');
