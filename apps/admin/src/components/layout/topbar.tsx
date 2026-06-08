import { useLocation } from 'react-router-dom';
import { Search } from 'lucide-react';
import { UserMenu } from './user-menu';
import { NAV_ITEMS } from '@/lib/nav';

function currentTitle(pathname: string): string {
  if (pathname === '/' || pathname === '') return 'Dashboard';
  const match = NAV_ITEMS.find((n) => n.to !== '/' && pathname.startsWith(n.to));
  return match?.label ?? '';
}

export function Topbar() {
  const location = useLocation();
  const title = currentTitle(location.pathname);

  return (
    <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center gap-4 border-b border-border bg-background/80 px-4 backdrop-blur-md md:px-6">
      <div className="flex-1 min-w-0">
        <h1 className="text-base font-semibold truncate">{title}</h1>
      </div>

      <div className="hidden md:flex items-center gap-2 rounded-md border border-input bg-secondary/50 px-3 py-1.5 text-sm text-muted-foreground w-72">
        <Search className="h-4 w-4" />
        <span className="text-xs">Search…</span>
        <kbd className="ml-auto pointer-events-none inline-flex h-5 select-none items-center gap-1 rounded border bg-muted px-1.5 font-mono text-[10px] font-medium text-muted-foreground">
          ⌘K
        </kbd>
      </div>

      <UserMenu />
    </header>
  );
}
