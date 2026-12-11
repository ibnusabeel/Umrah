const fs=require('fs');
let p='components/home/LanguageSwitch.tsx'; let s=fs.readFileSync(p,'utf8');
s=s.replace('className={cn("inline-flex h-11 items-center rounded-full border border-line bg-surface/70 p-0.5", className)}','className={cn("inline-flex h-11 items-center rounded-full border border-line bg-surface/70 p-0.5", className)}');
s=s.replace('              "grid h-10 min-w-10 place-items-center rounded-full px-2 font-ui text-caption transition-colors duration-fast",','              className === "contents" ? "grid min-h-touch place-items-center rounded-full border px-3 font-ui text-bodysm transition-colors duration-fast" : "grid h-10 min-w-10 place-items-center rounded-full px-2 font-ui text-caption transition-colors duration-fast",');
s=s.replace('              active ? "bg-primary font-semibold text-primary-foreground" : "text-text-muted hover:text-text",','              active ? "bg-primary font-semibold text-primary-foreground" : "border-line bg-surface/60 text-text-muted hover:text-text",');
fs.writeFileSync(p,s,'utf8');
