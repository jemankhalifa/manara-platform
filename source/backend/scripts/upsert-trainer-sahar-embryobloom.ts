/**
 * One-off: EmbryoBloom — Dr. Sahar Afify Eissa (TRAINER row).
 * Run: cd backend && npx tsx scripts/upsert-trainer-sahar-embryobloom.ts
 */
import { PrismaClient } from "@prisma/client"

const TENANT_ID = "57aa25e2-a320-4e46-8aa4-a2ddc4bf7e66"

const SAHAR_SLUG = "dr-sahar-afify-eissa"

const BIO = `Dr. Sahar Afify Eissa

Founder & Scientific Manager | EmbryoBloom Academy | Senior Clinical Embryologist | IVF & ART consultant

⸻

Dr. Sahar Afify Eissa is a Senior Clinical Embryologist, IVF Laboratory Director, and Research Leader with over 15 years of experience in Assisted Reproductive Technology (ART), embryology, and reproductive medicine.

She is the Founder and Scientific Manager of EmbryoBloom Academy, a specialized platform dedicated to advanced IVF training, hands-on embryology education, and evidence-based reproductive science.

Her expertise covers the full spectrum of IVF laboratory practice, including andrology, IVF/ICSI procedures, cryopreservation, embryo culture and grading, biopsy techniques, quality management systems, and scientific research development.

⸻

Current Position

Scientific Manager & Founder

EmbryoBloom Academy | 2025 – Present

* Leading scientific vision and curriculum development for advanced IVF training programs
* Designing hands-on embryology workshops and clinical simulation modules
* Supervising academic content in ART, IVF, and laboratory techniques
* Developing structured training pathways for embryologists and IVF professionals
* Ensuring integration of evidence-based medicine into all educational content
* Overseeing scientific quality, accuracy, and innovation in academy programs

⸻

Previous Experience

IVF Laboratory Director

Beirut IVF Center – Benghazi, Libya | 2023 – 2025

* Full management of IVF laboratory operations
* Supervision of andrology, embryology, and cryobiology units
* Implementation of laboratory quality control systems
* Staff training and competency evaluation
* Clinical coordination and decision support in ART cycles

⸻

Head of Research Unit

Royal Fertility Center – Mansoura, Egypt | 2022 – 2023

* Led and managed the research department
* Supervised clinical and laboratory research projects
* Coordinated multidisciplinary scientific collaborations
* Oversaw publication output and study design

⸻

Senior Clinical Embryologist

Royal Fertility Center – Mansoura, Egypt | 2020 – 2023

* Performed full range of IVF laboratory procedures (IVF, ICSI, embryo culture, grading, biopsy)
* Managed andrology laboratory processes and sperm preparation
* Executed cryopreservation and vitrification protocols
* Participated in embryo transfer procedures
* Developed laboratory protocols and QC documentation
* Contributed to scientific research and manuscript writing
* Trained junior embryologists and lab staff

⸻

IVF Laboratory Director & Research Manager

Hawaa Fertility Center – Benha, Egypt | 2010 – 2019

* Established and managed full IVF laboratory workflow
* Performed and supervised all ART laboratory procedures
* Developed and implemented quality control systems
* Led research activities and scientific publications
* Organized internal training and staff development programs

⸻

Education

Postgraduate Diploma in ART & Reproductive Medicine
University of Schleswig-Holstein – Kiel, Germany | 2020

Ph.D. in Microbiology
Zagazig University, Egypt | 2017

Master’s Degree in Microbiology
Benha University, Egypt | 2013

Bachelor of Science in Microbiology & Chemistry
Benha University, Egypt | 2010

⸻

Scientific Contributions

Dr. Eissa has authored and co-authored multiple peer-reviewed publications in reproductive medicine, microbiology, and ART innovation, focusing on:

* Sperm quality and infertility-related microbiological factors
* Cryopreservation and vitrification media optimization
* Oxidative stress and sperm protection strategies
* Embryo development and implantation outcomes
* Advanced ICSI and laboratory techniques

She has presented at international conferences including ESHRE, RCOG World Congress, and UEARS.

⸻

Scientific Trainer & Speaker

* IVF hands-on training workshops (national & international)
* Embryology and ICSI training programs
* Cryopreservation and vitrification masterclasses
* Conference speaker and scientific presenter in ART field

⸻

Core Expertise

* IVF & ICSI laboratory techniques
* Andrology diagnostics & sperm preparation
* Embryo culture, grading & biopsy
* Cryopreservation (vitrification & warming)
* Laboratory quality control systems
* ART research & scientific publishing
* IVF training program development`

async function main() {
  const prisma = new PrismaClient()
  try {
    const existing = await prisma.content.findFirst({
      where: { tenantId: TENANT_ID, type: "TRAINER", slug: SAHAR_SLUG },
    })

    const data = {
      type: "TRAINER" as const,
      title: "Dr. Sahar Afify Eissa",
      titleAr: "د. سحر عفيفي عيسى",
      slug: SAHAR_SLUG,
      category:
        "Founder & Scientific Manager | EmbryoBloom Academy | Senior Clinical Embryologist | IVF & ART consultant",
      author: "",
      content: BIO,
      contentAr: null,
      image: "",
      status: "published",
      position: 1,
      tenantId: TENANT_ID,
    }

    if (existing) {
      await prisma.content.update({ where: { id: existing.id }, data })
      console.log("Updated trainer", SAHAR_SLUG, existing.id)
    } else {
      const created = await prisma.content.create({ data })
      console.log("Created trainer", SAHAR_SLUG, created.id)
    }
  } finally {
    await prisma.$disconnect()
  }
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
