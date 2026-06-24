import { Issue } from '../types';

export const INITIAL_ISSUES: Issue[] = [
  {
    id: 'issue-1',
    title: 'Severe Pothole on Active School Lane',
    description: 'A deep pothole has formed right in the middle of the school zone crossing. Multiple cars have had to swerve dangerously into the opposite lane to avoid it, presenting a major risk to students during drop-off hours.',
    category: 'Pothole',
    status: 'In Progress',
    location: {
      address: '412 Maple Avenue, Near Lincoln Elementary',
      lat: 58,
      lng: 25,
      neighborhood: 'Westside'
    },
    image: 'https://images.unsplash.com/photo-1515162305285-0293e4767cc2?auto=format&fit=crop&w=800&q=80',
    reportedBy: {
      name: 'Sarah Jenkins',
      avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=150&q=80',
      isCurrentUser: false
    },
    reportedAt: '2026-06-22T08:30:00-07:00',
    upvotes: 42,
    votedByMe: false,
    verifications: 15,
    verifiedByMe: false,
    timeline: [
      {
        status: 'Reported',
        timestamp: '2026-06-22T08:30:00-07:00',
        note: 'Issue reported by Sarah Jenkins with photo verification.',
        updatedBy: 'System'
      },
      {
        status: 'Verified',
        timestamp: '2026-06-22T11:15:00-07:00',
        note: 'Verified by 10 independent citizens and designated community moderator.',
        updatedBy: 'Civic Admin'
      },
      {
        status: 'In Progress',
        timestamp: '2026-06-23T09:00:00-07:00',
        note: 'Public Works repair crew dispatched. Patching scheduled for tomorrow morning.',
        updatedBy: 'Dept of Public Works'
      }
    ],
    comments: [
      {
        id: 'c-1',
        author: 'Marcus Vance',
        avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=150&q=80',
        text: 'Nearly popped my tire here yesterday. Thank you for reporting this!',
        timestamp: '2026-06-22T09:45:00-07:00'
      },
      {
        id: 'c-2',
        author: 'Dept of Public Works',
        avatar: 'https://images.unsplash.com/photo-1570295999919-56ceb5ecca61?auto=format&fit=crop&w=150&q=80',
        text: 'We have logged this in our official work orders (WO-9982). A crew will be out on Wednesday.',
        timestamp: '2026-06-23T09:02:00-07:00',
        isAdmin: true
      }
    ]
  },
  {
    id: 'issue-2',
    title: 'Water Main Pipe Leaking onto Sidewalk',
    description: 'Clean drinking water has been bubbling up from under the sidewalk tiles for over 24 hours. It is creating a large, slippery moss-covered puddle and wasting a substantial volume of clean municipal water.',
    category: 'Water Leakage',
    status: 'Reported',
    location: {
      address: '89 Oak Boulevard, Outside Green Grocer',
      lat: 35,
      lng: 62,
      neighborhood: 'Downtown'
    },
    image: 'https://images.unsplash.com/photo-1542013936693-8848e5742383?auto=format&fit=crop&w=800&q=80',
    reportedBy: {
      name: 'David Kojo',
      avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=150&q=80',
      isCurrentUser: false
    },
    reportedAt: '2026-06-23T16:45:00-07:00',
    upvotes: 18,
    votedByMe: false,
    verifications: 3,
    verifiedByMe: false,
    timeline: [
      {
        status: 'Reported',
        timestamp: '2026-06-23T16:45:00-07:00',
        note: 'Issue reported by David Kojo.',
        updatedBy: 'System'
      }
    ],
    comments: [
      {
        id: 'c-3',
        author: 'Eliza Thorne',
        avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=150&q=80',
        text: 'Walked past this morning, the leak is getting faster. Needs immediate shutoff.',
        timestamp: '2026-06-23T20:10:00-07:00'
      }
    ]
  },
  {
    id: 'issue-3',
    title: 'Broken Streetlight Near Park Entrance',
    description: 'The double lamp post at the south gate of Civic Park has been completely dark for three nights in a row. It makes the walking trail and bicycle lanes pitch black and unsafe after sunset.',
    category: 'Broken Streetlight',
    status: 'Verified',
    location: {
      address: 'South Gate, Civic Park Plaza',
      lat: 22,
      lng: 45,
      neighborhood: 'Parkside'
    },
    image: 'https://images.unsplash.com/photo-1473163928189-364b2c4e1135?auto=format&fit=crop&w=800&q=80',
    reportedBy: {
      name: 'Jessica Chen',
      avatar: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&w=150&q=80',
      isCurrentUser: false
    },
    reportedAt: '2026-06-21T21:10:00-07:00',
    upvotes: 29,
    votedByMe: true,
    verifications: 9,
    verifiedByMe: true,
    timeline: [
      {
        status: 'Reported',
        timestamp: '2026-06-21T21:10:00-07:00',
        note: 'Issue reported by Jessica Chen.',
        updatedBy: 'System'
      },
      {
        status: 'Verified',
        timestamp: '2026-06-22T10:00:00-07:00',
        note: 'Verified by electrical contractor as a ballast failure.',
        updatedBy: 'City Lighting Team'
      }
    ],
    comments: []
  },
  {
    id: 'issue-4',
    title: 'Illegal Dumping of Construction Waste',
    description: 'Several bags of insulation, drywall, and plastic wraps have been dumped overnight along the riverside bike trail. This is polluting local wildlife zones and blocking the pedestrian pathway.',
    category: 'Garbage & Waste',
    status: 'Resolved',
    location: {
      address: 'River Path Trailhead, near Underpass',
      lat: 74,
      lng: 80,
      neighborhood: 'Riverside'
    },
    image: 'https://images.unsplash.com/photo-1530587191325-3db32d826c18?auto=format&fit=crop&w=800&q=80',
    reportedBy: {
      name: 'Michael Peterson',
      avatar: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=150&q=80',
      isCurrentUser: false
    },
    reportedAt: '2026-06-20T07:15:00-07:00',
    upvotes: 56,
    votedByMe: false,
    verifications: 28,
    verifiedByMe: false,
    timeline: [
      {
        status: 'Reported',
        timestamp: '2026-06-20T07:15:00-07:00',
        note: 'Issue reported by Michael Peterson.',
        updatedBy: 'System'
      },
      {
        status: 'Verified',
        timestamp: '2026-06-20T10:45:00-07:00',
        note: 'Waste disposal team verified materials as non-hazardous waste.',
        updatedBy: 'Eco Clean Admin'
      },
      {
        status: 'In Progress',
        timestamp: '2026-06-21T08:00:00-07:00',
        note: 'Cleanup crew sent with heavy loader and transport truck.',
        updatedBy: 'Eco Clean Admin'
      },
      {
        status: 'Resolved',
        timestamp: '2026-06-21T14:30:00-07:00',
        note: 'All materials cleared. Area cleaned and swept. Bike trail fully reopened!',
        updatedBy: 'Riverside Sanitation'
      }
    ],
    comments: [
      {
        id: 'c-4',
        author: 'Michael Peterson',
        avatar: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=150&q=80',
        text: 'Incredible speed! The trail is cleaner than before. High praise to the sanitation crew.',
        timestamp: '2026-06-21T15:00:00-07:00'
      }
    ]
  },
  {
    id: 'issue-5',
    title: 'Vandalized Playground Equipment',
    description: 'The swings and the main climbing dome in the community park have been covered in graffiti, and one of the chain swings is detached, making it unusable and risky for toddlers.',
    category: 'Vandalism',
    status: 'In Progress',
    location: {
      address: 'Riverside Park Playground Area',
      lat: 48,
      lng: 50,
      neighborhood: 'Riverside'
    },
    image: 'https://images.unsplash.com/photo-1579783900882-c0d3dad7b119?auto=format&fit=crop&w=800&q=80',
    reportedBy: {
      name: 'Leah Vance',
      avatar: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=150&q=80',
      isCurrentUser: false
    },
    reportedAt: '2026-06-21T14:10:00-07:00',
    upvotes: 31,
    votedByMe: false,
    verifications: 12,
    verifiedByMe: false,
    timeline: [
      {
        status: 'Reported',
        timestamp: '2026-06-21T14:10:00-07:00',
        note: 'Issue reported by Leah Vance.',
        updatedBy: 'System'
      },
      {
        status: 'Verified',
        timestamp: '2026-06-22T09:30:00-07:00',
        note: 'Parks & Rec supervisor inspected the structural safety of the swing hooks.',
        updatedBy: 'Parks Admin'
      },
      {
        status: 'In Progress',
        timestamp: '2026-06-23T11:00:00-07:00',
        note: 'Graffiti cleaning materials ordered and swing repair scheduled.',
        updatedBy: 'Parks Maintenance'
      }
    ],
    comments: []
  }
];

export const NEIGHBORHOODS = [
  'Downtown',
  'Westside',
  'Riverside',
  'Parkside',
  'Hilltop',
  'East End'
];

export const CATEGORY_INFO: Record<string, { label: string; icon: string; color: string; bg: string; border: string }> = {
  'Pothole': {
    label: 'Pothole & Roads',
    icon: 'AlertTriangle',
    color: 'text-amber-600 dark:text-amber-400',
    bg: 'bg-amber-50 dark:bg-amber-950/40',
    border: 'border-amber-200 dark:border-amber-900/50'
  },
  'Water Leakage': {
    label: 'Water Leakage',
    icon: 'Droplet',
    color: 'text-sky-600 dark:text-sky-400',
    bg: 'bg-sky-50 dark:bg-sky-950/40',
    border: 'border-sky-200 dark:border-sky-900/50'
  },
  'Broken Streetlight': {
    label: 'Broken Streetlight',
    icon: 'Lightbulb',
    color: 'text-yellow-600 dark:text-yellow-400',
    bg: 'bg-yellow-50 dark:bg-yellow-950/40',
    border: 'border-yellow-200 dark:border-yellow-900/50'
  },
  'Garbage & Waste': {
    label: 'Garbage & Waste',
    icon: 'Trash2',
    color: 'text-emerald-600 dark:text-emerald-400',
    bg: 'bg-emerald-50 dark:bg-emerald-950/40',
    border: 'border-emerald-200 dark:border-emerald-900/50'
  },
  'Vandalism': {
    label: 'Vandalism / Damage',
    icon: 'ShieldAlert',
    color: 'text-rose-600 dark:text-rose-400',
    bg: 'bg-rose-50 dark:bg-rose-950/40',
    border: 'border-rose-200 dark:border-rose-900/50'
  },
  'Other': {
    label: 'Other Issues',
    icon: 'HelpCircle',
    color: 'text-slate-600 dark:text-slate-400',
    bg: 'bg-slate-50 dark:bg-slate-950/40',
    border: 'border-slate-200 dark:border-slate-900/50'
  }
};

export const STATUS_STYLING: Record<string, { label: string; text: string; bg: string; dot: string }> = {
  'Reported': {
    label: 'Reported',
    text: 'text-blue-700 dark:text-blue-300',
    bg: 'bg-blue-50 dark:bg-blue-950/40 border border-blue-100 dark:border-blue-900/50',
    dot: 'bg-blue-500'
  },
  'Verified': {
    label: 'Verified',
    text: 'text-purple-700 dark:text-purple-300',
    bg: 'bg-purple-50 dark:bg-purple-950/40 border border-purple-100 dark:border-purple-900/50',
    dot: 'bg-purple-500'
  },
  'In Progress': {
    label: 'In Progress',
    text: 'text-amber-700 dark:text-amber-300',
    bg: 'bg-amber-50 dark:bg-amber-950/40 border border-amber-100 dark:border-amber-900/50',
    dot: 'bg-amber-500 animation-pulse'
  },
  'Resolved': {
    label: 'Resolved',
    text: 'text-emerald-700 dark:text-emerald-300',
    bg: 'bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-100 dark:border-emerald-900/50',
    dot: 'bg-emerald-500'
  }
};
