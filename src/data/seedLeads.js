const srcLabel = (s) => (/^[A-Z0-9]{2}/.test(s) ? s : s.toLowerCase())
// Demo leads, generated relative to "now" so the back office always looks current.
const MIN = 60e3, HOUR = 36e5, DAY = 864e5

const raw = [
  { name: 'Omar Farooq', phone: '+92 300 455 1290', email: 'omar.f@example.com', source: '3D tour', stage: 'New', listingId: 'ES-LHR-1042', agentId: 'ayesha-siddiqui', created: 18 * MIN, budget: 70000000, timeline: 'Within 3 months', message: 'Is the price final? We liked the kitchen and the view. Can we see it this weekend?', tourRooms: [['living', 'Living room', 96], ['kitchen', 'Kitchen & dining', 71], ['master', 'Master bedroom', 44], ['bedroom2', 'Second bedroom', 22], ['bath', 'Bathroom', 15]], noReply: true },
  { name: 'Nida Hassan', phone: '+92 321 778 9034', email: 'nida.h@example.com', source: 'AI concierge', stage: 'New', listingId: 'ES-LHR-1063', agentId: 'ayesha-siddiqui', created: 47 * MIN, budget: 300000, timeline: 'Next month', message: 'Looking for a furnished 2-bed near the park for my family from January.', noReply: true, chat: true },
  { name: 'Kamran Shah', phone: '+44 7700 900 412', email: 'kamran.shah@example.co.uk', source: 'Website form', stage: 'Contacted', listingId: 'ES-KHI-2013', agentId: 'sana-mirza', created: 5 * HOUR, firstReply: 9, budget: 50000000, timeline: 'This year', message: 'I am in London. Can you arrange a video viewing in the evening, UK time?', tourRooms: [['living', 'Living room', 60], ['kitchen', 'Kitchen & dining', 35]] },
  { name: 'Saima Tariq', phone: '+92 333 109 4421', email: 'saima.t@example.com', source: 'Portal', stage: 'Qualified', listingId: 'ES-LHR-1051', agentId: 'hamza-qureshi', created: 2 * DAY, firstReply: 14, budget: 90000000, timeline: 'Within 3 months', message: 'Interested in DHA Phase 6, 1 kanal. Need 5 bedrooms.' },
  { name: 'Adeel Butt', phone: '+92 300 662 7781', email: '', source: 'Phone', stage: 'Viewing Scheduled', listingId: 'ES-LHR-1051', agentId: 'hamza-qureshi', created: 3 * DAY, firstReply: 2, budget: 100000000, timeline: 'Now', message: 'Called about the Garden Court house.', viewingIn: 26 * HOUR, tourRooms: [['drawing', 'Drawing room', 40], ['living', 'Family lounge', 55], ['kitchen', 'Kitchen', 38], ['master', 'Master bedroom', 30], ['bath', 'Master bath', 12]] },
  { name: 'Hina Malik', phone: '+92 345 900 1188', email: 'hina.m@example.com', source: 'Website form', stage: 'Viewing Scheduled', listingId: 'ES-ISB-3026', agentId: 'bilal-ahmed', created: 2 * DAY, firstReply: 6, budget: 200000, timeline: 'Next month', message: 'Can I see the apartment on Saturday morning?', viewingIn: 3 * HOUR },
  { name: 'Rizwan Akhtar', phone: '+971 50 123 4567', email: 'rizwan@example.ae', source: '3D tour', stage: 'Viewing Done', listingId: 'ES-ISB-3007', agentId: 'bilal-ahmed', created: 9 * DAY, firstReply: 4, budget: 80000000, timeline: 'Within 3 months', message: 'Watched the tour twice. Is the furniture included in the price?', tourRooms: [['drawing', 'Drawing room', 80], ['living', 'Family lounge', 64], ['kitchen', 'Kitchen', 41], ['master', 'Master bedroom', 52], ['bedroom2', 'Bedroom 2', 20], ['bedroom3', 'Bedroom 3', 18]], feedback: 'Liked the layout and views. Wants a small reduction for the furniture.' },
  { name: 'Mehwish Iqbal', phone: '+92 302 441 8890', email: 'mehwish.i@example.com', source: 'Referral', stage: 'Offer', listingId: 'ES-ISB-3007', agentId: 'bilal-ahmed', created: 14 * DAY, firstReply: 3, budget: 78000000, timeline: 'Now', message: 'Referred by Faisal R. Ready to make an offer.', offer: 77000000 },
  { name: 'Tahir Mehmood', phone: '+92 300 210 3344', email: 'tahir.m@example.com', source: 'Website form', stage: 'Won', listingId: 'ES-KHI-2030', agentId: 'sana-mirza', created: 40 * DAY, firstReply: 11, budget: 8500000, timeline: 'Now', message: 'Interested in the 5 marla plot in Precinct 12.', dealValue: 8500000 },
  { name: 'Areeba Khan', phone: '+92 321 556 0912', email: 'areeba.k@example.com', source: 'Social', stage: 'Contacted', listingId: 'ES-LHR-1070', agentId: 'hamza-qureshi', created: 26 * HOUR, firstReply: 38, budget: 30000000, timeline: 'This year', message: 'Is the Bahria Town house still available?' },
  { name: 'Junaid Siddiqui', phone: '+92 333 019 7765', email: 'junaid.s@example.com', source: 'Portal', stage: 'Lost', listingId: 'ES-LHR-1081', agentId: 'zara-hussain', created: 20 * DAY, firstReply: 25, budget: 30000000, timeline: 'Later', message: 'Looking for an office to buy as an investment.', lostReason: 'Budget too low' },
  { name: 'Fatima Zahra', phone: '+92 345 778 2201', email: 'fatima.z@example.com', source: 'AI concierge', stage: 'Qualified', listingId: 'ES-KHI-2021', agentId: 'sana-mirza', created: 30 * HOUR, firstReply: 7, budget: 120000000, timeline: 'Within 3 months', message: 'Need a sea-facing 4-bed. Is there a 3D tour?', chat: true },
  { name: 'Waqas Raza', phone: '+92 300 993 1200', email: 'waqas.r@example.com', source: 'Website form', stage: 'New', listingId: 'ES-ISB-3020', agentId: 'zara-hussain', created: 3 * HOUR, budget: 1400000, timeline: 'Within 3 months', message: 'Software house, 60 people. Need the floor from March. What is the fit-out allowance?', noReply: true },
  { name: 'Sobia Nawaz', phone: '+92 302 118 6643', email: 'sobia.n@example.com', source: 'Website form', stage: 'Contacted', listingId: 'ES-ISB-3012', agentId: 'bilal-ahmed', created: 4 * DAY, firstReply: 21, budget: 110000, timeline: 'Next month', message: 'Is the F-11 apartment available from January?', overdue: true },
]

const AGO = (ms) => new Date(Date.now() - ms).toISOString()
const AT = (ms) => new Date(Date.now() + ms).toISOString()

export function makeSeed() {
  const leads = []
  const viewings = []
  raw.forEach((r, i) => {
    const id = `L-${1000 + i}`
    const created = Date.now() - r.created
    const tl = [{ at: AGO(r.created), kind: 'created', text: `Enquiry received from ${srcLabel(r.source)}`, by: 'System' }]
    tl.push({ at: AGO(r.created - 6e3), kind: 'auto', text: 'Automatic reply sent with listing details', by: 'AI Follow-up Agent' })
    let firstReplyAt = null
    if (!r.noReply) {
      firstReplyAt = new Date(created + (r.firstReply || 10) * MIN).toISOString()
      tl.push({ at: firstReplyAt, kind: 'message', text: 'Agent replied by WhatsApp', by: r.agentId })
    }
    let tour = null
    if (r.tourRooms) {
      tour = {
        opened: true,
        rooms: r.tourRooms.map(([rid, name, s]) => ({ id: rid, name, seconds: s })),
        totalSeconds: r.tourRooms.reduce((a, x) => a + x[2], 0),
        actions: ['Ask the agent'],
      }
      tl.splice(1, 0, { at: AGO(r.created + 4 * MIN), kind: 'tour', text: `Viewed the 3D tour: ${tour.rooms.length} rooms, ${Math.round(tour.totalSeconds / 60)} min`, by: 'Visitor' })
    }
    let viewingBooked = false
    if (r.viewingIn || ['Viewing Done', 'Offer', 'Won'].includes(r.stage)) {
      viewingBooked = true
      const at = r.viewingIn ? AT(r.viewingIn) : AGO(r.created - 2 * DAY)
      viewings.push({ id: `V-${2000 + i}`, leadId: id, listingId: r.listingId, agentId: r.agentId, at, mode: i % 3 === 0 ? 'video' : 'in-person', status: r.viewingIn ? 'Confirmed' : 'Done', feedback: r.feedback || '' })
      tl.push({ at: r.viewingIn ? AGO(r.created - 30 * MIN) : AGO(r.created - 1 * DAY), kind: 'viewing', text: `Viewing booked for ${new Date(at).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })}`, by: r.agentId })
    }
    if (r.feedback) tl.push({ at: AGO(r.created - 3 * DAY), kind: 'note', text: `Viewing feedback: ${r.feedback}`, by: r.agentId })
    if (r.offer) tl.push({ at: AGO(2 * DAY), kind: 'stage', text: `Offer received: PKR ${(r.offer / 1e7).toFixed(2)} crore`, by: r.agentId })
    if (r.stage === 'Won') tl.push({ at: AGO(5 * DAY), kind: 'stage', text: 'Deal closed', by: r.agentId })
    if (r.lostReason) tl.push({ at: AGO(6 * DAY), kind: 'stage', text: `Marked lost: ${r.lostReason}`, by: r.agentId })
    const lastActivityAt = r.overdue ? AGO(3 * DAY) : tl.reduce((m, e) => (e.at > m ? e.at : m), tl[0].at)
    leads.push({
      id, name: r.name, phone: r.phone, email: r.email, source: r.source, stage: r.stage,
      listingId: r.listingId, agentId: r.agentId, budget: r.budget, message: r.message,
      preferredContact: 'WhatsApp',
      requirements: { timeline: r.timeline },
      createdAt: new Date(created).toISOString(), firstReplyAt, lastActivityAt,
      timeline: tl.sort((a, b) => (a.at < b.at ? -1 : 1)), tour, viewingBooked,
      chat: r.chat ? [
        { from: 'visitor', text: r.message },
        { from: 'ai', text: 'I found matching listings and shared them. Could I take your name and number so an agent can arrange a viewing?' },
        { from: 'visitor', text: `${r.name}, ${r.phone}` },
      ] : null,
      notes: [], tasks: r.overdue ? [{ id: `T-${i}`, text: 'Call back about January availability', due: AGO(DAY), done: false }] : [],
      dealValue: r.dealValue || r.offer || null, lostReason: r.lostReason || null,
    })
  })
  return { leads, viewings }
}

export const STAGES = ['New', 'Contacted', 'Qualified', 'Viewing Scheduled', 'Viewing Done', 'Offer', 'Won', 'Lost']
export const LOST_REASONS = ['Budget too low', 'Bought elsewhere', 'Not responding', 'Changed plans', 'Property not suitable']
