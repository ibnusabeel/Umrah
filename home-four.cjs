const fs=require('fs');
let p='components/home/ProgressSummaryCard.tsx'; let s=fs.readFileSync(p,'utf8');
const start = s.indexOf('        {continueLabel ?');
const endMarker = '        </Link>';
const end = s.indexOf(endMarker, start);
if (start >= 0 && end >= 0) {
  s = s.slice(0, start) + s.slice(end + endMarker.length);
}
s = s.replace('  continueLabel?: string;\n', '');
s = s.replace('  continueLabel,\n', '');
s = s.replace('import { ArrowRight } from "lucide-react";\n', '');
s = s.replace('import Link from "next/link";\n', '');
s = s.replace('  href: string;\n', '  href?: string;\n');
fs.writeFileSync(p,s,'utf8');
p='app/(tabs)/page.tsx'; s=fs.readFileSync(p,'utf8');
s=s.replace('        continueLabel={anyProgress ? t("home.card.start.continue", { n: guideStep }) : undefined}\n','');
s=s.replace(`      <div className="grid grid-cols-2 gap-3">
        <BigActionCard
          title={t("home.card.counter")}
          subtitle={
            !hydrated
              ? showSkeleton
                ? <Skeleton lines={1} />
                : undefined
              : counterSubtitle
          }
          icon={PlusCircle}
          href={routes.counter()}
          emphasis="dark"
          className="col-span-2 min-h-[7rem]"
        />
        <BigActionCard title={t("home.card.lessons")} icon={BookOpen} href={routes.learn} emphasis="wide" />
        <BigActionCard title={t("home.card.places")} icon={MapPin} href={routes.places} emphasis="wide-alt" />
        <BigActionCard title={t("home.card.dua")} icon={HeartHandshake} href={routes.dua} />
        <BigActionCard title={t("home.card.qa")} icon={MessageCircle} href={routes.qa()} />
      </div>`, `      <div className="grid grid-cols-2 gap-3">
        <BigActionCard
          title={t("home.card.start")}
          subtitle={anyProgress ? t("home.card.start.continue", { n: guideStep }) : undefined}
          icon={Sparkles}
          href={guideHref}
          emphasis="hero"
        />
        <BigActionCard
          title={t("home.card.counter")}
          subtitle={
            !hydrated
              ? showSkeleton
                ? <Skeleton lines={1} />
                : undefined
              : counterSubtitle
          }
          icon={PlusCircle}
          href={routes.counter()}
          emphasis="dark"
        />
        <BigActionCard title={t("home.card.dua")} icon={HeartHandshake} href={routes.dua} />
        <BigActionCard title={t("home.card.qa")} icon={MessageCircle} href={routes.qa()} />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <BigActionCard title={t("home.card.lessons")} icon={BookOpen} href={routes.learn} emphasis="wide" />
        <BigActionCard title={t("home.card.places")} icon={MapPin} href={routes.places} emphasis="wide-alt" />
      </div>`);
fs.writeFileSync(p,s,'utf8');
