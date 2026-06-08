import { Link } from 'react-router-dom';
import { ArrowLeft, Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface PageHeaderProps {
  title: string;
  description?: string;
  backTo?: string;
  backLabel?: string;
  action?: {
    label: string;
    to?: string;
    onClick?: () => void;
    icon?: React.ComponentType<{ className?: string }>;
  };
  meta?: React.ReactNode;
}

export function PageHeader({ title, description, backTo, backLabel = 'Back', action, meta }: PageHeaderProps) {
  const Icon = action?.icon ?? Plus;
  return (
    <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div className="space-y-1 min-w-0">
        {backTo && (
          <Button variant="ghost" size="sm" asChild className="-ml-2 text-muted-foreground">
            <Link to={backTo}><ArrowLeft /> {backLabel}</Link>
          </Button>
        )}
        <h2 className="text-2xl font-semibold tracking-tight truncate">{title}</h2>
        {description && <p className="text-sm text-muted-foreground">{description}</p>}
        {meta && <div className="pt-1">{meta}</div>}
      </div>
      {action && (
        action.to ? (
          <Button asChild>
            <Link to={action.to}>
              <Icon className="h-4 w-4" /> {action.label}
            </Link>
          </Button>
        ) : (
          <Button onClick={action.onClick}>
            <Icon className="h-4 w-4" /> {action.label}
          </Button>
        )
      )}
    </header>
  );
}
