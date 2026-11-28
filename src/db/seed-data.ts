export interface SeedKnowledgeDoc {
  slug: string;
  title: string;
  category: string;
  content: string;
  tags: string[];
}

export const KNOWLEDGE_DOCS: SeedKnowledgeDoc[] = [
  {
    slug: 'services-and-pricing',
    title: 'Dental Services & Transparent Pricing',
    category: 'pricing',
    tags: ['price', 'cost', 'cleaning', 'whitening', 'filling', 'crown', 'exam', 'invisalign', 'emergency'],
    content: [
      'BrightSmile Dental offers transparent self-pay pricing with no surprise facility fees:',
      '- New Patient Comprehensive Exam & Digital X-Rays: $125 (includes full mouth digital X-rays, oral cancer screening, and personalized care plan).',
      '- Routine Adult Prophylaxis Cleaning & Polishing: $110.',
      '- Periodontal Deep Cleaning (Scaling & Root Planing): $280 per quadrant.',
      '- Zoom In-Office Teeth Whitening (60 minutes, up to 8 shades brighter): $395.',
      '- Custom Take-Home Whitening Trays & Gel Kit: $180.',
      '- Tooth-Colored Composite Filling: $185 (single surface) to $290 (multi-surface).',
      '- Porcelain Dental Crown: $1,150 (includes digital 3D scan and temporary crown).',
      '- Same-Day Emergency Exam & Limited X-Ray: $95 (applied toward same-day treatment if completed).',
      '- Invisalign Clear Aligner Consultation: Free (includes 3D iTero smile simulation). Comprehensive Invisalign treatment ranges from $3,800 to $5,400.',
    ].join('\n'),
  },
  {
    slug: 'hours-and-location',
    title: 'Clinic Hours, Location & Parking',
    category: 'hours',
    tags: ['hours', 'open', 'location', 'address', 'parking', 'weekend', 'saturday', 'directions'],
    content: [
      'Clinic Address: BrightSmile Dental, 420 Maple Avenue, Suite 210, Austin, TX 78701.',
      'Phone (Front Desk): (512) 555-0148 | Email: care@brightsmile-dental.example.',
      'Operating Hours:',
      '- Monday to Friday: 8:00 AM - 6:00 PM',
      '- Saturday: 9:00 AM - 3:00 PM',
      '- Sunday: Closed',
      'Parking & Transit: Validated 2-hour patient parking is available in the Maple Garage directly behind the building (enter on 5th St). MetroRapid Route 801 stops one block away at Maple & 4th.',
      'Accessibility: Step-free elevator access, ground-floor drop-off lane, and wide treatment suites.',
    ].join('\n'),
  },
  {
    slug: 'insurance-and-financing',
    title: 'Accepted Dental Insurance & Payment Plans',
    category: 'insurance',
    tags: ['insurance', 'ppo', 'delta', 'cigna', 'aetna', 'metlife', 'bcbs', 'membership', 'carecredit', 'payment'],
    content: [
      'BrightSmile Dental is in-network with most major PPO dental insurance plans:',
      '- Delta Dental PPO & Premier',
      '- Cigna DPPO',
      '- Aetna PPO',
      '- MetLife PDP Plus',
      '- BlueCross BlueShield Federal & Texas PPO',
      '- Guardian & Principal PPO',
      'Note: We do not accept Medicaid or HMO/DMO plans at this location.',
      'Uninsured Patients — BrightSmile Wellness Membership ($299/year): Includes 2 routine cleanings, 2 exams, annual digital X-rays, 1 emergency exam, and 15% off all restorative and cosmetic procedures (excludes Invisalign).',
      'Financing: 0% APR financing for 6 or 12 months via CareCredit on balances over $500. Major credit cards, HSA, and FSA cards are accepted.',
    ].join('\n'),
  },
  {
    slug: 'cancellation-and-late-policy',
    title: 'Cancellation, Rescheduling & Late Arrival Policy',
    category: 'policies',
    tags: ['cancel', 'reschedule', 'late', 'fee', 'policy', 'no-show', 'grace period'],
    content: [
      'Appointment Changes & Cancellations:',
      '- Patients may reschedule or cancel an appointment at no charge with at least 24 hours advance notice.',
      '- Cancellations with less than 24 hours notice or missed appointments (no-shows) incur a $50 late-cancellation fee (waived once per calendar year for documented medical emergencies).',
      'Late Arrivals:',
      '- We offer a 15-minute grace period. Arrivals more than 15 minutes late may need to be rescheduled so other patients are seen on time.',
      'To cancel or reschedule an existing appointment, please request a human front-desk follow-up or call (512) 555-0148.',
    ].join('\n'),
  },
  {
    slug: 'emergency-dental-care',
    title: 'Urgent & Emergency Dental Care Protocol',
    category: 'emergency',
    tags: ['emergency', 'pain', 'toothache', 'swelling', 'broken', 'knocked out', 'bleeding', 'urgent'],
    content: [
      'BrightSmile Dental reserves dedicated same-day emergency slots Monday through Saturday for urgent dental issues:',
      '- Severe or throbbing toothache',
      '- Knocked-out (avulsed) permanent tooth (keep tooth moist in milk or saliva and come in within 60 minutes)',
      '- Chipped, cracked, or fractured tooth with pain',
      '- Lost crown or filling causing sensitivity',
      '- Localized gum abscess or facial swelling',
      'CRITICAL SAFETY GUIDANCE: If you are experiencing difficulty breathing, trouble swallowing, uncontrolled bleeding, high fever with spreading facial swelling, or head/jaw trauma, call 911 or go to the nearest hospital emergency room immediately.',
    ].join('\n'),
  },
  {
    slug: 'first-visit-and-preparation',
    title: 'Preparing for Your First Dental Visit',
    category: 'preparation',
    tags: ['first visit', 'new patient', 'bring', 'forms', 'x-rays', 'whitening prep', 'sensitive'],
    content: [
      'What to Bring to Your First Appointment:',
      '1. Government-issued photo ID',
      '2. Dental insurance card (if applicable)',
      '3. List of current medications and allergies',
      '4. Recent dental X-rays (taken within the last 12 months), if you want them transferred.',
      'Please arrive 10 minutes early to complete digital check-in. Plan for 60 minutes for a new-patient exam and cleaning.',
      'Before Teeth Whitening: Avoid dark staining foods/drinks (coffee, red wine, berries) for 48 hours after Zoom whitening. Mild temporary sensitivity for 24-48 hours is normal.',
    ].join('\n'),
  },
  {
    slug: 'providers-and-specialties',
    title: 'Our Dentists & Clinical Team',
    category: 'providers',
    tags: ['doctor', 'dentist', 'provider', 'maya patel', 'liam chen', 'elena rossi', 'specialist'],
    content: [
      'Meet the BrightSmile Dental Clinical Team:',
      '- Dr. Maya Patel, DDS — Lead Cosmetic & Restorative Dentist (Zoom whitening, porcelain veneers, crowns, composite bonding).',
      '- Dr. Liam Chen, DMD — Preventive & Family Dentist (routine exams, cleanings, pediatric care ages 6+, periodontal therapy).',
      '- Dr. Elena Rossi, DDS — Clear Aligner & Endodontic Specialist (Invisalign Diamond Provider, gentle root canal therapy, emergency care).',
      'All treatment rooms use low-radiation digital sensors, quiet electric handpieces, and noise-cancelling headphones on request.',
    ].join('\n'),
  },
];

export const DAILY_SLOT_TEMPLATES = [
  {
    startTime: '09:00',
    endTime: '10:00',
    providerName: 'Dr. Liam Chen, DMD',
    serviceType: 'New Patient Exam & Cleaning',
  },
  {
    startTime: '10:30',
    endTime: '11:30',
    providerName: 'Dr. Maya Patel, DDS',
    serviceType: 'Cosmetic Consultation / Whitening',
  },
  {
    startTime: '13:00',
    endTime: '14:00',
    providerName: 'Dr. Elena Rossi, DDS',
    serviceType: 'Invisalign / Urgent Care',
  },
  {
    startTime: '15:00',
    endTime: '16:00',
    providerName: 'Dr. Liam Chen, DMD',
    serviceType: 'Routine Cleaning & Checkup',
  },
  {
    startTime: '16:30',
    endTime: '17:30',
    providerName: 'Dr. Maya Patel, DDS',
    serviceType: 'Restorative / Filling Evaluation',
  },
] as const;

export function formatIsoDate(date: Date): string {
  const year = date.getUTCFullYear();
  const month = String(date.getUTCMonth() + 1).padStart(2, '0');
  const day = String(date.getUTCDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function generateUpcomingSlots(startDate = new Date(), days = 14) {
  const slots: Array<{
    slotDate: string;
    startTime: string;
    endTime: string;
    providerName: string;
    serviceType: string;
    isBooked: boolean;
  }> = [];

  for (let offset = 1; offset <= days; offset++) {
    const candidate = new Date(
      Date.UTC(
        startDate.getUTCFullYear(),
        startDate.getUTCMonth(),
        startDate.getUTCDate() + offset
      )
    );
    // Clinic is closed on Sundays (0)
    if (candidate.getUTCDay() === 0) continue;

    const slotDate = formatIsoDate(candidate);
    // Saturday has shorter hours (9:00 - 15:00)
    const dayTemplates =
      candidate.getUTCDay() === 6
        ? DAILY_SLOT_TEMPLATES.slice(0, 3)
        : DAILY_SLOT_TEMPLATES;

    for (const tpl of dayTemplates) {
      slots.push({
        slotDate,
        startTime: tpl.startTime,
        endTime: tpl.endTime,
        providerName: tpl.providerName,
        serviceType: tpl.serviceType,
        isBooked: false,
      });
    }
  }

  return slots;
}
