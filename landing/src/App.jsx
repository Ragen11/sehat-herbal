import { useEffect } from 'react'
import { useLandingData } from './lib/useLandingData'
import CameraStage, { CameraDissolve } from './components/CameraStage'
import Navbar from './components/Navbar'
import Hero from './components/Hero'
import ServicesSection from './components/ServicesSection'
import DoctorSection from './components/DoctorSection'
import HowItWorks from './components/HowItWorks'
import ProductsSection from './components/ProductsSection'
import KnowledgeSection from './components/KnowledgeSection'
import FaqSection from './components/FaqSection'
import Footer from './components/Footer'

export default function App() {
  const { loading, clinic, schedules, products, categories, articles, faqs, herbs } =
    useLandingData()

  useEffect(() => {
    if (clinic?.clinic_name) {
      document.title = `${clinic.clinic_name} — Klinik & Apotek Herbal Modern`
    }
  }, [clinic?.clinic_name])

  return (
    <CameraStage>
      <Navbar clinic={clinic} />
      <main>
        {/* Babak 1: Obsidian Pine */}
        <div data-stage-tone="dark" className="bg-obsidian">
          <Hero clinic={clinic} productCount={products.length} loading={loading} />
        </div>

        {/* Pelarutan halus Obsidian -> Warm Limestone (tanpa hard cut) */}
        <CameraDissolve from="#0B1F17" via="#3E5448" to="#F4EFE6" height="h-32 sm:h-44" />

        {/* Babak 2: Warm Limestone */}
        <div data-stage-tone="light" className="bg-limestone">
          <ServicesSection clinic={clinic} />
        </div>

        {/* Pelarutan halus Limestone -> Travertine Sand */}
        <CameraDissolve from="#F4EFE6" to="#EAE0D0" height="h-24 sm:h-32" />

        {/* Babak 3: Travertine Sand */}
        <div data-stage-tone="light" className="bg-sand">
          <DoctorSection clinic={clinic} schedules={schedules} />
        </div>

        {/* Jembatan Kamera Aperture: Sand -> Deep Forest melintasi foto apotek full-bleed */}
        <div
          data-stage-tone="dark"
          style={{
            background: 'linear-gradient(to bottom, #EAE0D0 0%, #EAE0D0 16%, #13261E 56%, #13261E 100%)',
          }}
        >
          <HowItWorks />
        </div>

        {/* Babak 4: Deep Apothecary Forest */}
        <div data-stage-tone="dark" className="bg-forest">
          <ProductsSection products={products} categories={categories} loading={loading} />
        </div>

        {/* Pelarutan halus Deep Forest -> Warm Parchment */}
        <CameraDissolve from="#13261E" via="#496153" to="#F6F2EA" height="h-32 sm:h-44" />

        {/* Babak 5: Warm Parchment */}
        <div data-stage-tone="light" className="bg-[#F6F2EA]">
          <KnowledgeSection articles={articles} herbs={herbs} loading={loading} />
        </div>

        {/* Pelarutan halus Warm Parchment -> Obsidian Pine */}
        <CameraDissolve from="#F6F2EA" via="#445A4E" to="#0B1F17" height="h-32 sm:h-44" />

        {/* Babak 6: Obsidian Pine (FAQ & Penutup) */}
        <div data-stage-tone="dark" className="bg-obsidian">
          <FaqSection faqs={faqs} clinic={clinic} />
          <Footer clinic={clinic} />
        </div>
      </main>
    </CameraStage>
  )
}
