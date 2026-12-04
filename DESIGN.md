---
name: Fútbol Élite AQP
description: Academia de fútbol en Arequipa. El sitio se viste con la camiseta del club.
colors:
  elite: "#163a75"
  elite-700: "#102d5e"
  noche: "#0b1e44"
  rojo: "#d4243a"
  rojo-700: "#b01c30"
  malla: "#eaeff6"
  malla-200: "#d7dfec"
  tinta: "#0e1a33"
  niebla: "#4f5f7d"
  cielo: "#bfcde6"
  cesped: "#1d7f47"
  ambar: "#a35a00"
  blanco: "#ffffff"
typography:
  display:
    fontFamily: "Alfa Slab One, Rockwell, Roboto Slab, serif"
    fontSize: "clamp(2.7rem, 8.4vw, 5.6rem)"
    fontWeight: 400
    lineHeight: 0.98
    letterSpacing: "-0.01em"
  headline:
    fontFamily: "Alfa Slab One, Rockwell, Roboto Slab, serif"
    fontSize: "clamp(2rem, 4.4vw, 3rem)"
    fontWeight: 400
    lineHeight: 1.04
  body:
    fontFamily: "Barlow, system-ui, sans-serif"
    fontSize: "1.0625rem"
    fontWeight: 400
    lineHeight: 1.6
  label:
    fontFamily: "Barlow Semi Condensed, Barlow, system-ui, sans-serif"
    fontSize: "1rem"
    fontWeight: 600
    lineHeight: 1.2
rounded:
  boton: "6px"
  panel: "14px"
components:
  button-primary:
    backgroundColor: "{colors.rojo}"
    textColor: "{colors.blanco}"
    typography: "{typography.label}"
    rounded: "{rounded.boton}"
    height: "48px"
  button-primary-hover:
    backgroundColor: "{colors.rojo-700}"
  button-secondary:
    backgroundColor: "{colors.elite}"
    textColor: "{colors.blanco}"
    rounded: "{rounded.boton}"
  button-outline:
    backgroundColor: "transparent"
    textColor: "{colors.elite}"
    rounded: "{rounded.boton}"
  button-whatsapp:
    backgroundColor: "{colors.cesped}"
    textColor: "{colors.blanco}"
    rounded: "{rounded.boton}"
  input:
    backgroundColor: "{colors.blanco}"
    textColor: "{colors.tinta}"
    rounded: "{rounded.boton}"
    height: "48px"
  card:
    backgroundColor: "{colors.blanco}"
    rounded: "{rounded.panel}"
  card-header:
    backgroundColor: "{colors.elite}"
    textColor: "{colors.blanco}"
---

# Design System: Fútbol Élite AQP

## Overview

**Creative North Star: "La camiseta"**

The site is dressed in the club's kit. The navy of the shirt is the main surface, the red of the crest's bars is the only accent that asks for action, and the jersey's dotted mesh (`.tela`) gives navy surfaces their texture. Headlines use a heavy slab that echoes the crest's lettering and the numbers on a shirt back. The tone is that of a neighbourhood club that takes its training seriously: direct, warm, and in Peruvian Spanish.

Public pages (Persuade) commit fully to the kit: full navy bands, big slab headlines, the red band under the key word, real training photos. The parents' account and the staff panel (Operate) keep the same materials with restraint: white or mesh-grey surfaces, navy only on card headers and the main summary, and red reserved for the main action.

**Key Characteristics:**
- Navy with mesh texture, red as the only accent, white as the "away kit".
- Alfa Slab One for headlines and "dorsal" numbers (ages, amounts, counters).
- Barlow for reading; Barlow Semi Condensed for buttons, tabs and labels, like the printing on a kit.
- Signature: the crest's four red bars, rising, and outlined dorsal numbers in Categorías.

## Colors

- **Navy Élite** (`elite`): primary surface on public pages, card headers, secondary buttons, links.
- **Night** (`noche`): darkest band (footer, `.tela-noche`).
- **Crest Red** (`rojo`): main action ("Agenda tu clase gratis", "Pagar mensualidad"), the headline band, the signature bars. Never use it for long text or large areas outside the hero band.
- **Mesh** (`malla`, `malla-200`): app backgrounds, dividers, soft borders.
- **Ink** (`tinta`) and **Mist** (`niebla`): body text and secondary text. Mist keeps 4.5:1 contrast on white and on mesh.
- **Sky** (`cielo`): secondary text on navy.
- **Pitch Green** (`cesped`): WhatsApp and the "Al día" / "Aprobado" states only.
- **Amber** (`ambar`): "Por vencer" / "En revisión" states and referential-data notices.

State chips use pale backgrounds with dark text of the same hue (see `ESTADO_ALUMNO` and `ESTADO_PAGO` in `src/lib/tipos.ts`).

## Typography

- **Display**: Alfa Slab One. The hero runs 3 lines at `clamp(2.7rem, 8.4vw, 5.6rem)`, with the last line on a red band.
- **Headline**: Alfa Slab One for section and screen titles, sized with `clamp`. Always `text-wrap: balance`.
- **Body**: Barlow 1.0625rem / 1.6. Paragraphs use `text-wrap: pretty`; line length stays at or below 36rem on public pages.
- **Label/UI**: Barlow Semi Condensed 600 for buttons, tabs, field labels and chips.
- Numbers (amounts, classes, codes) use `tabular-nums` (`.tabular`).

## Layout

- Container: `max-w-6xl` for the parents' account and `max-w-7xl` for the header, public pages and the panel. Side margins are `px-4 sm:px-6 lg:px-8`.
- Mobile first. "Así entrenamos" uses horizontal scroll-snap on mobile and a 4-column grid on desktop. Categorías is a single column on mobile.
- The sticky header is 68px on mobile and 76px on desktop; `scroll-padding-top: 5.5rem` keeps anchor targets clear of it.
- The mobile sticky CTA appears only when no `[data-agendar]` button is visible.

## Elevation & Depth

Mostly flat with tonal layers (white over mesh). Two shadows:
- `--shadow-suave`: cards and panels.
- `--shadow-tela`: elements raised over navy (hero photo, red buttons).

No glassmorphism and no gradients as decoration.

## Shapes

- `rounded.boton` (6px): buttons, inputs, chips. Square like a kit badge.
- `rounded.panel` (14px): cards and panels.
- Photos use the panel radius. The four red bars are rectangles with no rounding.

## Components

- **Buttons** (`.boton` with `-rojo`, `-azul`, `-linea`, `-verde`, `-chico`): minimum height 48px (44px for `-chico`), visible focus ring, `:disabled` at 50% opacity.
- **Inputs** (`.entrada`): 48px tall, 1px `malla-200` border, navy focus ring; label above the field, error in red below it.
- **Student card**: navy `.tela` header with name and state chip; 3 data cells (classes, expiry, matrícula); actions below.
- **Carnet**: the jersey itself. Navy, dorsal number, QR on white, code `FE-XXXXXXXX`.
- **Panel tabs**: ARIA tabs with arrow-key navigation and a red underline on the active tab.
- **Notices** (`Aviso`): info, success, warning and error, with an icon and pale background.

## Do's and Don'ts

- **Do** use real academy photos. They are provisional crops until the originals arrive.
- **Do** mark prices and data that are not confirmed as "referencial".
- **Do** respect `prefers-reduced-motion`: animations run only under `no-preference`.
- **Don't** add new accent colours. Red is the only call to action.
- **Don't** use the slab for paragraphs or for form text.
- **Don't** insert user text as HTML.
- **Don't** use generic icon sets or decorative emoji. The icons are drawn in `src/components/iconos.tsx`.
