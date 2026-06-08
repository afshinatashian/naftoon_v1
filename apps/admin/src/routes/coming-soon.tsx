import { useLocation } from 'react-router-dom';
import { Hammer } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { NAV_ITEMS } from '@/lib/nav';

export function ComingSoonRoute() {
  const location = useLocation();
  const item = NAV_ITEMS.find((n) => n.to !== '/' && location.pathname.startsWith(n.to));
  const label = item?.label ?? 'This module';

  return (
    <div className="space-y-6 animate-fade-in">
      <header className="space-y-1">
        <div className="flex items-center gap-2">
          <h2 className="text-2xl font-semibold tracking-tight">{label}</h2>
          <Badge variant="outline">In design</Badge>
        </div>
        <p className="text-sm text-muted-foreground">
          We're rebuilding this module with the new design system. It will be available shortly.
        </p>
      </header>

      <Card className="border-dashed">
        <CardContent className="flex flex-col items-center justify-center py-16 text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-full bg-muted text-muted-foreground mb-4">
            <Hammer className="h-6 w-6" />
          </div>
          <h3 className="text-base font-semibold">Coming in the next release</h3>
          <p className="text-sm text-muted-foreground mt-2 max-w-md">
            The {label.toLowerCase()} experience is being rebuilt with rich editing, better tables,
            inline validation, and bulk actions. Sit tight — it's worth the wait.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
