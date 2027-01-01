'use client'

import { usePathname } from 'next/navigation'
import { useEffect, useRef } from 'react'
import { confirmed } from '@/lib/demo-payment'
import type { DemoSession } from '@/lib/demo-sessions'
import { sampleHash, validRequest, validTicket, type Ticket } from '@/lib/ticket'

type DemoTicket = Ticket & { demoReference: string }
const channelName = 'studio-essai-reservations'

// Les liens réels restent accessibles sans compte, même quand l’équipe les prépare.
export function useTicketPath() {
  const admin = usePathname().startsWith('/admin/')
  return (id: string, demo = false) => {
    if (!demo) return '/reservation/billet#' + id
    const base = admin ? '/admin/seances/billet' : '/reservation/billet'
    return base + '#' + sampleHash(id)
  }
}

// La page d’essai reste la source de vérité, même dans un autre onglet.
// Seuls les détails publics du cours et la référence passent entre les onglets.
export function useDemoTickets(sessions: DemoSession[]) {
  const valid = useRef(new Map<string, DemoTicket>())
  const channel = useRef<BroadcastChannel>()
  useEffect(() => {
    if (typeof BroadcastChannel === 'undefined') return
    const bus = new BroadcastChannel(channelName)
    channel.current = bus
    bus.onmessage = ({ data }) => {
      if (!data || !validRequest(data.lookup)) return
      const ticket = valid.current.get(data.lookup)
      if (ticket) bus.postMessage({ id: data.lookup, ticket })
    }
    function end() {
      for (const id of Array.from(valid.current.keys())) bus.postMessage({ id, ticket: null })
    }
    window.addEventListener('pagehide', end)
    return () => {
      window.removeEventListener('pagehide', end)
      end()
      bus.close()
      channel.current = undefined
    }
  }, [])

  useEffect(() => {
    const next = new Map<string, DemoTicket>()
    for (const slot of sessions) {
      const { title, audience, starts_at, minutes, price_cents } = slot
      for (const person of slot.bookings) {
        if (!person.ticketId || !confirmed(person, price_cents)) continue
        const ticket = { title, audience, starts_at, minutes, price_cents, paid: Boolean(person.paid),
          payment: person.payment ?? 'sur_place', demoReference: person.reference ?? 'ESSAI' }
        next.set(person.ticketId, ticket)
        const previous = valid.current.get(person.ticketId)
        if (previous && previous.paid !== ticket.paid) channel.current?.postMessage({ id: person.ticketId, ticket })
      }
    }
    for (const id of Array.from(valid.current.keys())) {
      if (!next.has(id)) channel.current?.postMessage({ id, ticket: null })
    }
    valid.current = next
  }, [sessions])
}

export function observeDemoTicket(id: string, receive: (ticket: DemoTicket | 'missing') => void) {
  if (!validRequest(id) || typeof BroadcastChannel === 'undefined') {
    receive('missing')
    return () => {}
  }
  const bus = new BroadcastChannel(channelName)
  let timeout: ReturnType<typeof setTimeout>
  function request() {
    clearTimeout(timeout)
    timeout = setTimeout(() => receive('missing'), 3000)
    bus.postMessage({ lookup: id })
  }
  bus.onmessage = ({ data }) => {
    if (data?.id !== id) return
    clearTimeout(timeout)
    const ticket = data.ticket as DemoTicket | null
    receive(ticket && validTicket(ticket) && typeof ticket.demoReference === 'string' ? ticket : 'missing')
  }
  request()
  window.addEventListener('pageshow', request)
  return () => {
    clearTimeout(timeout)
    bus.close()
    window.removeEventListener('pageshow', request)
  }
}
