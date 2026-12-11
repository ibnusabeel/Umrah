const fs=require('fs');
let p='app/(tabs)/page.tsx'; let s=fs.readFileSync(p,'utf8');
s=s.replace('        loading={!hydrated}\n        showSkeleton={showSkeleton}\n      />','        loading={!hydrated}\n        showSkeleton={showSkeleton}\n        continueLabel={anyProgress ? t("home.card.start.continue", { n: guideStep }) : undefined}\n      />');
const start=s.indexOf('        <BigActionCard\n          title={t("home.card.start")}');
if(start>=0){
  const end=s.indexOf('        />', start)+10;
  s=s.slice(0,start)+s.slice(end);
}
s=s.replace('        <BigActionCard title={t("home.card.dua")} icon={HeartHandshake} href={routes.dua} />','        <BigActionCard title={t("home.card.dua")} icon={HeartHandshake} href={routes.dua} className="col-span-2" />');
s=s.replace('        <BigActionCard title={t("home.card.qa")} icon={MessageCircle} href={routes.qa()} />','        <BigActionCard title={t("home.card.qa")} icon={MessageCircle} href={routes.qa()} className="col-span-2" />');
s=s.replace('          emphasis="dark"\n        />','          emphasis="dark"\n          className="col-span-2"\n        />');
fs.writeFileSync(p,s,'utf8');
p='components/home/ProgressSummaryCard.tsx'; s=fs.readFileSync(p,'utf8');
s=s.replace('  showSkeleton?: boolean;\n  className?: string;','  showSkeleton?: boolean;\n  continueLabel?: string;\n  className?: string;');
s=s.replace('  loading = false,\n  showSkeleton = false,\n  className,','  loading = false,\n  showSkeleton = false,\n  continueLabel,\n  className,');
s=s.replace('        <Link\n          href={href}\n          className="mt-5 flex min-h-primary items-center justify-between gap-3 rounded-full bg-gold-soft py-2 ps-5 pe-2 text-label font-semibold text-[var(--c-green-900,#203a31)] transition-transform duration-fast active:scale-[.99]"\n        >\n          <span className="truncate">{none ? t("home.card.start") : t("action.continue")}</span>','        {continueLabel ? <p className="mt-4 text-caption text-[color:rgba(255,250,240,.62)]">{continueLabel}</p> : null}\n        <Link\n          href={href}\n          className="mt-4 flex min-h-primary items-center justify-between gap-3 rounded-full bg-gold-soft py-2 ps-5 pe-2 text-label font-semibold text-[var(--c-green-900,#203a31)] transition-transform duration-fast active:scale-[.99]"\n        >\n          <span className="truncate">{t("home.card.start")}</span>');
fs.writeFileSync(p,s,'utf8');
p='components/guide/GuideScreen.tsx'; s=fs.readFileSync(p,'utf8');
s=s.replace('<AppBar titleKey="guide.title" back backHref={routes.home} subtitle={t("guide.progress", { n: stepsDone.length })} />','<AppBar titleKey="guide.title" back backHref={routes.home} />');
s=s.replace('        maxHeight: "max(16rem, calc(100dvh - var(--guide-chrome)))",\n        minHeight: "min(17.5rem, calc(100dvh - var(--guide-chrome)))",','        maxHeight: "max(14rem, calc(100dvh - var(--guide-chrome) - 2rem))",\n        minHeight: "min(15.5rem, calc(100dvh - var(--guide-chrome) - 2rem))",');
fs.writeFileSync(p,s,'utf8');
