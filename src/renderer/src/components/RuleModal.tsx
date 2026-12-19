import { useEffect, useState } from 'react';
import { Plus, X } from 'lucide-react';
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import type {
  ConditionField,
  ConditionOperator,
  CustomRule,
  RuleActionType,
  RuleCondition,
} from '@/types/foldora';

interface RuleModalProps {
  open: boolean;
  rule: CustomRule | null;
  onOpenChange: (open: boolean) => void;
  onSave: (rule: CustomRule) => void;
}

const OPERATORS_BY_FIELD: Record<
  ConditionField,
  Array<{ value: ConditionOperator; label: string }>
> = {
  extension: [
    { value: 'in_list', label: 'is in list' },
    { value: 'equals', label: 'equals' },
    { value: 'not_equals', label: 'does not equal' },
  ],
  name: [
    { value: 'contains', label: 'contains' },
    { value: 'not_contains', label: 'does not contain' },
    { value: 'starts_with', label: 'starts with' },
    { value: 'ends_with', label: 'ends with' },
    { value: 'equals', label: 'equals' },
    { value: 'regex', label: 'matches regex' },
  ],
  sizeKB: [
    { value: 'gt', label: 'greater than' },
    { value: 'lt', label: 'less than' },
    { value: 'gte', label: 'at least' },
    { value: 'lte', label: 'at most' },
  ],
  ageDays: [
    { value: 'gt', label: 'greater than' },
    { value: 'lt', label: 'less than' },
    { value: 'gte', label: 'at least' },
    { value: 'lte', label: 'at most' },
  ],
};

function placeholderForField(field: ConditionField): string {
  if (field === 'extension') return 'e.g. pdf, docx, png';
  if (field === 'name') return 'e.g. invoice|receipt';
  if (field === 'sizeKB') return 'e.g. 10240 (10 MB)';
  return 'e.g. 30';
}

const TOKENS = ['{year}', '{month}', '{day}', '{ext}', '{category}'];

export function RuleModal({ open, rule, onOpenChange, onSave }: RuleModalProps) {
  const [name, setName] = useState('');
  const [matchMode, setMatchMode] = useState<'all' | 'any'>('all');
  const [conditions, setConditions] = useState<RuleCondition[]>([
    { field: 'name', operator: 'contains', value: '' },
  ]);
  const [actionType, setActionType] = useState<RuleActionType>('move_to_subfolder');
  const [actionTarget, setActionTarget] = useState('');

  useEffect(() => {
    if (!open) return;
    setName(rule ? rule.name : '');
    setMatchMode(rule && rule.matchAll === false ? 'any' : 'all');
    setConditions(
      rule && rule.conditions?.length
        ? rule.conditions.map((c) => ({ ...c }))
        : [{ field: 'name', operator: 'contains', value: '' }]
    );
    setActionType(rule?.action?.type || 'move_to_subfolder');
    setActionTarget(rule?.action?.target || '');
  }, [open, rule]);

  const handleFieldChange = (index: number, field: ConditionField) => {
    const validOps = OPERATORS_BY_FIELD[field];
    setConditions((prev) =>
      prev.map((c, idx) =>
        idx === index
          ? {
              ...c,
              field,
              operator: validOps.some((o) => o.value === c.operator)
                ? c.operator
                : validOps[0].value,
            }
          : c
      )
    );
  };

  const handleOperatorChange = (index: number, operator: ConditionOperator) => {
    setConditions((prev) =>
      prev.map((c, idx) => (idx === index ? { ...c, operator } : c))
    );
  };

  const handleValueChange = (index: number, value: string) => {
    setConditions((prev) =>
      prev.map((c, idx) => (idx === index ? { ...c, value } : c))
    );
  };

  const addCondition = () => {
    setConditions((prev) => [
      ...prev,
      { field: 'extension', operator: 'in_list', value: '' },
    ]);
  };

  const removeCondition = (index: number) => {
    setConditions((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handleSubmit = () => {
    const trimmedName = name.trim();
    const validConditions = conditions
      .map((c) => ({ ...c, value: c.value.trim() }))
      .filter((c) => c.value.length > 0);
    const trimmedTarget = actionType === 'ignore' ? '' : actionTarget.trim();

    if (!trimmedName) {
      toast.error('Please enter a rule name.');
      return;
    }
    if (validConditions.length === 0) {
      toast.error('Please add at least one condition with a value.');
      return;
    }
    if (actionType !== 'ignore' && !trimmedTarget) {
      toast.error('Please specify a destination or rename value.');
      return;
    }

    onSave({
      id: rule ? rule.id : `rule-${Date.now()}`,
      name: trimmedName,
      enabled: rule ? rule.enabled : true,
      matchAll: matchMode === 'all',
      conditions: validConditions,
      action: { type: actionType, target: trimmedTarget },
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-[620px]" data-testid="rule-modal">
        <DialogHeader>
          <DialogTitle>{rule ? 'Edit Rule' : 'Create Rule'}</DialogTitle>
          <DialogDescription>
            Rules run top-to-bottom before Smart Sort categories.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-1 max-h-[65vh] overflow-y-auto pr-1">
          <div className="space-y-1.5">
            <Label htmlFor="rule-name-input">Rule name</Label>
            <Input
              id="rule-name-input"
              data-testid="rule-name-input"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Screenshots to Images/Screenshots"
            />
          </div>

          <div className="flex items-center gap-3">
            <Label htmlFor="rule-match-mode" className="shrink-0">
              Match
            </Label>
            <div className="w-[220px]">
              <Select
                value={matchMode}
                onValueChange={(v) => setMatchMode(v as 'all' | 'any')}
              >
                <SelectTrigger id="rule-match-mode" data-testid="rule-match-mode">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">ALL conditions (AND)</SelectItem>
                  <SelectItem value="any">ANY condition (OR)</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label>IF conditions</Label>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                data-testid="btn-add-condition"
                onClick={addCondition}
              >
                <Plus className="size-3" />
                Add Condition
              </Button>
            </div>

            <div className="space-y-2" data-testid="rule-conditions-list">
              {conditions.map((cond, idx) => {
                const ops = OPERATORS_BY_FIELD[cond.field];
                return (
                  <div
                    key={idx}
                    className="grid grid-cols-[125px_135px_1fr_32px] items-center gap-2"
                  >
                    <Select
                      value={cond.field}
                      onValueChange={(v) =>
                        handleFieldChange(idx, v as ConditionField)
                      }
                    >
                      <SelectTrigger className="h-8 text-xs">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="extension">Extension</SelectItem>
                        <SelectItem value="name">File Name</SelectItem>
                        <SelectItem value="sizeKB">Size (KB)</SelectItem>
                        <SelectItem value="ageDays">Age (Days)</SelectItem>
                      </SelectContent>
                    </Select>

                    <Select
                      value={cond.operator}
                      onValueChange={(v) =>
                        handleOperatorChange(idx, v as ConditionOperator)
                      }
                    >
                      <SelectTrigger className="h-8 text-xs">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {ops.map((op) => (
                          <SelectItem key={op.value} value={op.value}>
                            {op.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>

                    <Input
                      data-testid={`cond-value-${idx}`}
                      value={cond.value}
                      onChange={(e) => handleValueChange(idx, e.target.value)}
                      placeholder={placeholderForField(cond.field)}
                      className="h-8 text-xs"
                    />

                    <Button
                      type="button"
                      variant="ghost"
                      size="iconSm"
                      aria-label="Remove condition"
                      disabled={conditions.length === 1}
                      onClick={() => removeCondition(idx)}
                    >
                      <X className="size-3.5" />
                    </Button>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="space-y-2">
            <Label>THEN action</Label>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <Select
                value={actionType}
                onValueChange={(v) => {
                  const next = v as RuleActionType;
                  setActionType(next);
                  if (next === 'ignore') setActionTarget('');
                }}
              >
                <SelectTrigger data-testid="rule-action-type">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="move_to_subfolder">
                    Move to subfolder (inside current folder)
                  </SelectItem>
                  <SelectItem value="move_to_path">
                    Move to absolute folder path
                  </SelectItem>
                  <SelectItem value="rename_prefix">
                    Add filename prefix
                  </SelectItem>
                  <SelectItem value="rename_suffix">
                    Add filename suffix
                  </SelectItem>
                  <SelectItem value="ignore">Ignore / Skip file</SelectItem>
                </SelectContent>
              </Select>

              <Input
                data-testid="rule-action-target"
                disabled={actionType === 'ignore'}
                value={actionTarget}
                onChange={(e) => setActionTarget(e.target.value)}
                placeholder="Finance/{year} or Images/Screenshots"
                className="font-mono text-xs"
              />
            </div>

            {actionType !== 'ignore' && (
              <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                <span className="text-[11px] text-muted-foreground">
                  Insert token:
                </span>
                {TOKENS.map((token) => (
                  <button
                    key={token}
                    type="button"
                    onClick={() =>
                      setActionTarget((prev) =>
                        prev ? `${prev}/${token}` : token
                      )
                    }
                    className="rounded border border-border bg-muted/60 px-1.5 py-0.5 font-mono text-[10.5px] text-foreground/85 transition-colors hover:border-primary/40 hover:bg-muted"
                  >
                    {token}
                  </button>
                ))}
              </div>
            )}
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
            data-testid="btn-save-rule"
            onClick={handleSubmit}
          >
            Save Rule
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
