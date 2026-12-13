'use client'

import { useState, useEffect } from 'react'
import { HeroSection } from '@/components/home/HeroSection'
import { StatsSection } from '@/components/home/StatsSection'
import { WeatherAdvisory } from '@/components/home/WeatherAdvisory'
import { CategoryGrid } from '@/components/home/CategoryGrid'
import { HowItWorks } from '@/components/home/HowItWorks'
import { FeaturedServices } from '@/components/home/FeaturedServices'
import { PersonalizedFeed } from '@/components/home/PersonalizedFeed'
import { fetchCurrentUser, type UserProfile } from '@/lib/api'

export default function HomePage() {
  const [user, setUser] = useState<UserProfile | null>(null)
  const [isLoggedIn, setIsLoggedIn] = useState(false)
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    let active = true
    async function checkAuth() {
      const current = await fetchCurrentUser()
      if (!active) return
      if (current) {
        setUser(current)
        setIsLoggedIn(true)
      } else {
        setUser(null)
        setIsLoggedIn(false)
      }
      setMounted(true)
    }

    checkAuth()

    window.addEventListener('dishari_auth_change', checkAuth)

    return () => {
      active = false
      window.removeEventListener('dishari_auth_change', checkAuth)
    }
  }, [])

  return (
    <>
      {/* ── Top Sections (Common to All Users) ────────────────────────────── */}
      <HeroSection />
      <StatsSection />
      <WeatherAdvisory />

      {/* ── Dynamic Section: Starts after "Weather & Rural Civic Advisory" ── */}
      {mounted && isLoggedIn && user ? (
        <PersonalizedFeed user={user} />
      ) : (
        <>
          <CategoryGrid />
          <HowItWorks />
          <FeaturedServices />
        </>
      )}
    </>
  )
}
