import { useCallback, useEffect, useRef, useState } from 'react';
import { Upload, X, Loader2, Image as ImageIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { uploadImage, type MediaAsset } from '@/lib/media';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';

interface FeaturedImageInputProps {
  value?: number | null;
  initialUrl?: string | null;
  onChange: (mediaId: number | null, url?: string | null) => void;
}

export function FeaturedImageInput({ value, initialUrl, onChange }: FeaturedImageInputProps) {
  const [preview, setPreview] = useState<string | null>(initialUrl ?? null);
  const [uploading, setUploading] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  // Re-sync preview when initialUrl changes (e.g. data loads after mount,
  // or parent resets after a successful save).
  useEffect(() => {
    setPreview(initialUrl ?? null);
  }, [initialUrl]);

  const handleFile = useCallback(
    async (file: File) => {
      setUploading(true);
      try {
        const asset: MediaAsset = await uploadImage(file, { folder: 'articles' });
        setPreview(asset.url);
        onChange(asset.id, asset.url);
        toast.success('Image uploaded');
      } catch (e) {
        toast.error(e instanceof Error ? e.message : 'Upload failed');
      } finally {
        setUploading(false);
      }
    },
    [onChange],
  );

  const onDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files?.[0];
    if (file) handleFile(file);
  };

  return (
    <div className="space-y-3">
      {preview ? (
        <div className="relative group rounded-lg overflow-hidden border border-border bg-muted">
          <img src={preview} alt="Featured" className="w-full h-48 object-cover" />
          <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
            <Button type="button" size="sm" variant="secondary" onClick={() => inputRef.current?.click()} disabled={uploading}>
              {uploading ? <Loader2 className="animate-spin h-4 w-4" /> : <Upload className="h-4 w-4" />}
              {uploading ? 'Uploading…' : 'Replace'}
            </Button>
            <Button
              type="button"
              size="sm"
              variant="destructive"
              onClick={() => {
                setPreview(null);
                onChange(null, null);
              }}
            >
              <X className="h-4 w-4" /> Remove
            </Button>
          </div>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          onDragOver={(e) => {
            e.preventDefault();
            setDragOver(true);
          }}
          onDragLeave={() => setDragOver(false)}
          onDrop={onDrop}
          className={cn(
            'flex flex-col items-center justify-center w-full h-48 rounded-lg border-2 border-dashed transition-colors',
            'text-muted-foreground hover:border-primary/50 hover:text-foreground',
            dragOver ? 'border-primary bg-primary/5' : 'border-border bg-muted/30',
          )}
        >
          {uploading ? (
            <Loader2 className="h-6 w-6 animate-spin" />
          ) : (
            <>
              <ImageIcon className="h-6 w-6 mb-2" />
              <span className="text-sm font-medium">Drop an image or click to upload</span>
              <span className="text-xs mt-1">PNG, JPG, WebP · up to 10MB</span>
            </>
          )}
        </button>
      )}

      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) handleFile(f);
          e.target.value = '';
        }}
      />
      <input type="hidden" value={value ?? ''} readOnly />
    </div>
  );
}
