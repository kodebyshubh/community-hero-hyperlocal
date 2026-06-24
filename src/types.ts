export type IssueStatus = 'Reported' | 'Verified' | 'In Progress' | 'Resolved';

export type IssueCategory = 'Pothole' | 'Water Leakage' | 'Broken Streetlight' | 'Garbage & Waste' | 'Vandalism' | 'Other';

export interface Comment {
  id: string;
  author: string;
  avatar: string;
  text: string;
  timestamp: string;
  isAdmin?: boolean;
}

export interface TimelineEvent {
  status: IssueStatus;
  timestamp: string;
  note: string;
  updatedBy: string;
  photo?: string;
}

export interface Issue {
  id: string;
  title: string;
  description: string;
  category: IssueCategory;
  status: IssueStatus;
  location: {
    address: string;
    lat: number; // percentage coordinate on our grid (0-100) for clean interactive rendering
    lng: number; // percentage coordinate on our grid (0-100) for clean interactive rendering
    neighborhood: string;
  };
  image: string;
  reportedBy: {
    name: string;
    avatar: string;
    isCurrentUser: boolean;
  };
  reportedAt: string;
  upvotes: number;
  votedByMe: boolean;
  verifications: number;
  verifiedByMe: boolean;
  confirmerIds?: string[];
  timeline: TimelineEvent[];
  comments: Comment[];
  severity?: 'Low' | 'Medium' | 'High' | 'Critical';
  aiSummary?: string;
  duplicateRiskKeywords?: string[];
  agentActivityLog?: {
    timestamp: string;
    steps: {
      title: string;
      description: string;
      status: 'info' | 'success' | 'warning' | 'critical';
    }[];
    departmentNotification?: string;
    autoFlaggedPriority?: boolean;
  };
}

export interface UserStats {
  reportsSubmitted: number;
  upvotesReceived: number;
  issuesResolved: number;
  impactScore: number;
}
