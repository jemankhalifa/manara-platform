import {
  Inter, Montserrat, Space_Grotesk, Cairo,
  Tajawal, Noto_Sans_Arabic, IBM_Plex_Sans_Arabic, Almarai, Changa, Readex_Pro,
  Poppins, Roboto, Open_Sans, Lato, Nunito, Raleway, Outfit,
} from "next/font/google"

export const inter = Inter({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-inter",
  weight: ["400", "500", "600", "700"],
})

export const cairo = Cairo({
  subsets: ["arabic", "latin"],
  display: "swap",
  variable: "--font-cairo",
  weight: ["400", "500", "600", "700"],
})

export const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-space-grotesk",
  weight: ["400", "500", "600", "700"],
})

export const montserrat = Montserrat({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-montserrat",
  weight: ["400", "500", "600", "700"],
})

export const tajawal = Tajawal({
  subsets: ["arabic", "latin"],
  display: "swap",
  variable: "--font-tajawal",
  weight: ["400", "500", "700"],
})

export const notoSansArabic = Noto_Sans_Arabic({
  subsets: ["arabic"],
  display: "swap",
  variable: "--font-noto-sans-arabic",
  weight: ["400", "500", "600", "700"],
})

export const ibmPlexSansArabic = IBM_Plex_Sans_Arabic({
  subsets: ["arabic", "latin"],
  display: "swap",
  variable: "--font-ibm-plex-sans-arabic",
  weight: ["400", "500", "600", "700"],
})

export const almarai = Almarai({
  subsets: ["arabic"],
  display: "swap",
  variable: "--font-almarai",
  weight: ["400", "700"],
})

export const changa = Changa({
  subsets: ["arabic", "latin"],
  display: "swap",
  variable: "--font-changa",
  weight: ["400", "500", "600", "700"],
})

export const readexPro = Readex_Pro({
  subsets: ["arabic", "latin"],
  display: "swap",
  variable: "--font-readex-pro",
  weight: ["400", "500", "600", "700"],
})

export const poppins = Poppins({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-poppins",
  weight: ["400", "500", "600", "700"],
})

export const roboto = Roboto({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-roboto",
  weight: ["400", "500", "700"],
})

export const openSans = Open_Sans({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-open-sans",
  weight: ["400", "500", "600", "700"],
})

export const lato = Lato({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-lato",
  weight: ["400", "700"],
})

export const nunito = Nunito({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-nunito",
  weight: ["400", "500", "600", "700"],
})

export const raleway = Raleway({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-raleway",
  weight: ["400", "500", "600", "700"],
})

export const outfit = Outfit({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-outfit",
  weight: ["400", "500", "600", "700"],
})

export const ARABIC_FONTS = [
  { name: "Cairo", variable: "--font-cairo" },
  { name: "Tajawal", variable: "--font-tajawal" },
  { name: "Noto Sans Arabic", variable: "--font-noto-sans-arabic" },
  { name: "IBM Plex Sans Arabic", variable: "--font-ibm-plex-sans-arabic" },
  { name: "Almarai", variable: "--font-almarai" },
  { name: "Changa", variable: "--font-changa" },
  { name: "Readex Pro", variable: "--font-readex-pro" },
] as const

export const ENGLISH_FONTS = [
  { name: "Inter", variable: "--font-inter" },
  { name: "Poppins", variable: "--font-poppins" },
  { name: "Montserrat", variable: "--font-montserrat" },
  { name: "Roboto", variable: "--font-roboto" },
  { name: "Open Sans", variable: "--font-open-sans" },
  { name: "Space Grotesk", variable: "--font-space-grotesk" },
  { name: "Lato", variable: "--font-lato" },
  { name: "Nunito", variable: "--font-nunito" },
  { name: "Raleway", variable: "--font-raleway" },
  { name: "Outfit", variable: "--font-outfit" },
] as const

export const FONT_NAME_TO_VARIABLE: Record<string, string> = {
  "Cairo": "--font-cairo",
  "Tajawal": "--font-tajawal",
  "Noto Sans Arabic": "--font-noto-sans-arabic",
  "IBM Plex Sans Arabic": "--font-ibm-plex-sans-arabic",
  "Almarai": "--font-almarai",
  "Changa": "--font-changa",
  "Readex Pro": "--font-readex-pro",
  "Inter": "--font-inter",
  "Poppins": "--font-poppins",
  "Montserrat": "--font-montserrat",
  "Roboto": "--font-roboto",
  "Open Sans": "--font-open-sans",
  "Space Grotesk": "--font-space-grotesk",
  "Lato": "--font-lato",
  "Nunito": "--font-nunito",
  "Raleway": "--font-raleway",
  "Outfit": "--font-outfit",
}

export const allFontInstances = [
  inter, cairo, spaceGrotesk, montserrat,
  tajawal, notoSansArabic, ibmPlexSansArabic, almarai, changa, readexPro,
  poppins, roboto, openSans, lato, nunito, raleway, outfit,
]
