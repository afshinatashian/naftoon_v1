import { Link } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface SaveBarProps {
  cancelTo?: string;
  cancelLabel?: string;
  saveLabel?: string;
  onSave?: () => void;
  saving?: boolean;
  disabled?: boolean;
  status?: React.ReactNode;
  extra?: React.ReactNode;
}

export function SaveBar({ cancelTo, cancelLabel = 'Cancel', saveLabel = 'Save', onSave, saving, disabled, status, extra }: SaveBarProps) {
  return (
    <div className="fixed bottom-0 left-0 right-0 lg:left-64 border-t border-border bg-card/95 backdrop-blur z-30">
      <div className="mx-auto max-w-7xl flex items-center justify-between px-4 md:px-6 lg:px-8 py-3">
        <div className="text-sm text-muted-foreground flex items-center gap-3">
          {status}
        </div>
        <div className="flex items-center gap-2">
          {extra}
          {cancelTo && (
            <Button variant="outline" asChild>
              <Link to={cancelTo}>{cancelLabel}</Link>
            </Button>
          )}
          {onSave && (
            <Button onClick={onSave} disabled={saving || disabled}>
              {saving && <Loader2 className="h-4 w-4 animate-spin" />}
              {saving ? 'Saving…' : saveLabel}
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
