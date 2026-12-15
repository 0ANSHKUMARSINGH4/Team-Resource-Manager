import React, { useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import { LandingNavbar } from '../components/LandingNavbar'
import { HeroSection } from '../components/HeroSection'
import { LogoCloud } from '../components/LogoCloud'
import { FeatureBentoGrid } from '../components/FeatureBentoGrid'
import { AppDrawerShowcase } from '../components/AppDrawerShowcase'
import { InteractiveProductTour } from '../components/InteractiveProductTour'
import { RoiCalculatorSection } from '../components/RoiCalculatorSection'
import { CrmComparisonTable } from '../components/CrmComparisonTable'
import { TestimonialsSection } from '../components/TestimonialsSection'
import { PricingSection } from '../components/PricingSection'
import { FaqSection } from '../components/FaqSection'
import { CtaBanner } from '../components/CtaBanner'
import { LandingFooter } from '../components/LandingFooter'
import { RevealOnScroll, SeamlessScrollEffects } from '../components/MotionPrimitives'
import { wakeBackend } from '@/features/auth/api'
import { isBackendRecentlyAwake } from '@/features/auth/store'

export const LandingPage: React.FC = () => {
  const location = useLocation()
  const restoreScrollY = (location.state as { restoreScrollY?: number } | null)?.restoreScrollY

  useEffect(() => {
    document.title = 'Team Resource Manager | Modern Enterprise CRM & Resource Engine'

    // Pre-warm Render backend silently while visitor reads the landing page
    let controller: AbortController | null = null
    if (!isBackendRecentlyAwake()) {
      controller = new AbortController()
      void wakeBackend(controller.signal)
    }

    if (typeof restoreScrollY === 'number') {
      const raf = window.requestAnimationFrame(() => {
        window.scrollTo({ top: restoreScrollY, behavior: 'auto' })
      })
      return () => {
        controller?.abort()
        window.cancelAnimationFrame(raf)
      }
    }
    window.scrollTo(0, 0)
    return () => controller?.abort()
  }, [restoreScrollY])

  return (
    <div className="min-h-screen bg-white dark:bg-slate-900 text-gray-900 dark:text-slate-100 font-sans selection:bg-primary/20 selection:text-primary transition-colors">
      <LandingNavbar />
      <SeamlessScrollEffects />
      <main>
        <HeroSection />
        <RevealOnScroll><LogoCloud /></RevealOnScroll>
        <RevealOnScroll><FeatureBentoGrid /></RevealOnScroll>
        <RevealOnScroll><AppDrawerShowcase /></RevealOnScroll>
        <RevealOnScroll><InteractiveProductTour /></RevealOnScroll>
        <RevealOnScroll><RoiCalculatorSection /></RevealOnScroll>
        <RevealOnScroll><CrmComparisonTable /></RevealOnScroll>
        <RevealOnScroll><TestimonialsSection /></RevealOnScroll>
        <RevealOnScroll><PricingSection /></RevealOnScroll>
        <RevealOnScroll><FaqSection /></RevealOnScroll>
        <RevealOnScroll><CtaBanner /></RevealOnScroll>
      </main>
      <LandingFooter />
    </div>
  )
}

export default LandingPage
