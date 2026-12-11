const fs=require('fs');
for (const p of ['app/(tabs)/page.tsx','components/settings/SettingsScreen.tsx','components/dua/DuaLibrary.tsx','components/dua/SituationChips.tsx','components/home/ProgressSummaryCard.tsx','components/home/BigActionCard.tsx','components/home/OfflineStrip.tsx','components/guide/GuideScreen.tsx','components/guide/StepCard.tsx','components/guide/StepPager.tsx','components/system/AppShell.tsx','components/system/AppBar.tsx','components/system/BottomNav.tsx','components/system/ProgressBar.tsx','components/content/LimitationNotice.tsx','components/counter/CounterScreen.tsx','components/counter/CounterDisplay.tsx','components/counter/CounterTabs.tsx','components/counter/BigCounterButton.tsx','components/dua/DuaCard.tsx','components/learn/LessonCard.tsx','components/places/PlaceCard.tsx','components/content/IllustrationFrame.tsx','components/system/BootLoader.tsx']) {
  const s=fs.readFileSync(p,'utf8');
  const count=(s.match(/[^\x00-\x7F]/g)||[]).length;
  if (count) console.log(p, count);
}
