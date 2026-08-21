/** DNE SAT Academy brand kit + hardcoded marketing copy (dnesat.com look). */

/** Set to true to use the custom dnesat.com marketing skin; false restores default platform UI. */
export const DNESAT_TENANT_SKIN_ENABLED = true

export const DNESAT_SUBDOMAIN = "dne-sat-academy"

export const DNESAT_COLORS = {
  primary: "#3E4D9C",
  primarySoft: "#77A8D7",
  accent: "#ff5b5c",
  gold: "#f8b81f",
  dark: "#231F40",
  heading: "#181818",
  body: "#808080",
  shade: "#F5F5F5",
  white: "#ffffff",
  border: "#e5e5e5",
} as const

export const DNESAT_SITE_NAME = "DNE SAT ACADEMY"
export const DNESAT_TAGLINE = "Your Path to Top Score"
export const DNESAT_LOTTIE_SRC = "/tenants/dnesat/Calculator.json"
/** Full-bleed hero background from dnesat.com */
export const DNESAT_HERO_BG = "/tenants/dnesat/hero-bg.png"
/** Foreground instructor cutout used over the hero watermark title */
export const DNESAT_HERO_PERSON = "/tenants/dnesat/hero-person.png"

export const DNESAT_NAV_LINKS = [
  { href: "/", label: "Home" },
  { href: "/courses", label: "Courses" },
  { href: "/contact", label: "Contact Us" },
] as const

export const DNESAT_MARQUEE_TAGLINES = [
  "Prepare Smarter",
  "Master SAT, EST & ACT Easily",
  "Your Future Starts Here",
  "Top Instructors",
  "Boost Your Skills",
] as const

export const DNESAT_ABOUT = {
  eyebrow: "About",
  title: "DNE SAT ACADEMY",
  body:
    "At DNE SAT ACADEMY, we believe that success begins with preparation and confidence. We are a specialized educational platform dedicated to helping students master SAT, EST, and ACT exams through structured lessons, expert instructors, and smart learning techniques.",
  checklist: [
    "Expert tutors for SAT, EST & ACT",
    "Comprehensive and updated study plans",
    "Guaranteed improvement in your test scores",
  ],
} as const

export type DnesatProgram = {
  id: string
  name: string
  tagline: string
  category: string
  href: string
}

export const DNESAT_PROGRAMS: DnesatProgram[] = [
  {
    id: "sat",
    name: "SAT",
    tagline: "Excel in your Sat exams.",
    category: "sat",
    href: "/courses?category=sat",
  },
  {
    id: "est",
    name: "EST",
    tagline: "Excel in your Est exams.",
    category: "est",
    href: "/courses?category=est",
  },
  {
    id: "act",
    name: "ACT",
    tagline: "Excel in your Act exams.",
    category: "act",
    href: "/courses?category=act",
  },
  {
    id: "est2",
    name: "EST",
    tagline: "Excel in your Act exams.",
    category: "est",
    href: "/courses?category=est",
  },
  {
    id: "act2",
    name: "ACT",
    tagline: "Excel in your Act exams.",
    category: "act",
    href: "/courses?category=act",
  },
]

export const DNESAT_RESULTS = {
  eyebrow: "RESULTS",
  title: "DNE SAT ACADEMY",
  body:
    "At DNE SAT ACADEMY, students unlock their full potential through expert guidance, interactive lessons, and proven strategies for success in SAT, EST, and ACT exams. With a results-driven approach and clear, engaging explanations, complex concepts become easy to master. At DNE, you don't just prepare — you perform, achieve, and excel.",
} as const

export type DnesatTestimonial = {
  id: string
  quote: string
  name: string
}

export const DNESAT_TESTIMONIALS: DnesatTestimonial[] = [
  {
    id: "1",
    quote:
      "DNE SAT ACADEMY completely changed the way I study! The lessons are clear, and the strategies helped me improve my SAT score by 250 points.",
    name: "Sarah Ahmed",
  },
  {
    id: "2",
    quote:
      "The instructors are amazing! They explain every concept in a simple and fun way. I felt confident and ready on exam day.",
    name: "Omar Salah",
  },
  {
    id: "3",
    quote:
      "The practice tests and feedback sessions made all the difference. Thanks to DNE, I got accepted into my dream university!",
    name: "Nour Hany",
  },
]

export const DNESAT_CONTACTS = {
  whatsapp: "+201020699544",
  whatsappBusiness: "+201552929994",
  email: "info@dnesat.com",
  gulfWhatsapp: "+966510169302",
  gulfPhone: "+966510169302",
} as const

export const DNESAT_AWARDS_BADGE = {
  value: "39+",
  label: "Premium Awards",
} as const

export const DNESAT_COURSE_FILTERS = [
  { id: "all", label: "All", category: "" },
  { id: "sat", label: "SAT", category: "sat" },
  { id: "est", label: "EST", category: "est" },
  { id: "act", label: "ACT", category: "act" },
] as const

export function dnesatWhatsAppHref(phone: string): string {
  const digits = phone.replace(/\D/g, "")
  return digits ? `https://wa.me/${digits}` : "#"
}
