// Pre-filled prompt starters for the Request Composer textarea.
// Selecting one only populates the input — analysis always runs against the live Flask API.
export const SAMPLE_REQUESTS = [
  {
    id: 'bakery',
    label: 'Bakery Website',
    tag: 'E-commerce',
    text: 'I need a modern website for my artisan bakery. It should be simple, attractive, mobile-friendly, and ready ASAP. Customers should be able to browse our daily menu, view cake photos, and maybe place custom orders online.',
  },
  {
    id: 'fitness',
    label: 'Fitness Coaching App',
    tag: 'Mobile App',
    text: 'We want to build an app for our personal training studio where clients can book sessions, track workouts, and message coaches. It needs to feel premium and fast. We also want some kind of monthly subscription payment eventually.',
  },
  {
    id: 'crm',
    label: 'Internal Sales Portal',
    tag: 'SaaS Dashboard',
    text: 'Our team currently tracks leads in spreadsheets and it is getting messy. Build us a clean web dashboard to manage leads, assign reps, and see monthly conversion stats. Needs login for 15 staff members before Q3 starts.',
  },
]
