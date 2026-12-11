const fs=require('fs');
let p='app/(tabs)/page.tsx'; let s=fs.readFileSync(p,'utf8');
s=s.replace(`          icon={PlusCircle}
          href={routes.counter()}
          emphasis="dark"
          className="col-span-2 min-h-[7.5rem]"
        />

        <BigActionCard title={t("home.card.dua")} icon={HeartHandshake} href={routes.dua} className="col-span-2 min-h-[7.5rem]" />
        <BigActionCard title={t("home.card.qa")} icon={MessageCircle} href={routes.qa()} className="col-span-2" />
        <BigActionCard title={t("home.card.lessons")} icon={BookOpen} href={routes.learn} emphasis="wide" />
        <BigActionCard title={t("home.card.places")} icon={MapPin} href={routes.places} emphasis="wide-alt" />`, `          icon={PlusCircle}
          href={routes.counter()}
          emphasis="dark"
          className="col-span-2 min-h-[7rem]"
        />
        <BigActionCard title={t("home.card.lessons")} icon={BookOpen} href={routes.learn} emphasis="wide" />
        <BigActionCard title={t("home.card.places")} icon={MapPin} href={routes.places} emphasis="wide-alt" />
        <BigActionCard title={t("home.card.dua")} icon={HeartHandshake} href={routes.dua} />
        <BigActionCard title={t("home.card.qa")} icon={MessageCircle} href={routes.qa()} />`);
fs.writeFileSync(p,s,'utf8');
