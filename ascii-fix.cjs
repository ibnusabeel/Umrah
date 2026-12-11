const fs=require('fs');
for (const p of ['app/(tabs)/page.tsx','components/dua/DuaLibrary.tsx','components/dua/SituationChips.tsx','components/home/BigActionCard.tsx','components/home/OfflineStrip.tsx','components/guide/GuideScreen.tsx','components/guide/StepCard.tsx','components/guide/StepPager.tsx','components/system/AppShell.tsx','components/system/AppBar.tsx','components/system/BottomNav.tsx','components/system/ProgressBar.tsx','components/content/LimitationNotice.tsx','components/counter/CounterScreen.tsx','components/counter/CounterDisplay.tsx','components/counter/CounterTabs.tsx','components/counter/BigCounterButton.tsx','components/dua/DuaCard.tsx','components/learn/LessonCard.tsx','components/places/PlaceCard.tsx','components/content/IllustrationFrame.tsx','components/system/BootLoader.tsx']) {
  let s=fs.readFileSync(p,'utf8');
  const before=(s.match(/[^\x00-\x7F]/g)||[]).length;
  s=s.replace(/—/g,'-').replace(/–/g,'-').replace(/’/g,"'").replace(/“/g,'"').replace(/”/g,'"').replace(/›/g,'>').replace(/‹/g,'<').replace(/…/g,'...').replace(/·/g,'-');
  fs.writeFileSync(p,s,'utf8');
  const after=(s.match(/[^\x00-\x7F]/g)||[]).length;
  if(before!==after) console.log(p,before,'->',after);
}
