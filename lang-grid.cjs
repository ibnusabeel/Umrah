const fs=require('fs');
let p='components/settings/SettingsScreen.tsx'; let s=fs.readFileSync(p,'utf8');
s=s.replace('className="mt-1 w-full justify-between px-2"','className="mt-1 w-full"');
s=s.replace('<LanguageSwitch value={lang} onChange={changeLanguage} label={t("lang.label")} className="mt-1 w-full" />','<div className="grid grid-cols-3 gap-2"><LanguageSwitch value={lang} onChange={changeLanguage} label={t("lang.label")} className="contents" /></div>');
fs.writeFileSync(p,s,'utf8');
