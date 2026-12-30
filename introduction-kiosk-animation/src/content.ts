/** Every word, name and number on the site. Edit here; the pages pick it up. */

export const shows = [
  { year: 2025, count: 50 },
  { year: 2026, count: 101 },
]

export const modules = ['Calendar', 'Requests', 'Product Demos', 'Shipments', 'Action Items', 'Product Map', 'Customers & Partners', 'Feedback']

export const steps = [
  { title: 'Request', text: 'Open vshows.visteon.com and raise a new Tech Show request.' },
  { title: 'Plan', text: 'See it on the calendar and track the action items.' },
  { title: 'Prepare', text: 'Choose product demos and follow their shipments.' },
  { title: 'Review', text: 'Collect feedback and see the impact on the dashboard.' },
]

export const ahead = [
  { title: 'Reminders', text: 'A reminder one hour before each Tech Show.' },
  { title: 'Requester check-in', text: 'The requester starts the check-in for the show.' },
  { title: 'Participant check-in', text: 'Participants check in with their details.' },
]

/** Visteon technology pointed out on the see-through car: where it sits, and how far its label stands off (in rem). */
export const technology = [
  { name: 'Digital instrument cluster', at: [0.36, 0.93, 1.2], off: [-3, -10] },
  { name: 'Infotainment display', at: [0, 0.8, 1.06], off: [-12, -6.5] },
  { name: 'SmartCore™ domain controller', at: [0, 0.54, 1.47], off: [5.5, -11] },
  { name: 'Driver assistance sensor', at: [0, 0.45, 2.27], off: [5, -4.5] },
  { name: 'Wireless battery management', at: [0.55, 0.27, -0.85], off: [-3, 13] },
] as const

/** In order of hierarchy, left to right. */
export const team = [
  { group: 'Project Visionary', members: ['Sabaree Sastha K P'] },
  { group: 'Expert Advisors', members: ['Ron Gipson', 'Vignesh Varadarajan', 'Vijayakumar Sundararajan', 'Sivakumar Yeddanapudi'] },
  {
    group: 'Design & Development',
    members: ['Atharva Patil', 'Pandurang Chavan', 'Shrii Sudhan Kannan', 'Shruti Tikode', 'Abilash Sivakumar', 'Naga Sahithi Alla'],
  },
  { group: 'Infrastructure & Operations', members: ['Babu Thannasi', 'Hemant Mistry', 'Shanmukha', 'Sriram Padi'] },
  { group: 'Communications & Promotion', members: ['Emma', 'Denisa'] },
]
