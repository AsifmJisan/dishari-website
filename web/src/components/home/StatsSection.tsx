'use client'

import React, { useState, useEffect, useMemo } from 'react'
import Link from 'next/link'
import {
  IdCard,
  GraduationCap,
  MapPin,
  HeartHandshake,
  Briefcase,
  Receipt,
  Plane,
  Stethoscope,
  ArrowRight,
} from 'lucide-react'
import { useLanguage } from '@/lib/language-context'
import { fetchAllServices } from '@/lib/api'
import { CATEGORY_META, formatNumber } from '@/lib/utils'
import type { Service, ServiceCategory } from '@/types'

const CATEGORY_ORDER: ServiceCategory[] = [
  'identity',
  'education',
  'land',
  'welfare',
  'business',
  'tax',
  'overseas',
  'health',
]

const CATEGORY_ICONS: Record<ServiceCategory, React.ElementType> = {
  identity: IdCard,
  education: GraduationCap,
  land: MapPin,
  welfare: HeartHandshake,
  business: Briefcase,
  tax: Receipt,
  overseas: Plane,
  health: Stethoscope,
}

export function StatsSection() {
  const { lang } = useLanguage()
  const isBn = lang === 'bn'
  const [services, setServices] = useState<Service[]>([])

  useEffect(() => {
    fetchAllServices()
      .then((data) => {
        if (Array.isArray(data)) setServices(data)
      })
      .catch(() => {})
  }, [])

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = {}
    for (const s of services) {
      counts[s.category] = (counts[s.category] || 0) + 1
    }
    return counts
  }, [services])

  return (
    <section className="py-10 bg-[#F5F6F8] border-y border-neutral-200 font-sans">
      <div className="max-w-6xl mx-auto px-4">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-6">
          <div>
            <h2 className="text-xl sm:text-2xl font-bold text-neutral-900">
              {isBn ? 'আপনি কী করতে চান?' : 'What would you like to do?'}
            </h2>
            <p className="text-sm text-neutral-600 mt-1">
              {isBn
                ? 'বিভাগ অনুযায়ী প্রয়োজনীয় কাগজপত্র, সরকারি ফি ও আবেদনের ধাপ দেখুন।'
                : 'Browse official checklists, fees, and step-by-step guides by category.'}
            </p>
          </div>
          <Link
            href="/services"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#006A4E] hover:underline shrink-0"
          >
            <span>
              {isBn
                ? `সকল সেবা (${formatNumber(services.length, 'bn')})`
                : `All services (${formatNumber(services.length, 'en')})`}
            </span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {CATEGORY_ORDER.map((cat) => {
            const meta = CATEGORY_META[cat]
            const Icon = CATEGORY_ICONS[cat]
            const count = categoryCounts[cat] ?? 0
            return (
              <Link
                key={cat}
                href={`/services?category=${cat}`}
                className="bg-white border border-neutral-200 hover:border-[#006A4E] p-4 flex items-center justify-between gap-3 transition-colors group"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <Icon className="w-5 h-5 text-[#006A4E] shrink-0" />
                  <div className="min-w-0">
                    <div className="text-sm font-bold text-neutral-900 truncate group-hover:text-[#006A4E]">
                      {isBn ? meta.name_bn : meta.name_en}
                    </div>
                    <div className="text-xs text-neutral-600 mt-0.5">
                      {isBn
                        ? `${formatNumber(count, 'bn')}টি সেবা`
                        : `${formatNumber(count, 'en')} services`}
                    </div>
                  </div>
                </div>
                <ArrowRight className="w-4 h-4 text-neutral-400 group-hover:text-[#006A4E] shrink-0" />
              </Link>
            )
          })}
        </div>
      </div>
    </section>
  )
}

export default StatsSection
