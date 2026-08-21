"use client"

import { SpeakoraHeroSection } from "@/components/home/speakora/speakora-hero-section"
import { SpeakoraValuePropsBar } from "@/components/home/speakora/speakora-value-props-bar"
import { SpeakoraCoursesSection } from "@/components/home/speakora/speakora-courses-section"
import { SpeakoraWhySection } from "@/components/home/speakora/speakora-why-section"
import { SpeakoraAboutSection } from "@/components/home/speakora/speakora-about-section"
import { SpeakoraTestimonialsSection } from "@/components/home/speakora/speakora-testimonials-section"
import { SpeakoraCtaBanner } from "@/components/home/speakora/speakora-cta-banner"

export function SpeakoraHomePage() {
  return (
    <div className="bg-white">
      <SpeakoraHeroSection />
      <SpeakoraValuePropsBar />
      <SpeakoraCoursesSection />
      <SpeakoraWhySection />
      <SpeakoraAboutSection />
      <SpeakoraTestimonialsSection />
      <SpeakoraCtaBanner />
    </div>
  )
}
