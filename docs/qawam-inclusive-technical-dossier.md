# Qawam Inclusive (`قِوام الشامل`) — Technical Card & Patent Addendum

> **Platform:** Qawam (`قِوام`) — Anthropometric & Universal School Furniture CAD Engineering Platform (`qawam.io`)
> **Standards Alignment:** `ISO 5970:1979` · `EN 1729-1:2015 (Sizes 0–7)` · `EN 1729-2:2015 (Structural Safety & Loads)` · `NA-DZ-EDU` · `ADA Accessibility Guidelines` · `UNESCO Education for All` · `UNICEF Child-Friendly & Accessible Classroom`

---

## 1. البطاقة التقنية المحدّثة / Updated Project Technical Card

- **المسمى المعتمد / Official Platform Designation:** `Qawam Inclusive` (`قِوام — منصة هندسة الأثاث المدرسي الإرغونومي الشامل والدامج`).
- **الفلسفة الهندسية / Core Ergonomic Philosophy:** *"التلميذ لا يجب أن يتكيف مع الأثاث، بل الأثاث هو من يُصمم بارامترياً ليناسب نمو التلميذ وقدراته الجسدية."* (*"The student must never adapt to rigid furniture; the furniture is parametrically engineered to fit the student's anthropometry, body mass, and physical abilities."*)
- **المراحل التعليمية المغطاة / Covered Educational Stages (5 Stages · EN 1729 Sizes 0–7):**
  1. **الروضة والتحضيري / Kindergarten** (3–5 yrs · EN 1729 #0–#1 · Lightweight child-safe R12 copolymer/birch)
  2. **الطور الابتدائي / Primary** (6–11 yrs · EN 1729 #2–#4 · Lightweight ergonomic PP / molded birch 18–20 mm, Ø25×1.4 mm steel)
  3. **الطور المتوسط / Middle** (11–15 yrs · EN 1729 #4–#5 · Contoured molded beech 20–22 mm HPL, Ø28×1.5 mm steel)
  4. **الطور الثانوي / Secondary** (15–18 yrs · EN 1729 #5–#6 · Heavy-duty 24 mm phenolic HPL / solid beech, Ø32×1.8 mm / 35×35×2.0 mm gusseted steel)
  5. **الطور الجامعي / University** (18+ yrs · EN 1729 #6–#7 · Institutional 25 mm compact phenolic HPL, Ø35×2.0 mm / 40×40×2.0 mm braced steel)
- **الأثر المجتمعي والاقتصادي المستهدف / Societal & Economic Impact:**
  - **نسبة إدماج صفي 100% (100% Classroom Inclusion):** دمج التلاميذ ذوي الإعاقة الحركية والبصرية وفرط الحركة داخل نفس الفصل الدراسي دون عزل وبنفس الكفاءة والكرامة.
  - **خفض تكلفة الأثاث الخاص بنسبة ~60% (~60% Cost Reduction):** توفير مخططات تصنيع محلية مفتوحة (`AutoCAD .DXF` + جداول قص `BOM` + شهادات مطابقة `QR`) تغني عن استيراد الأثاث التكيفي مرتفع الثمن.
  - **تحسين العمر الافتراضي والسلامة الهيكلية:** ربط **وزن التلميذ (`weightKg`)** بآلية الترقية التلقائية لفئة التحمل الساكن (`EN 1729-2`) مما يمنع الكسر المبكر في الطور الثانوي ويمنع الأثاث الثقيل الخطِر في الطور الابتدائي.

---

## 2. مصفوفة اختيار مواد التصنيع حسب الوزن والطور (`EN 1729-2` Weight × Stage Matrix)

| الطور الدراسي / Stage | حد الوزن المرجعي `P95 / Max` | الحمل الساكن التصميمي | قشرة المقعد والظهر / Seat Shell | سطح الطاولة / Desktop | الهيكل الفولاذي / Frame Gauge | حافة الأمان |
| :--- | :---: | :---: | :--- | :--- | :--- | :---: |
| **الروضة (Kindergarten)** | 26 / 32 kg | ≥ 60 kg (589 N) | Copolymer PP / 16 mm Birch | 18 mm Birch Matte HPL | Ø22 × 1.2 mm (25×25×1.2) | R12 |
| **الابتدائي (Primary)** | 46 / 55 kg | ≥ 85 kg (834 N) | Impact PP / 18 mm Molded Birch | 20 mm Birch/Beech HPL E1 | Ø25 × 1.4 mm (28×28×1.4) | R8 |
| **المتوسط (Middle)** | 72 / 85 kg | ≥ 110 kg (1079 N) | 20 mm Molded Beech Ply | 22 mm Beech HPL Core | Ø28 × 1.5 mm (32×32×1.5) | R5 |
| **الثانوي (Secondary)** | 98 / 115 kg | ≥ 135 kg (1324 N) | 22 mm High-Density Beech / HPL | 24 mm Phenolic HPL / Beech | Ø32 × 1.8 mm (35×35×2.0) | R3 |
| **الجامعي (University)** | 115 / 135 kg | ≥ 155 kg (1521 N) | 24 mm Solid Beech / Compact HPL | 25 mm Solid Compact Phenolic | Ø35 × 2.0 mm (40×40×2.0) | R3 |

> **قاعدة الترقية التلقائية (Dynamic Weight Escalation Rule):** إذا تجاوز المئين الـ 95 (`P95`) أو الوزن الأقصى (`Max`) لأي فوج الحدّ الاسمي لطوره، يقوم محرك **قِوام** تلقائياً بترقية سماكة أنابيب الفولاذ وفئة التحمل إلى المستوى الأعلى وتوثيق ذلك في قمرة 3D وجدول القص للمصنع وتقرير PDF ومخطط `.DXF`.

---

## 3. مصفوفة التصميم الشامل لذوي الاحتياجات الخاصة (UNESCO / UNICEF / ADA Matrix)

| فئة الاحتياج الخاص / Category | الرمز في المنصة | المتطلبات الهندسية والأرغونومية | المعايير والأبعاد المعتمدة في `Qawam` |
| :--- | :---: | :--- | :--- |
| **مستخدمو الكراسي المتحركة (Wheelchair Users)** | `WHEELCHAIR` | طاولة مفتوحة C-Frame بدون عوارض سفلية، تعديل ارتفاع آلي/ميكانيكي، تجويف أمامي منحني لتقريب الكرسي، عجلات قابلة للقفل. | `DH`: 650–850 mm · عرض الولوج `Cw ≥ 780 mm` · عمق الركبة `≥ 500 mm` · الخلوص السفلي `≥ 700 mm` · التجويف `420–460 × 120 mm` · ميل `0°–20°`. |
| **الإعاقات الحركية وضعف الجذع (Physical / Motor Impairments)** | `MOTOR_SUPPORT` | مساند ذراعين قابلة للتعديل، دعم جانبي للقفص الصدري، مسند قدمين مدمج قابل للتعديل، حزام تثبيت مريح ومسند رأس اختياري، سطح مائل. | مساند الذراعين `180–240 mm` · دعامات جانبية للجذع `Lateral Thoracic` · ميل هيدروليكي `0°–25°` · مسند قدمين قابل لتعديل الارتفاع والزاوية. |
| **الإعاقة البصرية وضعف البصر (Visual Impairments)** | `LOW_VISION` | سطح فائق التعتيم مضاد للانعكاس، حواف متباينة لونياً، حافة لمسية مانعة للانزلاق، حامل كتب/لوحي مائل مدمج. | لمعان `< 10 GU` · تباين الأطراف `≥ 30 LRV` (WCAG 7:1) · حافة لمسية بارزة `8 mm` · حامل قراءة مائل `15°–30°`. |
| **فرط الحركة والتوحد (Neurodivergence / ADHD / ASD)** | `ADHD` | مقاعد جلوس حركي ديناميكي صامت (Active Seating) + أحزمة مقاومة للقدم أو دواسة حركية مبطنة لامتصاص النشاط دون ضوضاء. | قواعد مطاطية مرنة صامتة + حزام مقاومة `EPDM 15 mm` ممتد بين الأرجل الأمامية للكرسي والطاولة. |
| **الدعم القطني العلاجي (Lumbar Postural Support)** | `LUMBAR` | وسادة دعم قطني مقولبة عالية المرونة لتخفيف الضغط عن الفقرات القطنية أثناء الحصص الطويلة. | زاوية مسند ظهر `110°` + وسادة دعم قطني عند `48%` من ارتفاع المسند. |

---

## 4. ملحق براءة الاختراع للتصميم الشامل والدامج / Patent Addendum (Inclusive Claims 5 & 6)

### المطالبة الخامسة — المحرك الأنثروبومتري التكيفي والمواد المرتبطة بالوزن (Claim 5: Adaptive Anthropometric & Weight-Driven Material Engine)

> **النص العربي:**
> *"منظومة هندسية رقمية لتصميم الأثاث المدرسي الشامل (Qawam Inclusive)، تتميز باحتوائها على محرك أنثروبومتري تكيفي مزدوج يقوم من جهة بتحويل توزيع أوزان التلاميذ (`P95 / Max weightKg`) والطور الدراسي إلى فئة تحمل هيكلي وسماكة فولاذ ومواد تصنيع متدرجة وفق معيار `EN 1729-2` مع ترقية تلقائية عند تجاوز العتبات، ويقوم من جهة ثانية بتحويل قياسات الكراسي المتحركة (`wheelchairSeatHeight`, `wheelchairArmrestHeight`, `wheelchairWidth`, `forwardReach`) والخصائص البيوميكانيكية لذوي الإعاقات الحركية والحسية إلى أبعاد هندسية تكيفية وتوليد تلقائي لرسوم ثلاثية الأبعاد ومخططات تصنيع ثنائية الأبعاد `AutoCAD DXF` تشمل: تجويف الولوج الأمامي المنحني، خلوص الركبة المفتوح بعرض موسع (`Cw ≥ 780 mm`) وعمق (`≥ 500 mm`) وخلوص سفلي (`≥ 700 mm`)، وآلية تعديل الارتفاع والميلان الديناميكي المتوافق مع معايير اليونسكو واليونيسيف و`ADA`."*

> **English Text:**
> *"A computer-implemented universal school furniture CAD engineering system (Qawam Inclusive) comprising a dual-engine adaptive core that (a) maps cohort student body-mass distributions (`P95` and `Max weightKg`) and educational stage (`Kindergarten` through `University`) onto graduated `EN 1729-2` structural load ratings, shell/worktop substrates, and tubular steel gauges with automatic threshold escalation, and (b) transforms measured wheelchair geometry (`wheelchairSeatHeight`, `wheelchairArmrestHeight`, `wheelchairWidth`, `forwardReach`) and motor/sensory biomechanical profiles into real-time 3D parametric meshes and manufacturing-ready millimeter `AutoCAD DXF` blueprints incorporating a curved front ergonomic belly cutout, unobstructed knee-access clearance (`Cw ≥ 780 mm`, depth `≥ 500 mm`, under-clearance `≥ 700 mm`), and dynamic height/tilt mechanisms compliant with `UNESCO`, `UNICEF`, and `ADA` inclusive education standards."*

### المطالبة السادسة — التوزيع الصفي الدامج غير العازل (Claim 6: Non-Segregated Inclusive Classroom Spatial Integration)

> **النص العربي:**
> *"طريقة هندسية مؤتمتة لتأثيث وتوزيع مقاعد الفصول الدراسية الدامجة تدمج بين التوزيع القياسي (`EN 1729-1:2015` المقاسات 0–7 أو فئات `S/M/L`) وبين المحطات التكيفية المخصصة لذوي الاحتياجات الخاصة داخل نفس الصف الدراسي، مع تخصيص تلقائي للصفوف الأمامية والممرات الميسّرة لمستخدمي الكراسي المتحركة وضعاف البصر وذوي الإعاقة الحركية وربط كل مقعد بملصق `QR` للتتبع الصحي الميداني بعد 90 يوماً، بما يضمن تكافؤ المساحة والارتفاع والتفاعل الصفي بنسبة إدماج 100% وخفض كلفة التصنيع المحلي بنحو 60%."*

> **English Text:**
> *"An automated ergonomic classroom furnishing and spatial seating allocation method integrating standardized `EN 1729-1:2015` (Sizes 0–7) or `S/M/L` multi-tier seating alongside adaptive workstations for students with physical, visual, or neurodivergent needs within the same classroom—automatically prioritizing accessible front and aisle placements with adequate maneuvering clearance and traceable `QR` post-occupancy comfort telemetry—achieving 100% non-segregated classroom equity and approximately 60% cost reduction via local `DXF`-driven fabrication."*
