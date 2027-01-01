import { useState } from 'react'
import Icon from '../components/Icon'
import ClinicForm from '../components/ClinicForm'
import ArticlesManager from '../components/ArticlesManager'
import ChatbotAdmin from '../components/ChatbotAdmin'

export default function Settings() {
  const [tab, setTab] = useState('clinic')
  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-label-sm uppercase text-secondary">Konfigurasi</p>
          <h1 className="text-headline-lg text-primary-container">Pengaturan Klinik</h1>
          <p className="text-on-surface-variant">Profil dokter, biaya, dan konten edukasi untuk pasien.</p>
        </div>
        <div className="flex gap-1 rounded-xl bg-surface-container p-1">
          {[['clinic', 'Profil & Biaya', 'storefront'], ['articles', 'Artikel Edukasi', 'menu_book'], ['bot', 'Chatbot', 'smart_toy']].map(([k, l, i]) => (
            <button key={k} onClick={() => setTab(k)}
              className={`flex items-center gap-1.5 rounded-lg px-3 py-2 text-label-lg ${tab === k ? 'bg-surface-container-lowest text-primary-container shadow-sm' : 'text-on-surface-variant'}`}>
              <Icon name={i} className="!text-lg" /> {l}
            </button>
          ))}
        </div>
      </div>
      {tab === 'clinic' ? <ClinicForm /> : tab === 'articles' ? <ArticlesManager /> : <ChatbotAdmin />}
    </div>
  )
}
