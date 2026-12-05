// AI-S2 Lead Qualifier (rule-based for the demo). Returns { label, points, reason }.
import { listingById } from '../data/listings'

export function scoreLead(lead) {
  let pts = 0
  const why = []
  const tour = lead.tour
  if (tour?.opened) {
    pts += 15
    const rooms = tour.rooms?.length || 0
    if (rooms >= 4) { pts += 20; why.push(`viewed ${rooms} rooms in the 3D tour`) }
    else if (rooms > 0) { pts += 8; why.push(`opened the 3D tour (${rooms} room${rooms > 1 ? 's' : ''})`) }
    if ((tour.totalSeconds || 0) > 120) pts += 8
  }
  if (lead.viewingBooked) { pts += 25; why.push('booked a viewing') }
  const msg = (lead.message || '').toLowerCase()
  if (/price|final|discount|offer|token|payment|instal/.test(msg)) { pts += 12; why.push('asked about price') }
  const l = listingById(lead.listingId)
  if (l && lead.budget) {
    if (lead.budget >= l.price * 0.9) { pts += 15; why.push('budget matches the asking price') }
    else if (lead.budget < l.price * 0.7) { pts -= 10; why.push('budget is well below the asking price') }
  }
  if (lead.requirements?.timeline && /month|now|urgent|asap|week/i.test(lead.requirements.timeline)) { pts += 10; why.push(`wants to move ${lead.requirements.timeline.toLowerCase()}`) }
  if (lead.phone) pts += 5
  if (lead.source === 'Referral') { pts += 10; why.push('came through a referral') }
  if (lead.override) return { label: lead.override, points: pts, reason: 'Set manually by the agent.', manual: true }
  const label = pts >= 50 ? 'Hot' : pts >= 25 ? 'Warm' : 'Cold'
  const reason = why.length ? cap(why.slice(0, 3).join(', ')) + '.' : 'Not much activity yet: only the enquiry form.'
  return { label, points: pts, reason }
}

const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1)
