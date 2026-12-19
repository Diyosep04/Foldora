import { useEffect, useState } from 'react';
import { FolderOpen, X } from 'lucide-react';
import { toast } from 'sonner';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { cn } from '@/lib/utils';
import type { FolderGroup } from '@/types/foldora';

interface GroupModalProps {
  open: boolean;
  group: FolderGroup | null;
  onOpenChange: (open: boolean) => void;
  onPickFolder: () => Promise<string | null>;
  onSave: (group: FolderGroup, isNew: boolean) => void;
}

export function GroupModal({
  open,
  group,
  onOpenChange,
  onPickFolder,
  onSave,
}: GroupModalProps) {
  const [name, setName] = useState('');
  const [extensionsStr, setExtensionsStr] = useState('');
  const [keywordsStr, setKeywordsStr] = useState('');
  const [destinationPath, setDestinationPath] = useState('');
  const [createSubfolder, setCreateSubfolder] = useState(true);

  useEffect(() => {
    if (!open) return;
    setName(group ? group.name : '');
    setExtensionsStr(
      group && Array.isArray(group.extensions) ? group.extensions.join(', ') : ''
    );
    setKeywordsStr(
      group && Array.isArray(group.keywords) ? group.keywords.join(', ') : ''
    );
    setDestinationPath(group ? group.destinationPath || '' : '');
    setCreateSubfolder(group ? group.createSubfolder !== false : true);
  }, [open, group]);

  const handleBrowseDest = async () => {
    const folder = await onPickFolder();
    if (folder) setDestinationPath(folder);
  };

  const handleSubmit = () => {
    const trimmedName = name.trim();
    const extensions = extensionsStr
      .split(/[,;\s]+/)
      .map((s) => s.replace(/^\./, '').trim().toLowerCase())
      .filter(Boolean);
    const keywords = keywordsStr
      .split(/[,;]+/)
      .map((s) => s.trim())
      .filter(Boolean);
    const trimmedDest = destinationPath.trim();

    if (!trimmedName) {
      toast.error('Please enter a folder name.');
      return;
    }

    const isFallbackOther = group?.id === 'cat-other';
    if (!isFallbackOther && extensions.length === 0 && keywords.length === 0) {
      toast.error('Specify at least one file extension or filename keyword.');
      return;
    }

    const savedGroup: FolderGroup = group
      ? {
          ...group,
          name: trimmedName,
          extensions,
          keywords,
          destinationPath: trimmedDest,
          createSubfolder,
        }
      : {
          id: `custom-${Date.now()}`,
          name: trimmedName,
          builtIn: false,
          enabled: true,
          extensions,
          keywords,
          destinationPath: trimmedDest,
          createSubfolder,
        };

    onSave(savedGroup, !group);
  };

  const previewName = name.trim() || 'FolderName';
  const trimmedDest = destinationPath.trim();
  const sep =
    trimmedDest.endsWith('\\') || trimmedDest.endsWith('/') ? '' : '\\';
  const previewPath = !trimmedDest
    ? `<Source Folder>\\${previewName}\\`
    : createSubfolder
      ? `${trimmedDest}${sep}${previewName}\\`
      : `${trimmedDest}\\`;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-[560px]" data-testid="group-modal">
        <DialogHeader>
          <DialogTitle>
            {group ? `Edit "${group.name}"` : 'New Folder Group'}
          </DialogTitle>
          <DialogDescription>
            Define matching file extensions, optional keywords, and destination folder behavior.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-1">
          <div className="space-y-1.5">
            <Label htmlFor="group-name-input">Folder name</Label>
            <Input
              id="group-name-input"
              data-testid="group-name-input"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Spreadsheets, School Work, Invoices"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="group-exts-input">
              File extensions{' '}
              <span className="font-normal text-muted-foreground">
                (comma-separated, leave blank for any extension)
              </span>
            </Label>
            <Input
              id="group-exts-input"
              data-testid="group-exts-input"
              value={extensionsStr}
              onChange={(e) => setExtensionsStr(e.target.value)}
              placeholder="e.g. xlsx, xls, csv, ods"
              className="font-mono text-xs"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="group-keywords-input">
              Filename keywords{' '}
              <span className="font-normal text-muted-foreground">
                (optional — if both extensions &amp; keywords are set, files must match both)
              </span>
            </Label>
            <Input
              id="group-keywords-input"
              data-testid="group-keywords-input"
              value={keywordsStr}
              onChange={(e) => setKeywordsStr(e.target.value)}
              placeholder="e.g. budget, report, homework"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="group-dest-input">
              Destination parent folder{' '}
              <span className="font-normal text-muted-foreground">
                (optional — defaults to source folder)
              </span>
            </Label>
            <div className="flex items-center gap-2">
              <Input
                id="group-dest-input"
                data-testid="group-dest-input"
                value={destinationPath}
                placeholder="Inside source folder (default)"
                readOnly
                className="font-mono text-xs"
              />
              <Button
                type="button"
                variant="secondary"
                onClick={handleBrowseDest}
              >
                <FolderOpen className="size-3.5" />
                Browse
              </Button>
              {destinationPath && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setDestinationPath('')}
                >
                  <X className="size-3.5" />
                  Clear
                </Button>
              )}
            </div>
          </div>

          <label
            className={cn(
              'flex items-center gap-2.5 text-xs font-medium cursor-pointer select-none transition-opacity',
              !trimmedDest && 'opacity-50 cursor-not-allowed'
            )}
          >
            <Checkbox
              checked={createSubfolder}
              disabled={!trimmedDest}
              onCheckedChange={(v) => setCreateSubfolder(Boolean(v))}
            />
            <span>
              Create subfolder with this folder name inside destination (e.g. Documents\Spreadsheets)
            </span>
          </label>

          <div
            data-testid="group-dest-preview"
            className="rounded-lg border border-border bg-muted/45 px-3 py-2.5 text-xs text-muted-foreground"
          >
            {trimmedDest && !createSubfolder
              ? 'Files will be moved directly into: '
              : 'Files will be moved to: '}
            <span className="font-mono font-semibold text-foreground break-all">
              {previewPath}
            </span>
          </div>
        </div>

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
          >
            Cancel
          </Button>
          <Button
            type="button"
            data-testid="btn-save-group"
            onClick={handleSubmit}
          >
            Save Group
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
