# Foldora — UI/UX Pro Max Design System (`MASTER.md`)

> Single source of truth for Foldora's visual language, color tokens, typography, motion choreography, component standards, and accessibility rules. Built on **shadcn/ui** (Radix UI + Tailwind CSS v4), **Motion** (`motion/react`), and **Magic UI**.

---

## 1. Aesthetic Direction & Product Identity

- **Archetype**: Precision Desktop Utility ("Swiss Tactile + Ambient Magic")
- **Character**: Calm, ultra-legible, instantaneous, trustworthy. File organization touches users' real files — every surface must project **clarity, safety, and dry-run transparency**.
- **Signature Details**:
  - Hairline borders (`1px solid var(--border)`) and layered neutral surfaces rather than heavy drop shadows.
  - Warm Alabaster light mode (`#F8F7F4`) paired with Obsidian Studio dark mode (`#090A0F`).
  - Subtle **Magic UI** ambient polish: radial spotlight hover (`MagicCard`), animated beam border when files are staged or dragged (`BorderBeam`), spring-animated counters (`NumberTicker`), architectural dot grid in drop zones (`DotPattern`), and tactile shimmer CTA (`ShimmerButton`).
  - **Zero emoji or AI-slop icons** — never use `Sparkles`, `Wand2`, `Brain`, `Bot`, or cloud-upload icons in a local file utility. Use literal, functional `lucide-react` 16px–18px file/folder icons only (`FolderOutput`, `FolderSearch`, `FolderInput`, `Eye`, `RotateCcw`, etc.).

---

## 2. Color System (Semantic Tokens)

### Light Mode ("Warm Alabaster")
| Token | Value | Usage |
| :--- | :--- | :--- |
| `--background` | `#F8F7F4` | Main workspace canvas |
| `--foreground` | `#12141A` | Primary headings and body ink |
| `--card` | `#FFFFFF` | Elevated panels, tables, dialogs |
| `--sidebar` | `#F2F0EB` | Navigation rail |
| `--muted` | `#ECEAE3` | Secondary chips, table headers, hover fills |
| `--muted-foreground` | `#5F6673` | Captions, file paths, metadata |
| `--border` | `#E4E1D8` | Hairline dividers and input strokes |
| `--primary` | `#4F46E5` | Primary actions, active accents (Indigo 600) |
| `--primary-foreground` | `#FFFFFF` | Text on primary fill |
| `--destructive` | `#E11D48` | Delete / clear actions (Rose 600) |
| `--success` | `#059669` | Safe moves, active Auto-Watch (Emerald 600) |
| `--warning` | `#D97706` | Collision rename badges (Amber 600) |

### Dark Mode ("Obsidian Studio")
| Token | Value | Usage |
| :--- | :--- | :--- |
| `--background` | `#090A0F` | Deep obsidian canvas |
| `--foreground` | `#F4F5F8` | Crisp off-white text |
| `--card` | `#11131B` | Elevated panels and tables |
| `--sidebar` | `#0D0F16` | Navigation rail |
| `--muted` | `#1A1D28` | Chips, subtle hover fills |
| `--muted-foreground` | `#949BA8` | Metadata and paths |
| `--border` | `#232736` | Hairline borders |
| `--primary` | `#6366F1` | Luminous indigo accent (Indigo 500) |
| `--primary-foreground` | `#FFFFFF` | Text on primary fill |
| `--destructive` | `#F43F5E` | Delete / clear actions (Rose 500) |
| `--success` | `#10B981` | Safe moves, active Auto-Watch (Emerald 500) |
| `--warning` | `#F59E0B` | Collision rename badges (Amber 500) |

---

## 3. Typography & Scale

- **UI Sans**: `"Plus Jakarta Sans", "Inter", "Segoe UI Variable", "Segoe UI", system-ui, -apple-system, sans-serif`
- **Code / Paths**: `"JetBrains Mono", "Cascadia Mono", "Consolas", ui-monospace, monospace`
- **Numeric Figures**: `font-variant-numeric: tabular-nums` on all counters, file sizes, timestamps, and badges so numbers never jitter when animating.

| Role | Size | Weight | Tracking |
| :--- | :--- | :--- | :--- |
| View Heading (`h1`) | `22px` (`1.375rem`) | `650` / Semibold | `-0.025em` |
| Section Heading (`h2`) | `15px` (`0.9375rem`) | `600` | `-0.015em` |
| Body / Table Cell | `13.5px` | `450` / `500` | `0` |
| Micro Label / Eyebrow | `11px` | `600` (uppercase) | `+0.06em` |
| Monospace Path | `12.5px` | `450` | `0` |

---

## 4. Layout & Spatial Rhythm

- **App Shell**: Fixed `248px` left sidebar + fluid main workspace (`min-width: 920px`, `min-height: 620px`).
- **Workspace Padding**: `24px 28px` with `16px` vertical rhythm between primary blocks.
- **Radius Hierarchy**:
  - Panels / Cards / Dialogs: `14px` (`rounded-xl`)
  - Inputs / Buttons / Nav Pills: `9px` (`rounded-lg`)
  - Badges / Chips: `9999px` (`rounded-full`) or `6px` (`rounded-md`)
- **Density**: Desktop-first compact controls (`h-9` inputs and buttons, `py-2.5` table rows) so users see maximum dry-run preview context without scrolling excessively.

---

## 5. Motion Choreography (`motion/react`)

- Wrapped globally in `<MotionConfig reducedMotion="user">`.
- **Sidebar Indicator**: Shared `layoutId="sidebar-active-pill"` spring (`stiffness: 420, damping: 34`).
- **View Switch**: `AnimatePresence mode="wait"`, `160ms` opacity + `6px` Y glide — snappy, never sluggish.
- **Dialogs**: Scale `0.97 → 1`, opacity `0 → 1`, `180ms` ease-out.
- **Data Rows & Feed Items**: Subtle staggered entrance (`18ms` step, capped at `180ms` total) so large folders remain instantaneous.
- **History Accordions**: Smooth height + opacity reveal.

---

## 6. Component & Accessibility Checklist

- All interactive controls use **Radix UI** primitives (`Dialog`, `Select`, `Checkbox`, `Switch`, `Tooltip`, `ScrollArea`) via `src/renderer/src/components/ui/`.
- Every icon-only button carries an accessible `aria-label` and `Tooltip`.
- Keyboard navigation: `Tab` focus rings (`focus-visible:ring-2 ring-ring`), `Escape` dismisses modals, `Enter` confirms forms.
- Destructive actions visually differentiated (`destructive` / rose ghost variants).
- Minimum contrast ratio `>= 4.5:1` for body text and `>= 3:1` for interactive borders in both themes.
