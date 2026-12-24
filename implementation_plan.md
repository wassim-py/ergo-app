# Implementation Plan: Bilingual Ergonomic School Furniture & 3D CAD Platform (V1 + V2)

## Goal Description

Build a production-ready, bilingual (**English LTR / Arabic RTL**), offline-capable full-stack web application in `c:\Users\wassi\OneDrive\Bureau\CHAMAIL-APPLICATION` implementing the entire deduplicated V1 + V2 specification from [organized_requirements.md](file:///C:/Users/wassi/.gemini/antigravity/brain/e923e65c-7913-489a-8ec8-1a0d5039050f/organized_requirements.md).

The platform unifies student anthropometric data capture, statistical distribution analytics, a 12-equation ISO 5970 / EN 1729 ergonomic rule engine, `S / M / L` and inclusive special-needs sizing, an interactive React Three Fiber 3D furniture & seated posture simulator, 2D AutoCAD `.dxf` and `.pdf` dossier generation, a 58-Wilaya Education Directorate map & `DZD` ROI calculator, and a post-deployment QR comfort feedback loop—anchored by a distinct **"Warm Parametric Atelier"** visual system from which the permanent brand identity can grow.

---

## User Review Required

> [!IMPORTANT]
> Please review these four key architectural and product decisions before clicking **Proceed** so implementation starts cleanly with zero surprises:
>
> 1. **React `18.3.1` + Next.js `14.2.x` Pinning for 3D WebGL Stability**: React Three Fiber (`@react-three/fiber@^8.17`) and `@react-three/drei@^9.114` are pinned to React 18 to guarantee trouble-free 3D rendering, OrbitControls, and client hydration on Windows.
> 2. **Single-Source White-Label Brand Config (`src/config/brand.ts`)**: Because the final brand name will be decided later, all titles, monogram marks, PDF headers, QR certificate stamps, and DXF title blocks read from `src/config/brand.ts` (pre-configured with a clean working atelier identity, `"ErgoAtelier | مرسم الأرغونوميا"`). Updating that one file rebrands the entire application.
> 3. **Reference-Calibrated Camera Measurement Tool**: Rather than relying on an uncalibrated webcam guess or external paid API, the Camera/Photo Assistant uses a known physical scale reference (an A4 sheet `297 mm` or wall height marker) with pose/caliper points in the browser so measurements work offline and stay scientifically verifiable.
> 4. **Pre-Seeded Algerian Multi-Wilaya Dataset**: On first setup, Prisma seeds 3 demo role accounts (`Engineer`, `Directorate`, `Factory`), realistic Algerian student cohorts across Primary, Middle, and Secondary stages (Jijel, Sétif, Algiers, Oran, Constantine, Ouargla), baseline 58-Wilaya statistics, sample certificates, QR chair assets, and 90-day comfort survey responses so every screen is immediately rich and testable.

---

## Brand Foundation & Design System ("Warm Parametric Atelier")

To avoid generic "AI dashboard" templates while ensuring the product feels worthy of becoming a permanent brand, the interface combines **Architectural Precision Lab** (drafting-paper surfaces, crisp hairline grid lines, CAD cobalt vector accents, `tabular-nums` monospace readouts) with **Human-Centered Natural Classroom** (warm oak/beech timber notes, ergonomic forest emerald accommodation indicators).

### Three-Layer Design Token Architecture

| Layer | Light Mode (*Drafting Paper & Classroom Oak*) | Dark Mode (*Graphite CAD Studio*) | Purpose |
| :--- | :--- | :--- | :--- |
| `--bg-canvas` | `#FAF8F4` | `#111413` | Primary drafting workspace canvas |
| `--bg-surface` | `#FFFFFF` | `#181C1B` | Elevated cards, forms, data tables |
| `--bg-subtle` | `#F1EDE5` | `#202624` | Secondary panels, inspector drawers, table headers |
| `--ink-primary` | `#171A19` | `#F3F1EC` | Headings, table figures, technical labels |
| `--ink-secondary` | `#525856` | `#A6ACA9` | Axis legends, standard citations, helper copy |
| `--border-hairline` | `rgba(23, 26, 25, 0.10)` | `rgba(243, 241, 236, 0.12)` | Precision 1px CAD dividers |
| `--accent-ergo` | `#1B6B50` | `#34A87E` | Accommodation fit, safe clearances, primary actions |
| `--accent-cad` | `#1E4D8C` | `#5B93E6` | Dimension lines, statistical distributions, DXF actions |
| `--accent-timber` | `#A87447` | `#C99568` | Natural wood swatches, classroom identity accents |
| `--accent-warn` | `#C26D2D` | `#E38D4F` | Mismatch %, outlier guardrails, sitting-break alerts |
| `--accent-danger` | `#B83838` | `#E06060` | Collision alerts, non-compliant classrooms |

### Typography, Bilingual RTL/LTR & Motion Rules
- **Font Pairing**: **`IBM Plex Sans`** (English) + **`IBM Plex Sans Arabic`** (Arabic RTL) + **`JetBrains Mono`** (all millimeter dimensions, `P5/P50/P95` figures, regression equations, and DXF coordinates with `font-variant-numeric: tabular-nums`). Hosted cleanly via `next/font/google` with fallback metrics to prevent layout shift (`CLS < 0.05`).
- **Direction-Safe Layout**: Every spacing/border/positioning utility uses CSS logical properties (`ps-*`, `pe-*`, `ms-*`, `me-*`, `start-*`, `end-*`, `text-start`). Toggling `EN ↔ AR` updates `<html lang dir>`, mirrors sidebar/drawer motion, and keeps mathematical symbols, units (`mm`/`cm`), DXF coordinates, and 3D XYZ axes canonically formatted.
- **Tactile Motion (`emil-design-eng`)**: `180ms cubic-bezier(0.22, 1, 0.36, 1)` transitions on `transform` and `opacity` only; `active:scale-[0.98]` button press; zero decorative loops on data tables; full `prefers-reduced-motion` support.

---

## Scientific Engine: The 12 Ergonomic Equations (ISO 5970 & EN 1729)

All internal calculations execute in **millimeters (`mm`)** (converting from `cm` student inputs via $\times 10$) and support live coefficient tuning in the **Rule Inspector**.

1. **Seat Height ($SH$)** — anchored on Popliteal Height ($PH$), shoe heel allowance ($c_{\text{shoe}} = 20\text{ mm}$ default), and rearward seat angle $\alpha_{\text{seat}}$:
   $$SH = (PH_{P5} + c_{\text{shoe}}) \cdot \cos(\alpha_{\text{seat}})$$
   *Individual Comfort Bound*: $(PH + c_{\text{shoe}})\cdot 0.88 \le SH \le (PH + c_{\text{shoe}})\cdot 0.99$

2. **Seat Depth ($SD$)** — anchored on Buttock-Popliteal Length ($BPL$) preserving popliteal artery clearance:
   $$SD = 0.85 \cdot BPL_{P5}$$
   *Individual Comfort Bound*: $0.80 \cdot BPL \le SD \le 0.95 \cdot BPL$

3. **Seat Width ($SW$)** — anchored on Sitting Hip Breadth ($HB_{\text{sit}}$) with clothing/postural margin ($c_{\text{hip}} = 40\text{ mm}$):
   $$SW = 1.10 \cdot HB_{\text{sit}, P95} + c_{\text{hip}}$$
   *Individual Comfort Bound*: $SW \ge 1.05 \cdot HB_{\text{sit}}$

4. **Backrest Upper Edge Height ($BH$, above seat pan)** — anchored on Sitting Shoulder Height ($SSH$) so the upper edge supports the lumbar/thoracic curve below the scapula:
   $$BH = 0.72 \cdot SSH_{P5}$$
   *Individual Comfort Bound*: $0.60 \cdot SSH \le BH \le 0.80 \cdot SSH$

5. **Backrest Width ($BW$)** — anchored on Sitting Hip / Trunk Breadth ($SB$):
   $$BW = \max(0.82 \cdot SB_{P50}, SW - 20)$$

6. **Backrest Inclination Angle ($\alpha_{\text{back}}$)** — trunk-to-thigh ergonomic opening:
   $$\alpha_{\text{back}} = 100^\circ \quad (\text{range } 95^\circ\text{–}105^\circ,\; 110^\circ \text{ for Lumbar Special-Needs preset})$$

7. **Seat Pan Inclination Angle ($\alpha_{\text{seat}}$)** — slight posterior stabilization tilt:
   $$\alpha_{\text{seat}} = -2^\circ \quad (\text{rearward slope } 0^\circ\text{ to }-4^\circ)$$

8. **Desk Surface Height ($DH$)** — derived from Computed Seat Height ($SH$) plus Sitting Elbow Height ($SEH$) and natural shoulder-abduction clearance ($c_{\text{elbow}} = 25\text{ mm}$):
   $$DH = SH + SEH_{P50} + c_{\text{elbow}}$$
   *Individual Comfort Bound (Parcells / Gouvali)*: $SH + 0.85 \cdot SEH \le DH \le SH + SEH + 0.1483 \cdot UAL$

9. **Seat-to-Desk Vertical Differential ($DIFF$)** — verified vertical working interval:
   $$DIFF = DH - SH = SEH_{P50} + c_{\text{elbow}}$$

10. **Under-Desk Vertical Thigh Clearance ($UTC$)** — clear height from floor to underside of desk apron/bookbox against Thigh Thickness ($TT$):
    $$UTC \ge SH + TT_{P95} + 25\text{ mm} \implies \text{Max Apron/Drawer Thickness } T_{\text{apron}} \le DH - UTC$$

11. **Under-Desk Knee & Leg Horizontal Depth ($UKD$)** — derived from Buttock-Knee Length ($BKL$) minus Seat Depth plus foot swing allowance ($c_{\text{knee}} = 50\text{ mm}$):
    $$UKD = BKL_{P95} - SD + c_{\text{knee}}$$

12. **Desk Worktop Envelope ($DW \times DD$)** — functional forearm reach and writing/book envelope (`Single` vs. `Double` multiplier $m \in \{1, 2\}$):
    $$DW = m \cdot \max(600,\; 1.15 \cdot EEB_{P95}), \qquad DD = \max(450,\; 1.25 \cdot FAL_{P95})$$

### Multi-Size `S / M / L`, Adjustable `±50 mm`, EN 1729 & Special-Needs Logic
- **3-Tier `S / M / L` Clustering**: Splits the cohort along Popliteal Height / Stature quantiles (bottom `25%` → **`S` / Green**, middle `50%` → **`M` / Blue**, top `25%` → **`L` / Terracotta**), evaluating Rules 1–12 separately per tier and verifying total count (`count(S) + count(M) + count(L) === N`).
- **EN 1729 Size Mark Classifier (`1–7`)**: Maps each cohort and student stature / popliteal height to official EN 1729-1 color/number size marks (`Size 1: 260/460 mm` through `Size 7: 510/820 mm`).
- **Adjustable (`±50 mm`) Simulation**: Evaluates each student against `[SH - 50, SH + 50]` and `[DH - 50, DH + 50]`, quantifying how adjustability raises accommodation toward `95%+`.
- **Special-Needs Overrides**:
  - *Motor / Wheelchair (ADA / ISO 21542)*: `DH = 750 mm`, `UTC >= 700 mm`, `DW >= 850 mm` clear approach width.
  - *ADHD / Kinetic*: Adds oscillating footrest pendulum (`footbarOffset`) + rounded `R12` corner radius.
  - *Lumbar Care*: Sets $\alpha_{\text{back}} = 110^\circ$ + adds adjustable lumbar bolster offset (`180–230 mm` above seat pan).
  - *Low Vision (WCAG)*: Enforces matte non-glare desktop (`<10 GU`), high-contrast perimeter edge-banding (`contrast >= 7:1`), and `0°–15°` tiltable reading top.

---

## System Architecture & Database Schema

```mermaid
flowchart TD
  UI["Next.js App Router UI (EN/AR + Dark/Light)"] --> API["Next.js Route Handlers (/api/*)"]
  UI --> R3F["React Three Fiber 3D Studio + Mannequin"]
  UI --> CAM["Browser Reference-Calibrated Camera Tool"]
  API --> MATH["Pure TS Engines (Stats, 12 ISO Equations, ROI, DXF, Excel)"]
  API --> PRISMA["Prisma ORM"]
  PRISMA --> SQLITE["Local SQLite Database (prisma/dev.db)"]
  PUBLIC["Public QR Routes (/verify/[certCode] & /chair/[assetCode])"] --> API
```

### Database Schema (`prisma/schema.prisma`)

```prisma
datasource db {
  provider = "sqlite"
  url      = env("DATABASE_URL")
}

generator client {
  provider = "prisma-client-js"
}

model User {
  id           String   @id @default(cuid())
  email        String   @unique
  passwordHash String
  name         String
  nameAr       String?
  role         String   // ENGINEER | DIRECTORATE | FACTORY
  wilayaCode   String?
  organization String?
  cohorts      Cohort[]
  createdAt    DateTime @default(now())
}

model Cohort {
  id                String               @id @default(cuid())
  name              String
  nameAr            String?
  wilayaCode        String
  wilayaName        String
  schoolName        String
  stage             String               // PRIMARY | MIDDLE | SECONDARY
  classroomLabel    String
  academicYear      String               @default("2026-2027")
  sittingMinutes    Int                  @default(45)
  createdById       String?
  createdBy         User?                @relation(fields: [createdById], references: [id])
  students          StudentMeasurement[]
  designs           FurnitureDesign[]
  surveys           ComfortSurveyResponse[]
  createdAt         DateTime             @default(now())
  updatedAt         DateTime             @updatedAt
}

model StudentMeasurement {
  id                    String   @id @default(cuid())
  cohortId              String
  cohort                Cohort   @relation(fields: [cohortId], references: [id], onDelete: Cascade)
  studentCode           String
  age                   Float
  sex                   String   // M | F
  specialNeedsProfile   String   @default("NONE") // NONE | WHEELCHAIR | ADHD | LUMBAR | LOW_VISION
  captureMethod         String   @default("MANUAL") // MANUAL | EXCEL | CAMERA
  // Core 8 measurements (cm)
  stature               Float
  sittingHeight         Float
  poplitealHeight       Float
  buttockPoplitealLen   Float
  sittingElbowHeight    Float
  hipBreadthSit         Float
  thighThickness        Float
  kneeHeightSit         Float
  // Extended 10 measurements (cm, kg for weight)
  weightKg              Float?
  trunkLength           Float?
  thighLength           Float?
  lowerLegLength        Float?
  upperArmLength        Float?
  forearmLength         Float?
  shoulderBreadth       Float?
  elbowToElbowBreadth   Float?
  sittingShoulderHeight Float?
  buttockKneeLength     Float?
  hasOutlierWarning     Boolean  @default(false)
  outlierNotes          String?
  createdAt             DateTime @default(now())
}

model ErgonomicRuleProfile {
  id          String            @id @default(cuid())
  name        String
  standardRef String            @default("ISO 5970 / EN 1729-1")
  rulesJson   String            // JSON array of 12 rule configs (percentile, coeff, allowanceMm)
  isDefault   Boolean           @default(false)
  designs     FurnitureDesign[]
  createdAt   DateTime          @default(now())
}

model FurnitureDesign {
  id                    String                  @id @default(cuid())
  cohortId              String
  cohort                Cohort                  @relation(fields: [cohortId], references: [id], onDelete: Cascade)
  ruleProfileId         String?
  ruleProfile           ErgonomicRuleProfile?   @relation(fields: [ruleProfileId], references: [id])
  title                 String
  furnitureType         String                  // CHAIR | TABLE | SET | SINGLE_DESK | DOUBLE_DESK
  sizingMode            String                  // CUSTOM | SML_3TIER | ADJUSTABLE | EN1729
  inclusiveVariant      String                  @default("NONE")
  dimensionsJson        String                  // Computed 12 outputs (mm / deg) + S/M/L tiers
  accommodationRate     Float
  mismatchBreakdownJson String
  seatingMapJson        String?
  certificates          ComplianceCertificate[]
  chairAssets           ChairAsset[]
  createdAt             DateTime                @default(now())
}

model ComplianceCertificate {
  id               String          @id @default(cuid())
  certCode         String          @unique
  designId         String
  design           FurnitureDesign @relation(fields: [designId], references: [id], onDelete: Cascade)
  issuedToFactory  String
  standardsJson    String
  status           String          @default("VALID")
  issuedAt         DateTime        @default(now())
}

model ChairAsset {
  id         String                  @id @default(cuid())
  assetCode  String                  @unique
  designId   String
  design     FurnitureDesign         @relation(fields: [designId], references: [id], onDelete: Cascade)
  sizeLabel  String                  // S | M | L | INCLUSIVE
  colorHex   String
  rowIndex   Int
  colIndex   Int
  surveys    ComfortSurveyResponse[]
}

model ComfortSurveyResponse {
  id             String      @id @default(cuid())
  chairAssetId   String?
  chairAsset     ChairAsset? @relation(fields: [chairAssetId], references: [id], onDelete: SetNull)
  cohortId       String
  cohort         Cohort      @relation(fields: [cohortId], references: [id], onDelete: Cascade)
  respondentType String      // TEACHER | STUDENT
  backPainScore  Int         // 1 (none) to 5 (severe)
  footContactOk  Boolean
  deskHeightFeel String      // TOO_LOW | COMFORTABLE | TOO_HIGH
  defectReported Boolean     @default(false)
  notes          String?
  createdAt      DateTime    @default(now())
}
```

---

## Proposed Changes

### Component 1: Foundation, White-Label Brand Config, Design Tokens & Bilingual i18n

#### [NEW] [package.json](file:///c:/Users/wassi/OneDrive/Bureau/CHAMAIL-APPLICATION/package.json)
Configure Next.js `14.2.15`, React `18.3.1`, TypeScript `5.x`, Tailwind CSS `3.4.x`, `@prisma/client` & `prisma`, `three` + `@react-three/fiber@^8.17` + `@react-three/drei@^9.114`, `lucide-react`, `xlsx`, `qrcode`, `bcryptjs`, `jose`, and `vitest`.

#### [NEW] [src/config/brand.ts](file:///c:/Users/wassi/OneDrive/Bureau/CHAMAIL-APPLICATION/src/config/brand.ts)
Single-source white-label brand identity configuration consumed across UI navigation, DXF title blocks, PDF dossiers, and QR certificates:

```typescript
export const BRAND_CONFIG = {
  code: 'ERGO-ATELIER',
  name: {
    en: 'ErgoAtelier',
    ar: 'مرسم الأرغونوميا',
  },
  tagline: {
    en: 'Anthropometric School Furniture & 3D CAD Engineering Platform',
    ar: 'منصة الهندسة الإرغونومية وتصميم الأثاث المدرسي ثلاثي الأبعاد',
  },
  standardsBadge: 'ISO 5970 · EN 1729 · NA · ADA',
  monogram: 'EA',
} as const;
```

#### [NEW] [src/styles/tokens.css](file:///c:/Users/wassi/OneDrive/Bureau/CHAMAIL-APPLICATION/src/styles/tokens.css)
#### [NEW] [src/app/globals.css](file:///c:/Users/wassi/OneDrive/Bureau/CHAMAIL-APPLICATION/src/app/globals.css)
#### [NEW] [tailwind.config.ts](file:///c:/Users/wassi/OneDrive/Bureau/CHAMAIL-APPLICATION/tailwind.config.ts)
Implement the 3-layer CSS variable design system (*Warm Parametric Atelier* light theme + *Graphite CAD Studio* dark theme), print media rules (`@media print`) for crisp A4 technical dossiers & QR sticker sheets, and Tailwind semantic utility bindings.

#### [NEW] [src/i18n/dictionaries/en.ts](file:///c:/Users/wassi/OneDrive/Bureau/CHAMAIL-APPLICATION/src/i18n/dictionaries/en.ts)
#### [NEW] [src/i18n/dictionaries/ar.ts](file:///c:/Users/wassi/OneDrive/Bureau/CHAMAIL-APPLICATION/src/i18n/dictionaries/ar.ts)
#### [NEW] [src/i18n/LocaleProvider.tsx](file:///c:/Users/wassi/OneDrive/Bureau/CHAMAIL-APPLICATION/src/i18n/LocaleProvider.tsx)
Typed bilingual dictionary covering all navigation items, 18 anthropometric variables, statistical labels, 12 ergonomic rules, special-needs options, 58 Wilaya names in EN/AR, ROI labels, and validation warnings, persisting choice in `localStorage` and syncing `<html lang dir>`.

---

### Component 2: Database, Realistic Algerian Seed Dataset & Role Auth

#### [NEW] [prisma/schema.prisma](file:///c:/Users/wassi/OneDrive/Bureau/CHAMAIL-APPLICATION/prisma/schema.prisma)
#### [NEW] [prisma/seed.ts](file:///c:/Users/wassi/OneDrive/Bureau/CHAMAIL-APPLICATION/prisma/seed.ts)
#### [NEW] [src/lib/data/wilayas.ts](file:///c:/Users/wassi/OneDrive/Bureau/CHAMAIL-APPLICATION/src/lib/data/wilayas.ts)
- Complete 58-Wilaya registry (`01` Adrar through `58` El Meniaa) with Arabic/English names, coordinates for the interactive SVG Algeria map, and regional anthropometric baseline estimates.
- Seeds 3 demo user accounts (`engineer@atelier.dz`, `directorate@atelier.dz`, `factory@atelier.dz` with salted password hashes) plus 6 rich student cohorts (~180 individual student measurements across Jijel Primary, Sétif Middle, Algiers Secondary, Oran Primary, Constantine Middle, Ouargla Secondary), default 12-equation ISO/EN Rule Profile, pre-generated Furniture Designs, QR Chair Assets, Certificates, and 90-day Comfort Survey entries.

#### [NEW] [src/lib/db.ts](file:///c:/Users/wassi/OneDrive/Bureau/CHAMAIL-APPLICATION/src/lib/db.ts)
#### [NEW] [src/lib/auth.ts](file:///c:/Users/wassi/OneDrive/Bureau/CHAMAIL-APPLICATION/src/lib/auth.ts)
#### [NEW] [src/app/api/auth/login/route.ts](file:///c:/Users/wassi/OneDrive/Bureau/CHAMAIL-APPLICATION/src/app/api/auth/login/route.ts)
#### [NEW] [src/app/api/auth/register/route.ts](file:///c:/Users/wassi/OneDrive/Bureau/CHAMAIL-APPLICATION/src/app/api/auth/register/route.ts)
#### [NEW] [src/app/api/auth/demo-switch/route.ts](file:///c:/Users/wassi/OneDrive/Bureau/CHAMAIL-APPLICATION/src/app/api/auth/demo-switch/route.ts)
#### [NEW] [src/app/api/auth/logout/route.ts](file:///c:/Users/wassi/OneDrive/Bureau/CHAMAIL-APPLICATION/src/app/api/auth/logout/route.ts)
HTTP-only signed JWT session cookies (`jose`) + `bcryptjs` hashing + instant 1-Click Demo Role Switcher endpoint.

---

### Component 3: Pure Scientific, Ergonomic, Statistical & CAD Export Engines

#### [NEW] [src/lib/anthropometry/validation.ts](file:///c:/Users/wassi/OneDrive/Bureau/CHAMAIL-APPLICATION/src/lib/anthropometry/validation.ts)
Age-staged physiological range checks (`6–11`, `11–15`, `15–18`), anatomical proportion assertions (e.g., `poplitealHeight < kneeHeightSit < stature`), and documented Drillis & Contini proportional estimators when extended optional fields are omitted.

#### [NEW] [src/lib/statistics/descriptive.ts](file:///c:/Users/wassi/OneDrive/Bureau/CHAMAIL-APPLICATION/src/lib/statistics/descriptive.ts)
Computes `N`, Mean, Median (`P50`), Min, Max, sample `SD`, Variance, `CV%`, Skewness, Normality flag (`|skew| < 1`), linear-interpolated `P5/P10/P25/P50/P75/P90/P95`, histogram bins with Gaussian density overlay points, boxplot whiskers/outliers, and ordinary least-squares bivariate regression (`slope`, `intercept`, `r`, `R²`).

#### [NEW] [src/lib/ergonomics/equations.ts](file:///c:/Users/wassi/OneDrive/Bureau/CHAMAIL-APPLICATION/src/lib/ergonomics/equations.ts)
#### [NEW] [src/lib/ergonomics/accommodation.ts](file:///c:/Users/wassi/OneDrive/Bureau/CHAMAIL-APPLICATION/src/lib/ergonomics/accommodation.ts)
Implements all 12 parametric equations, editable rule parameter schema (`percentile`, `multiplier`, `offsetMm`), individual student comfort/mismatch classifier, 3-Size `S / M / L` clustering, EN 1729 Size Mark (`1–7`) mapper, `±50 mm` adjustable simulation, 4 Special-Needs overrides, ergonomic health risk index (`sittingMinutes`), material advisor, and automatic classroom seating grid planner.

#### [NEW] [src/lib/exporters/dxf-generator.ts](file:///c:/Users/wassi/OneDrive/Bureau/CHAMAIL-APPLICATION/src/lib/exporters/dxf-generator.ts)
Pure ASCII DXF (`AC1015`) generator creating production-ready Side Elevation, Front Elevation, and Top Plan drawings in exact millimeters across structured layers:

```typescript
export interface DxfExportInput {
  title: string;
  furnitureType: 'CHAIR' | 'TABLE' | 'SET' | 'SINGLE_DESK' | 'DOUBLE_DESK';
  dimensionsMm: Record<string, number>;
  brandCode: string;
  standardRef: string;
}

export function generateFurnitureDxf(input: DxfExportInput): string {
  // Emits DXF HEADER ($INSUNITS = 4 for mm), LAYER TABLE
  // (FRAME_STEEL, TIMBER_PANELS, DIMENSIONS, ANNOTATIONS, TITLE_BLOCK),
  // and scaled LINE / LWPOLYLINE / TEXT / DIMENSION entities for Side, Front & Top views.
}
```

#### [NEW] [src/lib/exporters/excel-io.ts](file:///c:/Users/wassi/OneDrive/Bureau/CHAMAIL-APPLICATION/src/lib/exporters/excel-io.ts)
#### [NEW] [src/lib/roi/calculator.ts](file:///c:/Users/wassi/OneDrive/Bureau/CHAMAIL-APPLICATION/src/lib/roi/calculator.ts)
Bilingual `.xlsx` template generator & tolerant batch importer (`xlsx`), plus the 5-year economic & spinal health ROI model in `DZD` (comparing Fixed One-Size vs. 3-Size `S/M/L` vs. Adjustable `±5 cm`).

---

### Component 4: REST API Endpoints

#### [NEW] [src/app/api/cohorts/route.ts](file:///c:/Users/wassi/OneDrive/Bureau/CHAMAIL-APPLICATION/src/app/api/cohorts/route.ts)
#### [NEW] [src/app/api/cohorts/[id]/route.ts](file:///c:/Users/wassi/OneDrive/Bureau/CHAMAIL-APPLICATION/src/app/api/cohorts/[id]/route.ts)
#### [NEW] [src/app/api/cohorts/[id]/students/route.ts](file:///c:/Users/wassi/OneDrive/Bureau/CHAMAIL-APPLICATION/src/app/api/cohorts/[id]/students/route.ts)
#### [NEW] [src/app/api/cohorts/[id]/import/route.ts](file:///c:/Users/wassi/OneDrive/Bureau/CHAMAIL-APPLICATION/src/app/api/cohorts/[id]/import/route.ts)
#### [NEW] [src/app/api/designs/route.ts](file:///c:/Users/wassi/OneDrive/Bureau/CHAMAIL-APPLICATION/src/app/api/designs/route.ts)
#### [NEW] [src/app/api/designs/[id]/dxf/route.ts](file:///c:/Users/wassi/OneDrive/Bureau/CHAMAIL-APPLICATION/src/app/api/designs/[id]/dxf/route.ts)
#### [NEW] [src/app/api/rules/route.ts](file:///c:/Users/wassi/OneDrive/Bureau/CHAMAIL-APPLICATION/src/app/api/rules/route.ts)
#### [NEW] [src/app/api/certificates/route.ts](file:///c:/Users/wassi/OneDrive/Bureau/CHAMAIL-APPLICATION/src/app/api/certificates/route.ts)
#### [NEW] [src/app/api/surveys/route.ts](file:///c:/Users/wassi/OneDrive/Bureau/CHAMAIL-APPLICATION/src/app/api/surveys/route.ts)
#### [NEW] [src/app/api/analytics/wilayas/route.ts](file:///c:/Users/wassi/OneDrive/Bureau/CHAMAIL-APPLICATION/src/app/api/analytics/wilayas/route.ts)

---

### Component 5: Parametric 3D Studio & Seated Student Posture Simulator (React Three Fiber)

#### [NEW] [src/components/studio3d/ParametricCanvas.tsx](file:///c:/Users/wassi/OneDrive/Bureau/CHAMAIL-APPLICATION/src/components/studio3d/ParametricCanvas.tsx)
#### [NEW] [src/components/studio3d/ParametricChairMesh.tsx](file:///c:/Users/wassi/OneDrive/Bureau/CHAMAIL-APPLICATION/src/components/studio3d/ParametricChairMesh.tsx)
#### [NEW] [src/components/studio3d/ParametricDeskMesh.tsx](file:///c:/Users/wassi/OneDrive/Bureau/CHAMAIL-APPLICATION/src/components/studio3d/ParametricDeskMesh.tsx)
#### [NEW] [src/components/studio3d/SeatedStudentMannequin.tsx](file:///c:/Users/wassi/OneDrive/Bureau/CHAMAIL-APPLICATION/src/components/studio3d/SeatedStudentMannequin.tsx)
#### [NEW] [src/components/studio3d/DimensionLines3D.tsx](file:///c:/Users/wassi/OneDrive/Bureau/CHAMAIL-APPLICATION/src/components/studio3d/DimensionLines3D.tsx)
- Uses exact millimeter-to-meter scaling (`dimMm / 1000`).
- Supports *Chair*, *Table*, *Chair + Table Set*, *Single Integrated Desk*, *Double Classroom Desk*, plus inclusive Wheelchair approach clearances and ADHD swinging footrest.
- Renders an articulated biomechanical student mannequin (`P5`, `P50`, `P95`, or any clicked student record) displaying real-time **Knee angle**, **Hip/Trunk angle**, **Elbow angle**, **Floor-Foot contact badge**, and **Under-Desk Thigh/Knee collision markers** directly on the 3D viewport HUD.

---

### Component 6: Application Shell & Production Screens

#### [NEW] [src/components/shell/AppShell.tsx](file:///c:/Users/wassi/OneDrive/Bureau/CHAMAIL-APPLICATION/src/components/shell/AppShell.tsx)
- Persistent left/right (RTL-aware) navigation rail, active cohort switcher, **1-Click Demo Role Switcher** (`Engineer` / `Directorate` / `Factory`), `EN ↔ AR` toggle, `Light ↔ Dark CAD` toggle, and white-label brand header from `BRAND_CONFIG`.

#### [NEW] [src/app/page.tsx](file:///c:/Users/wassi/OneDrive/Bureau/CHAMAIL-APPLICATION/src/app/page.tsx)
Role-adaptive command dashboard summarizing active cohorts, accommodation rate, mismatch hotspots, recent 3D designs, and quick actions.

#### [NEW] [src/app/cohorts/page.tsx](file:///c:/Users/wassi/OneDrive/Bureau/CHAMAIL-APPLICATION/src/app/cohorts/page.tsx)
#### [NEW] [src/app/cohorts/[id]/page.tsx](file:///c:/Users/wassi/OneDrive/Bureau/CHAMAIL-APPLICATION/src/app/cohorts/[id]/page.tsx)
#### [NEW] [src/components/cohorts/CameraMeasureModal.tsx](file:///c:/Users/wassi/OneDrive/Bureau/CHAMAIL-APPLICATION/src/components/cohorts/CameraMeasureModal.tsx)
Anthropometric database workspace with **Essential (8)** / **Full Research (18)** entry toggle, physiological outlier warnings, Excel/CSV template download + batch upload preview, and the **Reference-Calibrated Camera / Photo Caliper Assistant**.

#### [NEW] [src/app/analytics/page.tsx](file:///c:/Users/wassi/OneDrive/Bureau/CHAMAIL-APPLICATION/src/app/analytics/page.tsx)
Statistical Lab featuring full descriptive table (`N`, Mean, Median, Min, Max, `SD`, Variance, `CV%`, Skewness, `P5–P95`), Sex/Age filtering, and interactive SVG **Histogram + Normal Curve**, **Boxplot**, and **Bivariate Scatter Plot** with regression line & `R²`.

#### [NEW] [src/app/studio/page.tsx](file:///c:/Users/wassi/OneDrive/Bureau/CHAMAIL-APPLICATION/src/app/studio/page.tsx)
Split-pane Ergonomic Design & 3D CAD Studio: furniture type (`5` models) + sizing strategy (`Custom` / `S-M-L` / `Adjustable ±5 cm` / `EN 1729`) + Special-Needs (`Wheelchair` / `ADHD` / `Lumbar` / `Low Vision`) + **Editable 12-Equation Rule Inspector**, live mismatch diagnostic banner, interactive 3D viewport with Seated Student Mannequin, and instant `.dxf` + `.pdf` report exports.

#### [NEW] [src/app/classroom/page.tsx](file:///c:/Users/wassi/OneDrive/Bureau/CHAMAIL-APPLICATION/src/app/classroom/page.tsx)
Classroom `S / M / L` Seating Map (row-by-row grid placing Green `S`, Blue `M`, Terracotta `L`, and Inclusive desks), Health & Material Advisor (`sittingMinutes` risk alert & break cadence), and batch-printable **QR Chair Sticker Sheet**.

#### [NEW] [src/app/directorate/page.tsx](file:///c:/Users/wassi/OneDrive/Bureau/CHAMAIL-APPLICATION/src/app/directorate/page.tsx)
Education Directorate Portal: interactive **58-Wilaya Algeria SVG Map** with Wilaya drilldown, non-compliant school alert feed, **5-Year `DZD` Economic & Spinal Health ROI Calculator**, and **90-Day Comfort Survey** analytics.

#### [NEW] [src/app/factory/page.tsx](file:///c:/Users/wassi/OneDrive/Bureau/CHAMAIL-APPLICATION/src/app/factory/page.tsx)
Manufacturer Portal: approved production specs, structural tolerance & timber/steel cut-list table, 3D inspection mode, `.dxf` CAD downloads, and **QR Compliance Certificate** issuer.

#### [NEW] [src/app/reports/[designId]/page.tsx](file:///c:/Users/wassi/OneDrive/Bureau/CHAMAIL-APPLICATION/src/app/reports/[designId]/page.tsx)
Print-optimized bilingual Engineering Dossier & ISO/EN Compliance Certificate page (exports crisp `.pdf` via browser print/PDF engine with full Arabic shaping & zero broken fonts).

#### [NEW] [src/app/verify/[certCode]/page.tsx](file:///c:/Users/wassi/OneDrive/Bureau/CHAMAIL-APPLICATION/src/app/verify/[certCode]/page.tsx)
#### [NEW] [src/app/chair/[assetCode]/page.tsx](file:///c:/Users/wassi/OneDrive/Bureau/CHAMAIL-APPLICATION/src/app/chair/[assetCode]/page.tsx)
Public QR verification portal and mobile-friendly 90-day Teacher/Student Comfort & Discomfort check-in form.

#### [NEW] [src/app/login/page.tsx](file:///c:/Users/wassi/OneDrive/Bureau/CHAMAIL-APPLICATION/src/app/login/page.tsx)
Role-based Sign-In / Registration page plus instant 1-Click Role Demo entry cards.

---

## Verification Plan

### Automated Tests
After implementation, run the full automated verification suite from `c:\Users\wassi\OneDrive\Bureau\CHAMAIL-APPLICATION`:

```powershell
# 1. Unit tests for statistics, 12 ISO/EN equations, S/M/L allocation, ROI & DXF generator
npx vitest run

# 2. TypeScript strict check & Prisma schema/client check
npx tsc --noEmit
npx prisma validate

# 3. Production Next.js build
npm run build

# 4. Deterministic UI & slop check via Impeccable engine
cmd.exe /c "`"C:\Users\wassi\.gemini\config\skills\impeccable\scripts\impeccable.cmd`" detect src/"
```

### Live Browser & Visual Verification
1. Start the production/dev server (`npm run dev`) and inspect key routes in a real browser across **Desktop (`1440×900`)** and **Mobile (`390×844`)**, testing both **English (`LTR`)** and **Arabic (`RTL`)**, and both **Light** and **Dark CAD** modes:
   - Role switching (`Engineer`, `Directorate`, `Factory`) via the 1-Click Demo Role Switcher.
   - Anthropometric cohort entry, Excel import validation, and camera reference caliper modal.
   - Statistical charts (`Histogram`, `Boxplot`, `Scatter`).
   - 3D Parametric Studio (`Chair+Table`, `Double Desk`, `Wheelchair ADA`), toggling `P5/P50/P95` Seated Student Mannequin and editing a rule in the 12-Equation Inspector.
   - Classroom Seating Map & QR stickers, 58-Wilaya Map & ROI Calculator, DXF download, PDF Report preview, and `/verify/[certCode]` + `/chair/[assetCode]` QR survey flow.

### Manual Verification Checklist (For You After Build)
- Switch between `Engineer`, `Directorate`, and `Factory` roles to confirm tailored workflows.
- Upload a classroom `.xlsx`/`.csv` cohort and verify outlier detection flags impossible entries.
- Download a generated `.dxf` file and inspect the Side/Front/Top views in AutoCAD/LibreCAD.
- Print/save a Technical Dossier `.pdf` in both Arabic and English to verify typography and QR scanning.
