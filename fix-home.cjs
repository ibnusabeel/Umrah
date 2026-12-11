const fs = require('fs');
const p = 'app/(tabs)/page.tsx';
let s = fs.readFileSync(p, 'utf8');
const old = `        <div className="flex min-w-0 items-center gap-2.5">
          <BrandMark />
          <div className="min-w-0">
            <h1 className="truncate font-ui text-[0.8rem] font-semibold uppercase tracking-[0.17em] text-text">Umrah Buddy</h1>
            <p className="mt-1 truncate text-caption text-text-muted">{t("app.tagline")}</p>
          </div>
        </div>`;
const neu = `        <div className="flex shrink-0 items-center gap-2.5">
          <BrandMark />
          <div className="hidden min-w-0 sm:block">
            <h1 className="truncate font-ui text-[0.8rem] font-semibold uppercase tracking-[0.17em] text-text">Umrah Buddy</h1>
            <p className="mt-1 truncate text-caption text-text-muted">{t("app.tagline")}</p>
          </div>
        </div>`;
if (!s.includes(old)) console.log('home header pattern missing'); else s = s.replace(old, neu);
fs.writeFileSync(p, s, 'utf8');
