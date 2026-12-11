const fs=require('fs');
let p='app/(tabs)/page.tsx'; let s=fs.readFileSync(p,'utf8');
const old=`        <div className="flex shrink-0 items-center gap-2.5 max-[355px]:hidden">
          <BrandMark />
          <div className="hidden min-w-0 sm:block">
            <h1 className="truncate font-ui text-[0.8rem] font-semibold uppercase tracking-[0.17em] text-text">Umrah Buddy</h1>
            <p className="mt-1 truncate text-caption text-text-muted">{t("app.tagline")}</p>
          </div>
        </div>`;
const neu=`        <div className="flex min-w-0 shrink items-center gap-2">
          <BrandMark size="sm" />
          <div className="min-w-0">
            <h1 className="truncate font-ui text-[0.68rem] font-semibold uppercase tracking-[0.12em] text-text">Umrah Buddy</h1>
            <p className="sr-only">{t("app.tagline")}</p>
          </div>
        </div>`;
if (!s.includes(old)) console.log('brand block not found'); else s=s.replace(old,neu);
fs.writeFileSync(p,s,'utf8');
p='components/home/LanguageSwitch.tsx'; s=fs.readFileSync(p,'utf8');
s=s.replace('const SELF_NAME = { th: "ไทย", en: "EN", ar: "ع" } as const;','const SELF_NAME = { th: "ไทย", en: "EN", ar: "AR" } as const;');
s=s.replace('"grid h-10 min-w-10 place-items-center rounded-full px-1.5 font-ui text-caption transition-colors duration-fast"','"grid h-10 min-w-9 place-items-center rounded-full px-1.5 font-ui text-caption transition-colors duration-fast"');
fs.writeFileSync(p,s,'utf8');
