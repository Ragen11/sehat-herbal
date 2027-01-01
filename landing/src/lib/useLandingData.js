import { useEffect, useState } from 'react'
import { isConfigured, supabase } from './supabase'

export const FALLBACK_CLINIC = {
  clinic_name: 'SehatHerbal',
  doctor_name: 'dr. Ratna Sari, M.Si.',
  specialization: 'Herbal Medik & Pengobatan Integratif',
  sip_number: '440/0128/DINKES-DEMO/2026',
  bio: 'Pendekatan kesehatan alami berbasis evidensi yang memadukan konsultasi klinis, formulasi herbal terstandar, dan pendampingan gaya hidup sehat.',
  doctor_photo_path: null,
  clinic_address: 'Jl. Melati Botanika No. 18, Bandung (Alamat Demo)',
  whatsapp: '081200000000',
  fee_chat: 45000,
  fee_call: 65000,
  fee_video: 85000,
  flat_shipping_fee: 15000,
  is_accepting_consultation: true,
  bot_enabled: true,
}

export const FALLBACK_FAQS = [
  {
    id: 'faq-1',
    question: 'Bagaimana alur konsultasi online di SehatHerbal?',
    answer:
      'Masuk ke aplikasi pasien, tuliskan keluhan utama Anda, lalu mulai sesi chat langsung bersama dokter. Jika diperlukan, dokter akan meresepkan produk herbal terukur yang bisa langsung dipesan dari apotek.',
  },
  {
    id: 'faq-2',
    question: 'Apakah saya bisa datang langsung untuk konsultasi tatap muka?',
    answer:
      'Bisa. Gunakan menu Booking di aplikasi pasien untuk memilih tanggal dan jam praktik yang tersedia agar Anda mendapatkan nomor antrean pasti tanpa menunggu lama.',
  },
  {
    id: 'faq-3',
    question: 'Bagaimana pengiriman produk herbal dari apotek?',
    answer:
      'Produk herbal dapat dikirim ke alamat Anda dengan tarif ongkir tetap, atau diambil langsung di klinik secara gratis setelah pesanan siap.',
  },
  {
    id: 'faq-4',
    question: 'Apakah produk herbal yang dijual aman dan terkurasi?',
    answer:
      'Seluruh produk di apotek SehatHerbal dipilih dan dikurasi langsung oleh dokter praktik, lengkap dengan keterangan dosis, kemasan, serta pantauan stok yang jelas.',
  },
]

export function useLandingData() {
  const [state, setState] = useState({
    loading: true,
    connected: false,
    clinic: FALLBACK_CLINIC,
    schedules: [],
    products: [],
    categories: [],
    articles: [],
    faqs: FALLBACK_FAQS,
    herbs: [],
  })

  useEffect(() => {
    if (!isConfigured) {
      setState((s) => ({ ...s, loading: false, connected: false }))
      return
    }

    let cancelled = false

    async function load() {
      const results = await Promise.allSettled([
        supabase.from('clinic_settings').select('*').eq('id', 1).maybeSingle(),
        supabase
          .from('practice_schedules')
          .select('id, day_of_week, start_time, end_time, slot_minutes, is_open')
          .eq('is_open', true)
          .order('start_time'),
        supabase
          .from('products')
          .select('id, name, price, stock, image_path, package_size, category_id, short_description')
          .eq('is_active', true)
          .order('stock', { ascending: false })
          .order('name')
          .limit(12),
        supabase.from('product_categories').select('id, name, sort_order').order('sort_order'),
        supabase
          .from('disease_articles')
          .select('id, slug, title, category, summary, read_minutes, cover_path, created_at')
          .eq('is_published', true)
          .order('created_at', { ascending: false })
          .limit(4),
        supabase
          .from('bot_faqs')
          .select('id, question, answer, sort_order')
          .eq('is_active', true)
          .order('sort_order')
          .limit(8),
        supabase
          .from('herb_info')
          .select('id, name, latin_name, traditional_uses, parts_used, preparation, cautions, article_slug')
          .eq('is_reviewed', true)
          .order('name')
          .limit(10),
      ])

      if (cancelled) return

      const getData = (idx) =>
        results[idx]?.status === 'fulfilled' && !results[idx].value.error
          ? results[idx].value.data
          : null

      const clinicData = getData(0)
      const schedulesData = getData(1)
      const productsData = getData(2)
      const categoriesData = getData(3)
      const articlesData = getData(4)
      const faqsData = getData(5)
      const herbsData = getData(6)

      const anySuccess = results.some((r) => r.status === 'fulfilled' && !r.value.error)

      setState({
        loading: false,
        connected: anySuccess,
        clinic: clinicData ? { ...FALLBACK_CLINIC, ...clinicData } : FALLBACK_CLINIC,
        schedules: schedulesData ?? [],
        products: productsData ?? [],
        categories: categoriesData ?? [],
        articles: articlesData ?? [],
        faqs: faqsData && faqsData.length > 0 ? faqsData : FALLBACK_FAQS,
        herbs: herbsData ?? [],
      })
    }

    load()

    // Langganan realtime agar status dokter online/offline dan biaya selalu mutakhir
    const channel = supabase
      .channel('landing-clinic-settings')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'clinic_settings', filter: 'id=eq.1' },
        (payload) => {
          if (payload.new && !cancelled) {
            setState((s) => ({ ...s, clinic: { ...FALLBACK_CLINIC, ...payload.new } }))
          }
        }
      )
      .subscribe()

    return () => {
      cancelled = true
      supabase.removeChannel(channel)
    }
  }, [])

  return state
}
