// Demo agents. All people are fictional.
export const agents = [
  {
    id: 'ayesha-siddiqui', name: 'Ayesha Siddiqui', role: 'Senior agent', city: 'Lahore',
    areas: ['Gulberg', 'Model Town', 'Cantt'], languages: ['English', 'Urdu', 'Punjabi'],
    phone: '+92 300 111 2041', email: 'ayesha@estatesphere.demo', tone: '#1E2A3D', joined: 2017,
    sold: 84, rating: 4.9,
    bio: 'Ayesha has spent eight years matching families with apartments and townhouses in central Lahore. She is known for honest pricing advice and for getting buyers through paperwork without surprises.',
    availability: { days: [1, 2, 3, 4, 5, 6], from: 10, to: 18 },
  },
  {
    id: 'hamza-qureshi', name: 'Hamza Qureshi', role: 'Agent, DHA and Bahria', city: 'Lahore',
    areas: ['DHA', 'Bahria Town'], languages: ['English', 'Urdu'],
    phone: '+92 321 450 7712', email: 'hamza@estatesphere.demo', tone: '#6C5E55', joined: 2019,
    sold: 52, rating: 4.8,
    bio: 'Hamza focuses on houses and plots in DHA and Bahria Town. Before joining EstateSphere he worked in construction, so he can walk you through build quality as well as price.',
    availability: { days: [1, 2, 3, 4, 5, 6], from: 11, to: 19 },
  },
  {
    id: 'sana-mirza', name: 'Sana Mirza', role: 'Senior agent, Karachi', city: 'Karachi',
    areas: ['Clifton', 'DHA', 'Bahria Town Karachi'], languages: ['English', 'Urdu', 'Sindhi'],
    phone: '+92 333 870 2290', email: 'sana@estatesphere.demo', tone: '#4F6D74', joined: 2016,
    sold: 97, rating: 4.9,
    bio: 'Sana leads our Karachi desk and specialises in sea-facing apartments in Clifton and DHA. Many of her buyers are overseas Pakistanis who complete most of the journey through 3D tours and video viewings.',
    availability: { days: [1, 2, 3, 4, 5, 6], from: 10, to: 18 },
  },
  {
    id: 'bilal-ahmed', name: 'Bilal Ahmed', role: 'Agent, Islamabad', city: 'Islamabad',
    areas: ['F-7', 'F-11', 'E-11', 'Bahria Enclave'], languages: ['English', 'Urdu', 'Pashto'],
    phone: '+92 345 220 6610', email: 'bilal@estatesphere.demo', tone: '#4C6A5B', joined: 2020,
    sold: 41, rating: 4.7,
    bio: 'Bilal covers the Islamabad sectors and Bahria Enclave, with a focus on rentals for diplomats and NGO staff as well as family homes for sale.',
    availability: { days: [1, 2, 3, 4, 5], from: 9, to: 17 },
  },
  {
    id: 'zara-hussain', name: 'Zara Hussain', role: 'Commercial lead', city: 'Islamabad',
    areas: ['Blue Area', 'Gulberg Lahore'], languages: ['English', 'Urdu'],
    phone: '+92 302 515 9087', email: 'zara@estatesphere.demo', tone: '#8A6635', joined: 2018,
    sold: 36, rating: 4.8,
    bio: 'Zara handles offices, retail floors and commercial plots. She helps companies compare fit-out costs, lease terms and footfall before they commit.',
    availability: { days: [1, 2, 3, 4, 5], from: 10, to: 18 },
  },
]

export const agentById = (id) => agents.find((a) => a.id === id)
export const initials = (name) => name.split(' ').map((p) => p[0]).slice(0, 2).join('')
