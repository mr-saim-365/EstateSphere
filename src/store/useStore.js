const srcLabel = (s) => (/^[A-Z0-9]{2}/.test(s) ? s : s.toLowerCase())
import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { makeSeed } from '../data/seedLeads'
import { listingById, listings, registerCustomListings } from '../data/listings'
import { agents } from '../data/agents'
import { uid } from '../lib/format'

const now = () => new Date().toISOString()

function initial() {
  const { leads, viewings } = makeSeed()
  return {
    favourites: [],
    compare: [],
    savedSearches: [],
    leads,
    viewings,
    notifications: [
      { id: 'n-seed-1', at: leads[0].createdAt, text: `New lead from 3D tour: ${leads[0].name}`, leadId: leads[0].id, agentId: leads[0].agentId, read: false },
      { id: 'n-seed-2', at: leads[1].createdAt, text: `New lead from AI concierge: ${leads[1].name}`, leadId: leads[1].id, agentId: leads[1].agentId, read: false },
    ],
    tourActivity: {}, // listingId -> { opened, rooms: [{id,name,seconds}], totalSeconds, actions }
    tourRequests: [],
    statusOverrides: {},
    customListings: [], // listings created in the back office
    session: null, // { role: 'Manager' | 'Agent', agentId }
    toasts: [],
  }
}

let rr = 0
function assignAgent(listingId, city) {
  const l = listingById(listingId)
  if (l) return l.agentId
  const local = agents.filter((a) => !city || a.city === city)
  const pool = local.length ? local : agents
  return pool[rr++ % pool.length].id
}

export const useStore = create(
  persist(
    (set, get) => ({
      ...initial(),

      toast: (text, tone = 'ok') => {
        const id = uid('t')
        set((s) => ({ toasts: [...s.toasts, { id, text, tone }] }))
        setTimeout(() => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })), 4200)
      },

      toggleFav: (id) => set((s) => ({ favourites: s.favourites.includes(id) ? s.favourites.filter((x) => x !== id) : [...s.favourites, id] })),
      toggleCompare: (id) => {
        const { compare, toast } = get()
        if (compare.includes(id)) return set({ compare: compare.filter((x) => x !== id) })
        if (compare.length >= 3) return toast('You can compare up to three properties. Remove one first.', 'warn')
        set({ compare: [...compare, id] })
      },
      saveSearch: (params, label) => set((s) => ({ savedSearches: [{ id: uid('s'), params, label, at: now() }, ...s.savedSearches] })),

      // ---- tour tracking (TOUR-09, SAL lead profile)
      trackTour: (listingId, patch) => set((s) => {
        const cur = s.tourActivity[listingId] || { opened: true, rooms: [], totalSeconds: 0, actions: [] }
        let next = { ...cur, opened: true }
        if (patch.room) {
          const rooms = [...cur.rooms]
          const i = rooms.findIndex((r) => r.id === patch.room.id)
          if (i >= 0) rooms[i] = { ...rooms[i], seconds: rooms[i].seconds + patch.room.seconds }
          else rooms.push(patch.room)
          next = { ...next, rooms, totalSeconds: cur.totalSeconds + patch.room.seconds }
        }
        if (patch.action && !cur.actions.includes(patch.action)) next.actions = [...cur.actions, patch.action]
        return { tourActivity: { ...s.tourActivity, [listingId]: next } }
      }),

      requestTour: (listingId) => {
        const l = listingById(listingId)
        set((s) => ({
          tourRequests: [...s.tourRequests, { id: uid('tr'), listingId, at: now() }],
          notifications: [{ id: uid('n'), at: now(), text: `Visitor asked for a 3D tour of ${l.title}`, agentId: l.agentId, read: false }, ...s.notifications],
        }))
      },

      // ---- leads (SAL-07, SAL-23)
      createLead: (input) => {
        const s = get()
        const agentId = input.agentId || assignAgent(input.listingId, input.city)
        const tour = input.listingId ? s.tourActivity[input.listingId] || null : null
        // duplicate detection by phone or email
        const dup = s.leads.find((l) => (input.phone && l.phone.replace(/\D/g, '') === input.phone.replace(/\D/g, '')) || (input.email && l.email && l.email.toLowerCase() === input.email.toLowerCase()))
        const at = now()
        const listing = listingById(input.listingId)
        const events = [
          { at, kind: 'created', text: `Enquiry received from ${srcLabel(input.source)}${listing ? ` about ${listing.title}` : ''}`, by: 'System' },
        ]
        if (tour) events.push({ at, kind: 'tour', text: `Viewed the 3D tour: ${tour.rooms.length} room${tour.rooms.length === 1 ? '' : 's'}, ${Math.max(1, Math.round(tour.totalSeconds / 60))} min`, by: 'Visitor' })
        events.push({ at: new Date(Date.now() + 4000).toISOString(), kind: 'auto', text: 'Automatic reply sent with listing details', by: 'AI Follow-up Agent' })

        if (dup) {
          const merged = {
            ...dup,
            message: input.message || dup.message,
            listingId: input.listingId || dup.listingId,
            tour: tour || dup.tour,
            chat: input.chat || dup.chat,
            lastActivityAt: at,
            timeline: [...dup.timeline, ...events.map((e) => (e.kind === 'created' ? { ...e, text: `${e.text} (matched existing contact)` } : e))],
          }
          set((st) => ({
            leads: st.leads.map((l) => (l.id === dup.id ? merged : l)),
            notifications: [{ id: uid('n'), at, text: `Returning lead: ${dup.name} sent a new enquiry`, leadId: dup.id, agentId: dup.agentId, read: false }, ...st.notifications],
          }))
          return merged
        }
        const lead = {
          id: `L-${Math.floor(Math.random() * 9000) + 1100}`,
          name: input.name, phone: input.phone, email: input.email || '', source: input.source,
          stage: 'New', listingId: input.listingId || null, agentId, budget: input.budget || null,
          message: input.message || '', preferredContact: input.preferredContact || 'WhatsApp',
          requirements: input.requirements || {}, createdAt: at, firstReplyAt: null, lastActivityAt: at,
          timeline: events, tour, viewingBooked: false, chat: input.chat || null, notes: [], tasks: [],
          dealValue: null, lostReason: null,
        }
        set((st) => ({
          leads: [lead, ...st.leads],
          notifications: [{ id: uid('n'), at, text: `New lead from ${srcLabel(input.source)}: ${lead.name}`, leadId: lead.id, agentId, read: false }, ...st.notifications],
        }))
        return lead
      },

      bookViewing: ({ leadInput, listingId, at, mode }) => {
        const lead = get().createLead({ ...leadInput, listingId, source: leadInput.source || 'Website form' })
        const v = { id: uid('V'), leadId: lead.id, listingId, agentId: lead.agentId, at, mode, status: 'Confirmed', feedback: '' }
        const when = new Date(at).toLocaleString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
        set((s) => ({
          viewings: [...s.viewings, v],
          leads: s.leads.map((l) => (l.id === lead.id ? {
            ...l, viewingBooked: true, stage: ['New', 'Contacted', 'Qualified'].includes(l.stage) ? 'Viewing Scheduled' : l.stage,
            timeline: [...l.timeline, { at: now(), kind: 'viewing', text: `Viewing booked online: ${mode === 'video' ? 'video call' : 'in person'}, ${when}`, by: 'Visitor' }],
          } : l)),
          notifications: [{ id: uid('n'), at: now(), text: `Viewing booked: ${lead.name}, ${when}`, leadId: lead.id, agentId: lead.agentId, read: false }, ...s.notifications],
        }))
        return v
      },

      updateLead: (id, patch, event) => set((s) => ({
        leads: s.leads.map((l) => (l.id === id ? {
          ...l, ...patch, lastActivityAt: event ? now() : l.lastActivityAt,
          timeline: event ? [...l.timeline, { at: now(), by: s.session?.agentId || 'manager', ...event }] : l.timeline,
        } : l)),
      })),

      moveStage: (id, stage, lostReason) => {
        const l = get().leads.find((x) => x.id === id)
        if (!l || l.stage === stage) return
        get().updateLead(id, { stage, lostReason: stage === 'Lost' ? lostReason : null }, { kind: 'stage', text: stage === 'Lost' ? `Moved to Lost: ${lostReason}` : `Moved from ${l.stage} to ${stage}` })
      },

      sendMessage: (id, text, channel = 'WhatsApp') => {
        const l = get().leads.find((x) => x.id === id)
        get().updateLead(id, {
          firstReplyAt: l.firstReplyAt || now(),
          stage: l.stage === 'New' ? 'Contacted' : l.stage,
        }, { kind: 'message', text: `${channel} message: “${text.length > 120 ? text.slice(0, 117) + '…' : text}”` })
      },

      addNote: (id, text) => get().updateLead(id, {}, { kind: 'note', text }),
      addTask: (id, text, due) => set((s) => ({ leads: s.leads.map((l) => (l.id === id ? { ...l, tasks: [...l.tasks, { id: uid('T'), text, due, done: false }] } : l)) })),
      toggleTask: (id, taskId) => set((s) => ({ leads: s.leads.map((l) => (l.id === id ? { ...l, tasks: l.tasks.map((t) => (t.id === taskId ? { ...t, done: !t.done } : t)) } : l)) })),
      setScoreOverride: (id, label) => get().updateLead(id, { override: label || null }, { kind: 'note', text: label ? `Score set to ${label} by agent` : 'Score returned to AI suggestion' }),
      reassign: (id, agentId) => get().updateLead(id, { agentId }, { kind: 'note', text: `Reassigned to ${agents.find((a) => a.id === agentId)?.name}` }),

      setViewing: (vid, patch) => set((s) => ({ viewings: s.viewings.map((v) => (v.id === vid ? { ...v, ...patch } : v)) })),

      // ---- listings created in the back office (SAL-22)
      addListing: (listing) => {
        const next = [...get().customListings, listing]
        if (!fitsStorage({ ...get(), customListings: next })) return false
        set({ customListings: next })
        return true
      },
      updateListing: (id, patch) => {
        const next = get().customListings.map((l) => (l.id === id ? { ...l, ...patch } : l))
        if (!fitsStorage({ ...get(), customListings: next })) return false
        set({ customListings: next })
        return true
      },
      deleteListing: (id) => set((s) => ({ customListings: s.customListings.filter((l) => l.id !== id) })),

      setListingStatus: (id, status) => set((s) => ({ statusOverrides: { ...s.statusOverrides, [id]: status } })),

      markAllRead: () => set((s) => ({ notifications: s.notifications.map((n) => ({ ...n, read: true })) })),
      markRead: (nid) => set((s) => ({ notifications: s.notifications.map((n) => (n.id === nid ? { ...n, read: true } : n)) })),

      login: (session) => set({ session }),
      logout: () => set({ session: null }),

      resetDemo: () => {
        const session = get().session
        set({ ...initial(), session })
        get().toast('Demo data restored to the starting state.')
      },
    }),
    {
      name: 'estatesphere-sales-demo-v1',
      partialize: (s) => { const { toasts, ...rest } = s; return rest },
    },
  ),
)

// Browser storage holds about 5 MB; photos are the heavy part. Refuse a save that would not fit instead of failing silently.
function fitsStorage(state) {
  try {
    const { toasts, ...rest } = state
    const size = JSON.stringify(Object.fromEntries(Object.entries(rest).filter(([, v]) => typeof v !== 'function'))).length
    return size < 4_400_000
  } catch { return false }
}

// keep the shared listings array in step with the store (on load and after every change)
registerCustomListings(useStore.getState().customListings)
useStore.subscribe((s, prev) => { if (s.customListings !== prev.customListings) registerCustomListings(s.customListings) })

export const useListing = (l) => {
  const status = useStore((s) => s.statusOverrides[l?.id])
  return l ? { ...l, status: status || l.status } : l
}
export const allListings = () => listings
