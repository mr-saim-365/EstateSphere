// Demo listings. Images and 3D tours are original renders generated for this project.
const M = '/media'
const aptPhotos = (set) => ['living', 'kitchen', 'master', 'bath'].map((r) => `${M}/${set}/photo-${r}.jpg`)
const tourPhotos = (set, rooms) => rooms.map((r) => `${M}/${set}/photo-${r}.jpg`)
const APT = ['living', 'kitchen', 'master', 'bedroom2', 'bath']
// Real photos supplied by the owner live in public/HomeImages/<listing title>/
const photoDir = (folder) => (file) => encodeURI(`/HomeImages/${folder}/${file}`)
const skyline = photoDir('Skyline Residences, 3-bed apartment')
const HOUSE = ['drawing', 'living', 'kitchen', 'master', 'bedroom2', 'bath', 'bedroom3']

const nearbyLahoreCentral = [
  { kind: 'school', name: 'Lahore Grammar School, Gulberg', dist: '0.9 km' },
  { kind: 'hospital', name: 'Doctors Hospital', dist: '3.4 km' },
  { kind: 'shop', name: 'MM Alam Road shops', dist: '0.6 km' },
  { kind: 'park', name: 'Jilani Park (Racecourse)', dist: '1.8 km' },
  { kind: 'transport', name: 'Orange Line, Lakshmi station', dist: '4.2 km' },
]

export const listings = [
  {
    id: 'ES-LHR-1042', slug: 'skyline-residences-gulberg-3-bed',
    title: 'Skyline Residences, 3-bed apartment', type: 'Apartment', purpose: 'sale', price: 68000000,
    city: 'Lahore', area: 'Gulberg III', address: 'Skyline Residences, Main Boulevard, Gulberg III, Lahore',
    beds: 3, baths: 3, sizeSqft: 2150, sizeLabel: '2,150 sq ft', parking: 2, yearBuilt: 2023, furnished: false,
    status: 'Available', tourId: 't-city', agentId: 'ayesha-siddiqui', featured: true, listedAt: '2026-11-28',
    realPhotos: true,
    cover: skyline('LivingRoom.avif'),
    images: [
      `${M}/t-city/ext-building.jpg`,
      ...['FullKitchen.avif', 'Bedroom1.avif', 'Bedroom2.avif', 'FullBathroom.avif'].map(skyline),
      `${M}/t-city/ext-street.jpg`, `${M}/t-city/ext-tower.jpg`, `${M}/t-city/aerial-view.jpg`, `${M}/t-city/aerial-top.jpg`,
    ],
    amenities: ['Lift', '24/7 security', 'Gym', 'Backup power', 'Rooftop terrace', 'Covered parking', 'City view'],
    highlights: ['Corner unit on the 14th floor', 'Floor-to-ceiling windows on two sides', 'Walking distance to MM Alam Road'],
    description: 'A bright corner apartment on the 14th floor of Skyline Residences, with floor-to-ceiling glass on two sides of the living room and a calm, dark-panelled feature wall. The open kitchen has an island with seating for three and full-height storage. Both bedrooms face away from the boulevard, so evenings stay quiet. The building has a staffed lobby, a gym, a rooftop terrace and full power backup.',
    lat: 31.512, lng: 74.344, nearby: nearbyLahoreCentral,
    priceHistory: [{ date: '2026-09-01', price: 71000000 }, { date: '2026-11-28', price: 68000000 }],
    openHouse: '2026-12-13T15:00',
  },
  {
    id: 'ES-LHR-1051', slug: 'garden-court-dha-phase-6-1-kanal',
    title: 'Garden Court, 1 kanal family home', type: 'House', purpose: 'sale', price: 95000000,
    city: 'Lahore', area: 'DHA Phase 6', address: 'Street 12, Sector C, DHA Phase 6, Lahore',
    beds: 5, baths: 6, sizeSqft: 4500, sizeLabel: '1 kanal', parking: 3, yearBuilt: 2021, furnished: false,
    status: 'Available', tourId: 't-garden', agentId: 'hamza-qureshi', featured: true, listedAt: '2026-11-20',
    cover: `${M}/exteriors/house-0.jpg`, images: tourPhotos('t-garden', HOUSE),
    amenities: ['Lawn', 'Servant quarter', 'Solar panels', 'Security', 'Garage', 'Double-glazed windows'],
    highlights: ['Separate drawing room and family lounge', 'Solar system with net metering', 'Park facing'],
    description: 'A well-kept 1 kanal home facing a community park in Sector C. The ground floor separates a formal drawing room from a family lounge that opens to the kitchen, so guests and daily life never collide. Three bedrooms sit on the ground floor, including the master with an attached bath. Built in 2021 with double glazing and a 10 kW solar system.',
    lat: 31.477, lng: 74.455,
    nearby: [
      { kind: 'school', name: 'Beaconhouse, DHA Phase 6', dist: '1.1 km' },
      { kind: 'hospital', name: 'National Hospital DHA', dist: '2.7 km' },
      { kind: 'shop', name: 'DHA Phase 6 Main Boulevard', dist: '1.4 km' },
      { kind: 'park', name: 'Sector C park', dist: '0.1 km' },
      { kind: 'mosque', name: 'Sector C mosque', dist: '0.3 km' },
    ],
    priceHistory: [{ date: '2026-11-20', price: 95000000 }],
  },
  {
    id: 'ES-KHI-2013', slug: 'marina-view-clifton-3-bed',
    title: 'Marina View, sea-facing 3-bed', type: 'Apartment', purpose: 'sale', price: 52000000,
    city: 'Karachi', area: 'Clifton Block 2', address: 'Marina View Towers, Block 2, Clifton, Karachi',
    beds: 3, baths: 3, sizeSqft: 1950, sizeLabel: '1,950 sq ft', parking: 1, yearBuilt: 2022, furnished: false,
    status: 'Available', tourId: 't-marina', agentId: 'sana-mirza', featured: true, listedAt: '2026-11-25',
    cover: `${M}/exteriors/midrise-0.jpg`, images: tourPhotos('t-marina', APT),
    amenities: ['Lift', 'Sea view', 'Security', 'Backup power', 'Pool', 'Gym'],
    highlights: ['Marble floors throughout', 'Sea breeze through the living room', 'Pool and gym in the building'],
    description: 'A light, marble-floored apartment a short walk from the Clifton seafront. The living room catches the sea breeze through a wide window, and the kitchen has a long island for family meals. The building has a pool, a gym and full backup power. Popular with overseas buyers: Sana offers live video viewings in the evening for UK and Gulf time zones.',
    lat: 24.817, lng: 67.03,
    nearby: [
      { kind: 'school', name: 'Karachi Grammar School, Clifton', dist: '2.2 km' },
      { kind: 'hospital', name: 'South City Hospital', dist: '1.6 km' },
      { kind: 'shop', name: 'Dolmen Mall Clifton', dist: '1.9 km' },
      { kind: 'park', name: 'Bagh Ibne Qasim', dist: '1.2 km' },
    ],
    priceHistory: [{ date: '2026-11-25', price: 52000000 }],
  },
  {
    id: 'ES-ISB-3007', slug: 'oakwood-villa-bahria-enclave',
    title: 'Oakwood Villa, 1 kanal', type: 'House', purpose: 'sale', price: 79000000,
    city: 'Islamabad', area: 'Bahria Enclave', address: 'Sector H, Bahria Enclave, Islamabad',
    beds: 5, baths: 5, sizeSqft: 4500, sizeLabel: '1 kanal', parking: 2, yearBuilt: 2024, furnished: true,
    status: 'Under offer', tourId: 't-oakwood', agentId: 'bilal-ahmed', featured: true, listedAt: '2026-10-30',
    cover: `${M}/exteriors/house-1.jpg`, images: tourPhotos('t-oakwood', HOUSE),
    amenities: ['Hill view', 'Furnished', 'Lawn', 'Security', 'Solar panels', 'Garage'],
    highlights: ['Fully furnished, ready to move in', 'Margalla hill views from the lounge', 'Oak floors and slatted feature walls'],
    description: 'A furnished, nearly new villa with warm oak floors and views towards the Margalla hills. The drawing room and family lounge connect through a wide opening, and the kitchen sits at the quiet end of the house. Sold with furniture and appliances, so it suits buyers relocating to Islamabad who want to move in at once.',
    lat: 33.719, lng: 73.216,
    nearby: [
      { kind: 'school', name: 'Bahria Enclave school', dist: '1.5 km' },
      { kind: 'hospital', name: 'Bahria International Hospital', dist: '6.8 km' },
      { kind: 'park', name: 'Sector H park', dist: '0.4 km' },
      { kind: 'mosque', name: 'Grand Jamia Mosque, Enclave', dist: '2.0 km' },
    ],
    priceHistory: [{ date: '2026-10-30', price: 82000000 }, { date: '2026-11-18', price: 79000000 }],
  },
  {
    id: 'ES-LHR-1063', slug: 'furnished-2-bed-near-jilani-park',
    title: 'Furnished 2-bed near Jilani Park', type: 'Apartment', purpose: 'rent', price: 280000,
    city: 'Lahore', area: 'Gulberg II', address: 'Park Lane Apartments, Gulberg II, Lahore',
    beds: 2, baths: 2, sizeSqft: 1400, sizeLabel: '1,400 sq ft', parking: 1, yearBuilt: 2020, furnished: true,
    status: 'Available', tourId: null, agentId: 'ayesha-siddiqui', featured: true, listedAt: '2026-12-02',
    cover: `${M}/exteriors/midrise-1.jpg`, images: aptPhotos('p-coastal'),
    amenities: ['Furnished', 'Lift', 'Security', 'Backup power', 'Near park'],
    highlights: ['Five minutes walk to Jilani Park', 'Fully furnished with appliances', 'Available from 1 January'],
    description: 'A furnished two-bedroom apartment a short walk from Jilani Park. Soft blue and sand tones, an open kitchen and a living room with a slatted feature wall. Rent includes maintenance and a covered parking space. Suits a couple or a small family who want to move in without buying furniture.',
    lat: 31.532, lng: 74.337, nearby: nearbyLahoreCentral,
    priceHistory: [{ date: '2026-12-02', price: 280000 }],
  },
  {
    id: 'ES-ISB-3012', slug: 'f-11-one-bed-apartment',
    title: 'Compact 1-bed apartment, F-11 Markaz', type: 'Apartment', purpose: 'rent', price: 120000,
    city: 'Islamabad', area: 'F-11', address: 'Silver Oaks, F-11 Markaz, Islamabad',
    beds: 1, baths: 1, sizeSqft: 780, sizeLabel: '780 sq ft', parking: 1, yearBuilt: 2019, furnished: false,
    status: 'Available', tourId: null, agentId: 'bilal-ahmed', featured: false, listedAt: '2026-11-30',
    cover: `${M}/exteriors/tower-2.jpg`, images: aptPhotos('p-stone'),
    amenities: ['Lift', 'Security', 'Backup power', 'Gym'],
    highlights: ['Above F-11 Markaz shops and cafes', 'Stone-tiled floors', 'Low maintenance charges'],
    description: 'A compact one-bedroom on the 6th floor above F-11 Markaz. Large-format stone tiles, a dark-topped kitchen counter and plenty of light. Shops, cafes and pharmacies are downstairs.',
    lat: 33.684, lng: 72.988,
    nearby: [
      { kind: 'shop', name: 'F-11 Markaz', dist: '0.1 km' },
      { kind: 'hospital', name: 'Shifa International Hospital', dist: '4.0 km' },
      { kind: 'park', name: 'F-11 sector park', dist: '0.7 km' },
    ],
    priceHistory: [{ date: '2026-11-30', price: 120000 }],
  },
  {
    id: 'ES-LHR-1070', slug: 'bahria-town-lahore-10-marla-house',
    title: '10 marla house, Bahria Town', type: 'House', purpose: 'sale', price: 34000000,
    city: 'Lahore', area: 'Bahria Town', address: 'Sector C, Bahria Town, Lahore',
    beds: 4, baths: 4, sizeSqft: 2250, sizeLabel: '10 marla', parking: 2, yearBuilt: 2018, furnished: false,
    status: 'Available', tourId: null, agentId: 'hamza-qureshi', featured: false, listedAt: '2026-11-12',
    cover: `${M}/exteriors/house-2.jpg`, images: aptPhotos('p-family'),
    amenities: ['Lawn', 'Security', 'Garage', 'Near mosque'],
    highlights: ['Near the Bahria Town grand mosque', 'New kitchen fitted in 2025'],
    description: 'A family house on a quiet street in Sector C, with a small front lawn, a renovated kitchen and four bedrooms across two floors. Close to schools, the commercial area and the grand mosque.',
    lat: 31.365, lng: 74.184,
    nearby: [
      { kind: 'mosque', name: 'Grand Jamia Mosque, Bahria Town', dist: '1.2 km' },
      { kind: 'school', name: 'Bahria Town School', dist: '0.8 km' },
      { kind: 'shop', name: 'Sector C commercial', dist: '0.5 km' },
    ],
    priceHistory: [{ date: '2026-08-05', price: 36500000 }, { date: '2026-11-12', price: 34000000 }],
  },
  {
    id: 'ES-LHR-1075', slug: 'dha-phase-9-prism-corner-plot',
    title: 'Corner plot, 1 kanal, DHA Phase 9 Prism', type: 'Plot', purpose: 'sale', price: 29000000,
    city: 'Lahore', area: 'DHA Phase 9 Prism', address: 'Block J, DHA Phase 9 Prism, Lahore',
    beds: 0, baths: 0, sizeSqft: 4500, sizeLabel: '1 kanal', parking: 0, yearBuilt: null, furnished: false,
    status: 'Available', tourId: null, agentId: 'hamza-qureshi', featured: false, listedAt: '2026-11-22',
    cover: `${M}/exteriors/plot-0.jpg`, images: [`${M}/exteriors/plot-0.jpg`],
    amenities: ['Corner', 'Possession', 'Boundary wall', 'Near park'],
    highlights: ['Corner plot with possession', 'Boundary wall already built', 'All dues clear'],
    description: 'A 1 kanal corner plot in Block J with possession, a boundary wall and all dues cleared. Ready to build. Hamza can share contractor estimates for a typical 1 kanal house on request.',
    lat: 31.493, lng: 74.519,
    nearby: [{ kind: 'park', name: 'Block J park', dist: '0.2 km' }, { kind: 'transport', name: 'Ring Road access', dist: '2.5 km' }],
    priceHistory: [{ date: '2026-11-22', price: 29000000 }],
  },
  {
    id: 'ES-ISB-3020', slug: 'blue-area-commercial-floor',
    title: 'Office floor, Blue Area', type: 'Commercial', purpose: 'rent', price: 1450000,
    city: 'Islamabad', area: 'Blue Area', address: 'Jinnah Avenue, Blue Area, Islamabad',
    beds: 0, baths: 4, sizeSqft: 6200, sizeLabel: '6,200 sq ft', parking: 12, yearBuilt: 2017, furnished: false,
    status: 'Available', tourId: null, agentId: 'zara-hussain', featured: false, listedAt: '2026-11-15',
    cover: `${M}/exteriors/commercial-0.jpg`, images: [`${M}/exteriors/commercial-0.jpg`, ...aptPhotos('p-charcoal').slice(0, 2)],
    amenities: ['Lift', 'Central air conditioning', 'Backup power', 'Parking', 'Security'],
    highlights: ['Full floor on Jinnah Avenue', '12 reserved parking spaces', 'Fit-out allowance negotiable'],
    description: 'A full open-plan office floor on Jinnah Avenue with central air conditioning, full power backup and twelve reserved parking spaces. Suitable for a software house, bank branch or regional office.',
    lat: 33.713, lng: 73.061,
    nearby: [{ kind: 'transport', name: 'Metro bus, Blue Area', dist: '0.3 km' }, { kind: 'shop', name: 'Centaurus Mall', dist: '2.1 km' }],
    priceHistory: [{ date: '2026-11-15', price: 1450000 }],
  },
  {
    id: 'ES-KHI-2021', slug: 'dha-phase-8-sea-facing-4-bed',
    title: 'Sea-facing 4-bed apartment, DHA Phase 8', type: 'Apartment', purpose: 'sale', price: 115000000,
    city: 'Karachi', area: 'DHA Phase 8', address: 'Emaar Crescent Bay area, DHA Phase 8, Karachi',
    beds: 4, baths: 5, sizeSqft: 3400, sizeLabel: '3,400 sq ft', parking: 2, yearBuilt: 2024, furnished: false,
    status: 'Available', tourId: null, agentId: 'sana-mirza', featured: true, listedAt: '2026-12-01',
    cover: `${M}/exteriors/tower-2.jpg`, images: aptPhotos('p-charcoal'),
    amenities: ['Sea view', 'Pool', 'Gym', 'Lift', 'Concierge', 'Backup power'],
    highlights: ['Uninterrupted sea view', 'Private lift lobby', 'Handover in 2024'],
    description: 'A large four-bedroom apartment with an uninterrupted sea view, charcoal stone floors and a private lift lobby. The building offers a concierge, a pool and a gym. A 3D tour is being prepared.',
    lat: 24.784, lng: 67.061,
    nearby: [{ kind: 'park', name: 'Seaside promenade', dist: '0.2 km' }, { kind: 'shop', name: 'Ocean Mall', dist: '5.5 km' }],
    priceHistory: [{ date: '2026-12-01', price: 115000000 }],
  },
  {
    id: 'ES-ISB-3026', slug: 'bahria-enclave-3-bed-apartment-rent',
    title: '3-bed apartment for rent, Bahria Enclave', type: 'Apartment', purpose: 'rent', price: 210000,
    city: 'Islamabad', area: 'Bahria Enclave', address: 'The Galleria, Bahria Enclave, Islamabad',
    beds: 3, baths: 3, sizeSqft: 1750, sizeLabel: '1,750 sq ft', parking: 1, yearBuilt: 2021, furnished: false,
    status: 'Available', tourId: null, agentId: 'bilal-ahmed', featured: false, listedAt: '2026-11-26',
    cover: `${M}/exteriors/midrise-0.jpg`, images: aptPhotos('p-blush'),
    amenities: ['Lift', 'Security', 'Hill view', 'Near park'],
    highlights: ['Warm, light interiors', 'Walk to Enclave park'],
    description: 'A warm three-bedroom apartment with hill views and soft, light finishes. A short walk to the Enclave park and the Galleria shops.',
    lat: 33.723, lng: 73.221,
    nearby: [{ kind: 'park', name: 'Enclave park', dist: '0.4 km' }, { kind: 'shop', name: 'The Galleria', dist: '0.1 km' }],
    priceHistory: [{ date: '2026-11-26', price: 210000 }],
  },
  {
    id: 'ES-KHI-2030', slug: 'bahria-town-karachi-5-marla-plot',
    title: '5 marla plot, Bahria Town Karachi', type: 'Plot', purpose: 'sale', price: 8500000,
    city: 'Karachi', area: 'Bahria Town Karachi', address: 'Precinct 12, Bahria Town Karachi',
    beds: 0, baths: 0, sizeSqft: 1125, sizeLabel: '5 marla', parking: 0, yearBuilt: null, furnished: false,
    status: 'Sold', tourId: null, agentId: 'sana-mirza', featured: false, listedAt: '2026-09-10',
    cover: `${M}/exteriors/plot-1.jpg`, images: [`${M}/exteriors/plot-1.jpg`],
    amenities: ['Possession', 'Near park'],
    highlights: ['Possession plot', 'Close to the main boulevard'],
    description: 'A 5 marla possession plot in Precinct 12, close to the main boulevard and a community park.',
    lat: 25.001, lng: 67.306,
    nearby: [{ kind: 'park', name: 'Precinct 12 park', dist: '0.3 km' }],
    priceHistory: [{ date: '2026-09-10', price: 8500000 }],
  },
  {
    id: 'ES-LHR-1081', slug: 'gulberg-office-space',
    title: 'Office space, Gulberg', type: 'Commercial', purpose: 'sale', price: 41000000,
    city: 'Lahore', area: 'Gulberg III', address: 'Main Boulevard, Gulberg III, Lahore',
    beds: 0, baths: 2, sizeSqft: 2400, sizeLabel: '2,400 sq ft', parking: 3, yearBuilt: 2016, furnished: false,
    status: 'Available', tourId: null, agentId: 'zara-hussain', featured: false, listedAt: '2026-11-08',
    cover: `${M}/exteriors/commercial-2.jpg`, images: [`${M}/exteriors/commercial-2.jpg`, ...aptPhotos('p-stone').slice(0, 2)],
    amenities: ['Lift', 'Backup power', 'Parking', 'Security'],
    highlights: ['Main Boulevard frontage', 'Rented until June 2027 to a bank'],
    description: 'A 2,400 sq ft office on the Main Boulevard, currently rented to a bank until June 2027. A good choice for investors looking for steady rental income.',
    lat: 31.516, lng: 74.35, nearby: nearbyLahoreCentral,
    priceHistory: [{ date: '2026-11-08', price: 41000000 }],
  },
  {
    id: 'ES-ISB-3031', slug: 'f-7-1-kanal-house',
    title: '1 kanal house, F-7/2', type: 'House', purpose: 'sale', price: 145000000,
    city: 'Islamabad', area: 'F-7', address: 'Street 21, F-7/2, Islamabad',
    beds: 5, baths: 6, sizeSqft: 4500, sizeLabel: '1 kanal', parking: 3, yearBuilt: 2015, furnished: false,
    status: 'Available', tourId: null, agentId: 'bilal-ahmed', featured: false, listedAt: '2026-11-03',
    cover: `${M}/exteriors/house-0.jpg`, images: aptPhotos('p-oak'),
    amenities: ['Lawn', 'Hill view', 'Servant quarter', 'Security', 'Garage'],
    highlights: ['Quiet street in F-7/2', 'Mature garden'],
    description: 'A solid 1 kanal house on a quiet street in F-7/2 with a mature garden and Margalla views from the upper floor.',
    lat: 33.7215, lng: 73.056,
    nearby: [{ kind: 'shop', name: 'Jinnah Super Market', dist: '0.9 km' }, { kind: 'school', name: 'Islamabad Model College', dist: '1.0 km' }],
    priceHistory: [{ date: '2026-11-03', price: 145000000 }],
  },
]

// Listings created in the back office (kept in the demo store) are appended to this same array,
// so every page that imports `listings` sees them without further changes.
const BASE_COUNT = listings.length
export function registerCustomListings(custom) {
  listings.splice(BASE_COUNT, listings.length - BASE_COUNT, ...custom)
}

/** Best interior shot for a listing: a real photo when the owner supplied them, otherwise the rendered living room. */
export const interiorPhoto = (l) => (l.realPhotos ? l.cover : l.tourId ? `${M}/${l.tourId}/photo-${l.type === 'House' ? 'drawing' : 'living'}.jpg` : l.images[0])

export const listingBySlug = (slug) => listings.find((l) => l.slug === slug)
export const listingById = (id) => listings.find((l) => l.id === id)

export const CITIES = ['Lahore', 'Karachi', 'Islamabad']
export const TYPES = ['Apartment', 'House', 'Plot', 'Commercial']
export const AMENITIES = ['Furnished', 'Lift', 'Security', 'Backup power', 'Gym', 'Pool', 'Lawn', 'Solar panels', 'Sea view', 'Hill view', 'Near park']

// Apartments lead with an interior photo; the building exterior moves to the end of the gallery.
listings.forEach((l) => {
  if (l.type === 'Apartment' && !l.realPhotos && l.images.length > 1) {
    const ext = l.cover
    l.cover = l.images[0]
    l.images = [...l.images.slice(1), ext]
  }
})
