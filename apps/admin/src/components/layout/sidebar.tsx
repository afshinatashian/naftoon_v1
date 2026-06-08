import { NavLink } from 'react-router-dom';
import { Droplet } from 'lucide-react';
import { NAV_ITEMS, GROUP_LABELS, type NavItem } from '@/lib/nav';
import { cn } from '@/lib/utils';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Badge } from '@/components/ui/badge';

function groupItems(items: NavItem[]) {
  const groups: Record<string, NavItem[]> = {};
  items.forEach((item) => {
    if (!groups[item.group]) groups[item.group] = [];
    groups[item.group].push(item);
  });
  return groups;
}

export function Sidebar() {
  const grouped = groupItems(NAV_ITEMS);
  const groupKeys = Object.keys(grouped) as (keyof typeof GROUP_LABELS)[];

  return (
    <aside className="hidden lg:flex h-screen w-64 shrink-0 flex-col border-r border-sidebar-border bg-sidebar text-sidebar-foreground">
      <div className="flex h-16 items-center gap-2.5 px-6 border-b border-sidebar-border">
        <div className="flex h-8 w-8 items-center justify-center rounded-md bg-primary text-primary-foreground shadow-soft">
          <Droplet className="h-4 w-4" />
        </div>
        <div className="flex flex-col">
          <span className="text-sm font-semibold leading-tight text-white">Naftoon</span>
          <span className="text-[10px] uppercase tracking-wider text-sidebar-foreground/70">Admin</span>
        </div>
      </div>

      <ScrollArea className="flex-1 px-3 py-4">
        <nav className="space-y-6">
          {groupKeys.map((g) => (
            <div key={g}>
              <div className="px-3 mb-2 text-[10px] font-semibold uppercase tracking-wider text-sidebar-foreground/50">
                {GROUP_LABELS[g]}
              </div>
              <ul className="space-y-0.5">
                {grouped[g].map((item) => {
                  const Icon = item.icon;
                  return (
                    <li key={item.to}>
                      <NavLink
                        to={item.to}
                        end={item.to === '/'}
                        className={({ isActive }) =>
                          cn(
                            'group flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors',
                            isActive
                              ? 'bg-sidebar-accent text-sidebar-accent-foreground'
                              : 'text-sidebar-foreground hover:bg-sidebar-accent/60 hover:text-sidebar-accent-foreground',
                          )
                        }
                      >
                        <Icon className="h-4 w-4 shrink-0" />
                        <span className="flex-1 truncate">{item.label}</span>
                        {!item.ready && (
                          <Badge variant="outline" className="border-sidebar-border/50 bg-transparent px-1.5 py-0 text-[9px] font-medium text-sidebar-foreground/60">
                            soon
                          </Badge>
                        )}
                      </NavLink>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </nav>
      </ScrollArea>

      <div className="border-t border-sidebar-border px-4 py-3">
        <p className="text-[10px] text-sidebar-foreground/50">
          v1.0.0 · {new Date().getFullYear()}
        </p>
      </div>
    </aside>
  );
}
