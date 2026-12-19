import { motion } from 'motion/react';
import {
  Plus,
  ArrowUp,
  ArrowDown,
  Pencil,
  Trash2,
  SlidersHorizontal,
  ArrowRight,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { MagicCard } from '@/components/magicui/magic-card';
import { BlurFade } from '@/components/magicui/blur-fade';
import { DotPattern } from '@/components/magicui/dot-pattern';
import { cn } from '@/lib/utils';
import type { CustomRule, RuleAction, RuleCondition } from '@/types/foldora';

interface RulesViewProps {
  rules: CustomRule[];
  onNewRule: () => void;
  onEditRule: (rule: CustomRule) => void;
  onDeleteRule: (id: string) => void;
  onToggleRule: (id: string, enabled: boolean) => void;
  onMoveRule: (index: number, direction: -1 | 1) => void;
}

const FIELD_NAMES: Record<string, string> = {
  extension: 'Extension',
  name: 'File name',
  sizeKB: 'Size (KB)',
  ageDays: 'Age (days)',
};

const OP_NAMES: Record<string, string> = {
  equals: '=',
  not_equals: '≠',
  contains: 'contains',
  not_contains: 'does not contain',
  starts_with: 'starts with',
  ends_with: 'ends with',
  in_list: 'in',
  regex: 'matches regex',
  gt: '>',
  lt: '<',
  gte: '≥',
  lte: '≤',
};

function describeCondition(c: RuleCondition): string {
  return `${FIELD_NAMES[c.field] || c.field} ${OP_NAMES[c.operator] || c.operator} "${c.value}"`;
}

function describeAction(a: RuleAction): string {
  if (!a) return '';
  if (a.type === 'ignore') return 'Ignore / Skip file';
  if (a.type === 'move_to_subfolder') return `Move to subfolder "${a.target}"`;
  if (a.type === 'move_to_path') return `Move to "${a.target}"`;
  if (a.type === 'rename_prefix') return `Add prefix "${a.target}"`;
  if (a.type === 'rename_suffix') return `Add suffix "${a.target}"`;
  return a.type;
}

export function RulesView({
  rules,
  onNewRule,
  onEditRule,
  onDeleteRule,
  onToggleRule,
  onMoveRule,
}: RulesViewProps) {
  return (
    <div className="flex h-full flex-col gap-4 min-h-0">
      <header className="flex flex-wrap items-start justify-between gap-3 shrink-0">
        <div className="max-w-2xl">
          <h1 className="text-[22px] font-semibold tracking-tight text-foreground">
            Custom Rules
          </h1>
          <p className="mt-0.5 text-[13px] text-muted-foreground">
            IF-THEN rules evaluated top-to-bottom before Smart Sort. Supports dynamic tokens:{' '}
            {['{year}', '{month}', '{day}', '{ext}', '{category}'].map((tok) => (
              <code
                key={tok}
                className="mx-0.5 rounded bg-muted px-1.5 py-0.5 font-mono text-[11px] text-foreground"
              >
                {tok}
              </code>
            ))}
          </p>
        </div>

        <Button data-testid="btn-new-rule" onClick={onNewRule}>
          <Plus className="size-3.5" />
          New Rule
        </Button>
      </header>

      <div className="flex-1 overflow-auto min-h-0 pr-0.5" data-testid="rules-list">
        {rules.length === 0 ? (
          <div className="relative flex h-full min-h-[260px] flex-col items-center justify-center rounded-xl border border-border bg-card px-6 py-12 text-center">
            <DotPattern
              width={22}
              height={22}
              cr={0.9}
              className="opacity-30 [mask-image:radial-gradient(300px_circle_at_center,white,transparent)]"
            />
            <BlurFade className="relative z-10 flex flex-col items-center max-w-md">
              <div className="mb-3 flex size-12 items-center justify-center rounded-2xl border border-border bg-muted/60 text-primary">
                <SlidersHorizontal className="size-5" />
              </div>
              <h2 className="text-sm font-semibold text-foreground">
                No custom rules yet
              </h2>
              <p className="mt-1 text-xs text-muted-foreground leading-relaxed">
                Create IF-THEN automation rules to route invoices, screenshots, or large archives exactly where you want them.
              </p>
              <Button className="mt-4" size="sm" onClick={onNewRule}>
                <Plus className="size-3.5" />
                Create your first rule
              </Button>
            </BlurFade>
          </div>
        ) : (
          <div className="space-y-2.5">
            {rules.map((rule, idx) => {
              const joiner = rule.matchAll === false ? 'OR' : 'AND';
              return (
                <motion.div
                  key={rule.id}
                  layout
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.16, delay: Math.min(idx * 0.03, 0.15) }}
                >
                  <MagicCard
                    className={cn(
                      'p-4 transition-opacity',
                      !rule.enabled && 'opacity-60'
                    )}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-4">
                      <div className="min-w-0 flex-1 space-y-2">
                        <div className="flex items-center gap-2">
                          <span className="inline-flex size-5 items-center justify-center rounded-md bg-muted text-[11px] font-semibold text-muted-foreground tabular-nums">
                            {idx + 1}
                          </span>
                          <h3 className="text-sm font-semibold text-foreground truncate">
                            {rule.name}
                          </h3>
                          {!rule.enabled && <Badge variant="muted">Paused</Badge>}
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5 text-xs">
                          <Badge variant="accent">IF</Badge>
                          {(rule.conditions || []).map((cond, cIdx) => (
                            <span
                              key={`${rule.id}-c-${cIdx}`}
                              className="inline-flex items-center gap-1.5"
                            >
                              {cIdx > 0 && (
                                <span className="text-[10.5px] font-semibold uppercase text-muted-foreground">
                                  {joiner}
                                </span>
                              )}
                              <span className="rounded-md border border-border/80 bg-muted/50 px-2 py-0.5 font-mono text-[11.5px] text-foreground/90">
                                {describeCondition(cond)}
                              </span>
                            </span>
                          ))}

                          <ArrowRight className="size-3.5 text-muted-foreground mx-0.5 shrink-0" />
                          <Badge variant="success">THEN</Badge>
                          <span className="rounded-md border border-border/80 bg-background px-2 py-0.5 font-mono text-[11.5px] text-foreground">
                            {describeAction(rule.action)}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <Button
                              variant="ghost"
                              size="iconSm"
                              aria-label={`Move ${rule.name} up`}
                              disabled={idx === 0}
                              onClick={() => onMoveRule(idx, -1)}
                            >
                              <ArrowUp className="size-3.5" />
                            </Button>
                          </TooltipTrigger>
                          <TooltipContent>Higher priority</TooltipContent>
                        </Tooltip>

                        <Tooltip>
                          <TooltipTrigger asChild>
                            <Button
                              variant="ghost"
                              size="iconSm"
                              aria-label={`Move ${rule.name} down`}
                              disabled={idx === rules.length - 1}
                              onClick={() => onMoveRule(idx, 1)}
                            >
                              <ArrowDown className="size-3.5" />
                            </Button>
                          </TooltipTrigger>
                          <TooltipContent>Lower priority</TooltipContent>
                        </Tooltip>

                        <Switch
                          aria-label={`Toggle ${rule.name}`}
                          checked={rule.enabled}
                          onCheckedChange={(checked) =>
                            onToggleRule(rule.id, checked)
                          }
                          className="mx-1"
                        />

                        <Button
                          variant="secondary"
                          size="sm"
                          data-testid={`btn-edit-rule-${rule.id}`}
                          onClick={() => onEditRule(rule)}
                        >
                          <Pencil className="size-3" />
                          Edit
                        </Button>

                        <Button
                          variant="destructiveGhost"
                          size="iconSm"
                          aria-label={`Delete ${rule.name}`}
                          data-testid={`btn-delete-rule-${rule.id}`}
                          onClick={() => onDeleteRule(rule.id)}
                        >
                          <Trash2 className="size-3.5" />
                        </Button>
                      </div>
                    </div>
                  </MagicCard>
                </motion.div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
