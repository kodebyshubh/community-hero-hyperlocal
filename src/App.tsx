import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Home, PlusCircle, MapPin, ShieldAlert, CheckCircle2, 
  Search, SlidersHorizontal, ArrowUpDown, ChevronRight,
  Sparkles, Check, AlertTriangle, Lightbulb, Droplet, HelpCircle,
  TrendingUp, Star, Award, ShieldCheck, HeartHandshake, Eye, X
} from 'lucide-react';

import { Issue, IssueCategory, IssueStatus } from './types';
import { INITIAL_ISSUES, CATEGORY_INFO } from './data/mockIssues';

import Navbar from './components/Navbar';
import IssueCard from './components/IssueCard';
import IssueDetailModal from './components/IssueDetailModal';
import MockMap from './components/MockMap';
import DashboardView from './components/DashboardView';
import ReportForm from './components/ReportForm';

export default function App() {
  const [issues, setIssues] = useState<Issue[]>([]);
  const [currentTab, setCurrentTab] = useState<string>('home');
  const [isAdminMode, setIsAdminMode] = useState<boolean>(false);
  const [selectedModalIssue, setSelectedModalIssue] = useState<Issue | null>(null);
  
  // Search and Filter criteria
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState<string>('all');
  const [activeStatus, setActiveStatus] = useState<string>('all');
  const [sortBy, setSortBy] = useState<'newest' | 'upvotes'>('upvotes');
  
  // Notifications / Toast
  const [successToast, setSuccessToast] = useState<string | null>(null);
  const [submittedIssue, setSubmittedIssue] = useState<Issue | null>(null);
  const [pointsToast, setPointsToast] = useState<{ points: number; reason: string } | null>(null);

  // Onboarding Modal state
  const [showOnboarding, setShowOnboarding] = useState<boolean>(false);
  const [onboardingSlide, setOnboardingSlide] = useState<number>(0);

  const triggerPointsToast = (points: number, reason: string) => {
    setPointsToast({ points, reason });
    // Reset after 3 seconds
    setTimeout(() => {
      setPointsToast(null);
    }, 3000);
  };

  // Initialize and load issues from LocalStorage
  useEffect(() => {
    const saved = localStorage.getItem('community_hero_issues_v2');
    let loadedIssues: Issue[] = [];
    if (saved) {
      try {
        loadedIssues = JSON.parse(saved);
      } catch (e) {
        loadedIssues = INITIAL_ISSUES;
      }
    } else {
      loadedIssues = INITIAL_ISSUES;
    }

    // Ensure all loaded issues have a proper confirmerIds array
    const initialized = loadedIssues.map(issue => {
      const confirmerIds = issue.confirmerIds || (issue.verifiedByMe 
        ? ['current-user', ...Array.from({length: Math.max(0, issue.verifications - 1)}, (_, i) => `mock-user-${issue.id}-${i}`)]
        : Array.from({length: issue.verifications}, (_, i) => `mock-user-${issue.id}-${i}`)
      );
      return {
        ...issue,
        confirmerIds
      };
    });

    setIssues(initialized);
    localStorage.setItem('community_hero_issues_v2', JSON.stringify(initialized));

    // Onboarding Check
    const onboardingDismissed = localStorage.getItem('citizen_onboarding_dismissed');
    if (onboardingDismissed !== 'true') {
      setShowOnboarding(true);
    }
  }, []);

  // Sync back state
  const saveIssuesState = (updatedList: Issue[]) => {
    setIssues(updatedList);
    localStorage.setItem('community_hero_issues_v2', JSON.stringify(updatedList));
  };

  // Upvote issue toggle
  const handleUpvote = (id: string) => {
    const updated = issues.map((issue) => {
      if (issue.id === id) {
        const voted = !issue.votedByMe;
        return {
          ...issue,
          votedByMe: voted,
          upvotes: voted ? issue.upvotes + 1 : issue.upvotes - 1,
        };
      }
      return issue;
    });
    saveIssuesState(updated);

    // Sync modal
    if (selectedModalIssue && selectedModalIssue.id === id) {
      setSelectedModalIssue(updated.find((i) => i.id === id) || null);
    }
  };

  // Verify incident witnessing toggle with spam-prevention and auto-escalation
  const handleVerify = (id: string) => {
    let statusEscalatedToast: string | null = null;
    let pointsEarned = false;

    const updated = issues.map((issue) => {
      if (issue.id === id) {
        const verified = !issue.verifiedByMe;
        if (verified) {
          pointsEarned = true;
        }
        let cIds = issue.confirmerIds ? [...issue.confirmerIds] : [];

        if (verified) {
          if (!cIds.includes('current-user')) {
            cIds.push('current-user');
          }
        } else {
          cIds = cIds.filter(cid => cid !== 'current-user');
        }

        const newVerificationsCount = cIds.length;
        let newStatus = issue.status;
        const newTimeline = [...issue.timeline];

        // Auto-escalation trigger: if confirmations reach 5+ and status is "Reported"
        if (issue.status === 'Reported' && newVerificationsCount >= 5) {
          newStatus = 'Verified';
          newTimeline.push({
            status: 'Verified',
            timestamp: new Date().toISOString(),
            note: `Auto-escalated to Verified status after securing ${newVerificationsCount} community witness verifications.`,
            updatedBy: 'System / Community'
          });
          statusEscalatedToast = `📢 Status Escalated: "${issue.title}" automatically escalated to VERIFIED!`;
        }

        return {
          ...issue,
          verifiedByMe: verified,
          verifications: newVerificationsCount,
          confirmerIds: cIds,
          status: newStatus,
          timeline: newTimeline
        };
      }
      return issue;
    });

    saveIssuesState(updated);

    if (pointsEarned) {
      triggerPointsToast(2, 'Verified community incident (+2 XP)');
    }

    if (statusEscalatedToast) {
      setSuccessToast(statusEscalatedToast);
      setTimeout(() => setSuccessToast(null), 5000);
    }

    // Sync modal
    if (selectedModalIssue && selectedModalIssue.id === id) {
      setSelectedModalIssue(updated.find((i) => i.id === id) || null);
    }
  };

  // Add Comment
  const handleAddComment = (id: string, text: string) => {
    const updated = issues.map((issue) => {
      if (issue.id === id) {
        const newComment = {
          id: `comment-${Date.now()}`,
          author: isAdminMode ? 'Public Works Admin' : 'Jane Doe (You)',
          avatar: isAdminMode 
            ? 'https://images.unsplash.com/photo-1570295999919-56ceb5ecca61?auto=format&fit=crop&w=150&q=80'
            : 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=150&q=80',
          text,
          timestamp: new Date().toISOString(),
          isAdmin: isAdminMode
        };
        return {
          ...issue,
          comments: [...issue.comments, newComment],
        };
      }
      return issue;
    });
    saveIssuesState(updated);

    // Sync modal
    if (selectedModalIssue && selectedModalIssue.id === id) {
      setSelectedModalIssue(updated.find((i) => i.id === id) || null);
    }
  };

  // Change Issue status (Admins only)
  const handleUpdateStatus = (id: string, status: IssueStatus, note: string, photo?: string) => {
    let changedTitle = '';
    let bonusEarned = false;
    const updated = issues.map((issue) => {
      if (issue.id === id) {
        changedTitle = issue.title;
        if (status === 'Resolved' && issue.status !== 'Resolved' && issue.reportedBy.isCurrentUser) {
          bonusEarned = true;
        }
        const newEvent = {
          status,
          timestamp: new Date().toISOString(),
          note,
          updatedBy: 'Township Admin',
          photo
        };
        return {
          ...issue,
          status,
          image: photo || issue.image,
          timeline: [...issue.timeline, newEvent]
        };
      }
      return issue;
    });
    saveIssuesState(updated);

    if (bonusEarned) {
      triggerPointsToast(20, 'Your reported issue got RESOLVED! 🎉 (+20 XP)');
    }

    if (changedTitle) {
      setSuccessToast(`📢 Status Updated: "${changedTitle}" status is now ${status.toUpperCase()}!`);
      setTimeout(() => setSuccessToast(null), 5000);
    }

    // Sync modal
    if (selectedModalIssue && selectedModalIssue.id === id) {
      setSelectedModalIssue(updated.find((i) => i.id === id) || null);
    }
  };

  // File new issue report from submission form
  const handleCreateReport = (newReport: Omit<Issue, 'id' | 'reportedBy' | 'reportedAt' | 'upvotes' | 'votedByMe' | 'verifications' | 'verifiedByMe' | 'timeline' | 'comments'>) => {
    const reportItem: Issue = {
      ...newReport,
      id: `issue-custom-${Date.now()}`,
      reportedBy: {
        name: 'Jane Doe (You)',
        avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=150&q=80',
        isCurrentUser: true
      },
      reportedAt: new Date().toISOString(),
      upvotes: 1,
      votedByMe: true,
      verifications: 0,
      verifiedByMe: false,
      timeline: [
        {
          status: 'Reported',
          timestamp: new Date().toISOString(),
          note: `Incident registered in neighborhood: ${newReport.location.neighborhood}. Handed over to Town Admin for validation.`,
          updatedBy: 'System'
        }
      ],
      comments: []
    };

    const updated = [reportItem, ...issues];
    saveIssuesState(updated);

    // Trigger points toast
    triggerPointsToast(10, 'Filing civic incident report (+10 XP)');

    // Save reportItem to state to trigger the success card preview
    setSubmittedIssue(reportItem);

    setSuccessToast('✓ Your civic report has been submitted!');
    setTimeout(() => setSuccessToast(null), 5000);
  };

  const handleMergeWithDuplicate = (existingId: string) => {
    const updated = issues.map((issue) => {
      if (issue.id === existingId) {
        let confirmerIds = [...(issue.confirmerIds || [])];
        if (!confirmerIds.includes('current-user')) {
          confirmerIds.push('current-user');
        }

        const newTimeline = [
          ...issue.timeline,
          {
            status: issue.status,
            timestamp: new Date().toISOString(),
            note: "Merged Report: Consolidated community witness duplicate at this geofenced coordinate with upvote validation.",
            updatedBy: "AI Dispatcher"
          }
        ];

        // Auto-escalate status if verifications >= 5
        let finalStatus = issue.status;
        if (finalStatus === 'Reported' && confirmerIds.length >= 5) {
          finalStatus = 'Verified';
          newTimeline.push({
            status: 'Verified',
            timestamp: new Date().toISOString(),
            note: "Auto-Escalated: Incident reached 5+ community witness verifications. Case promoted to Verified status.",
            updatedBy: "AI Triage System"
          });
        }

        return {
          ...issue,
          status: finalStatus,
          upvotes: issue.votedByMe ? issue.upvotes : issue.upvotes + 1,
          votedByMe: true,
          verifications: confirmerIds.length,
          verifiedByMe: true,
          confirmerIds,
          timeline: newTimeline
        };
      }
      return issue;
    });

    saveIssuesState(updated);
    setSuccessToast("Merged with existing report! We've added your upvote and witness verification to the primary case tracking log.");
    setTimeout(() => setSuccessToast(null), 5000);
    setCurrentTab('home');
  };

  // Filter & Sort Logic for primary home feed
  const filteredFeed = issues.filter((issue) => {
    const matchSearch = 
      issue.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      issue.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
      issue.location.address.toLowerCase().includes(searchQuery.toLowerCase());
    
    const matchCat = activeCategory === 'all' || issue.category === activeCategory;
    const matchStatus = activeStatus === 'all' || issue.status === activeStatus;

    return matchSearch && matchCat && matchStatus;
  }).sort((a, b) => {
    if (sortBy === 'upvotes') {
      return b.upvotes - a.upvotes; // Highest upvotes priority
    } else {
      return new Date(b.reportedAt).getTime() - new Date(a.reportedAt).getTime(); // Newest first
    }
  });

  // Filter for 'My Reports' tab
  const myReportsFeed = issues.filter(issue => issue.reportedBy.isCurrentUser);

  // Gamification Calculations
  const janeDoeReports = issues.filter(i => i.reportedBy.isCurrentUser).length;
  const janeDoeVerifications = issues.filter(i => i.verifiedByMe).length;
  const janeDoeResolvedReports = issues.filter(i => i.reportedBy.isCurrentUser && i.status === 'Resolved').length;
  const janeDoePoints = (janeDoeReports * 10) + (janeDoeVerifications * 2) + (janeDoeResolvedReports * 20);

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex flex-col md:flex-row font-sans text-slate-800 dark:text-slate-100">
      
      {/* Application Responsive Sidebar / Bottom Navigation */}
      <Navbar 
        currentTab={currentTab} 
        setCurrentTab={setCurrentTab} 
        isAdminMode={isAdminMode} 
        setIsAdminMode={setIsAdminMode} 
      />

      {/* Main Container Stage */}
      <main className="flex-1 min-h-screen relative overflow-x-hidden flex flex-col">
        
        {/* Banner Warning / Success message popups */}
        {successToast && (
          <div className="fixed top-4 left-1/2 -translate-x-1/2 z-50 bg-emerald-500 text-slate-950 px-5 py-3 rounded-2xl shadow-xl font-bold text-xs flex items-center gap-2 border border-emerald-400 animate-pulse">
            <Check className="w-4 h-4 bg-white/40 p-0.5 rounded-full" />
            {successToast}
          </div>
        )}

        {/* Global Administrative status bar indicator */}
        <div className="bg-white dark:bg-slate-900 border-b border-slate-100 dark:border-slate-800 px-6 py-3.5 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
            <span className="text-xs font-extrabold text-slate-500 dark:text-slate-400">
              MUNICIPAL DISPATCH ONLINE
            </span>
          </div>
          
          <div className="flex items-center gap-3">
            {/* Quick state indicators */}
            <div className="hidden sm:flex items-center gap-4 text-xs font-bold text-slate-400">
              <span>{issues.filter(i => i.status === 'Resolved').length} Solved</span>
              <span>•</span>
              <span>{issues.filter(i => i.status === 'In Progress').length} Active Dispatch</span>
            </div>

            {/* Quick Authority Mode toggle (Header shortcut) */}
            <button
              id="admin-header-badge"
              onClick={() => setIsAdminMode(!isAdminMode)}
              className={`px-3 py-1.5 rounded-lg text-[10px] font-extrabold flex items-center gap-1.5 transition-all uppercase tracking-wider ${
                isAdminMode 
                  ? 'bg-slate-900 text-emerald-400 border border-slate-800' 
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200 border border-slate-200'
              }`}
            >
              <ShieldCheck className={`w-3.5 h-3.5 ${isAdminMode ? 'text-emerald-400' : 'text-slate-400'}`} />
              {isAdminMode ? 'Authority Mode Active' : 'Enable Authority Mode'}
            </button>
          </div>
        </div>

        {/* Main Workspace Body based on Current Tab */}
        <div className="flex-1 p-6 md:p-8 max-w-7xl w-full mx-auto space-y-8">
          
          {/* SUCCESS SCREEN */}
          {submittedIssue ? (
            <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-3xl p-6 md:p-10 max-w-2xl mx-auto text-center space-y-6 shadow-md animate-fade-in">
              <div className="w-16 h-16 bg-emerald-500/10 text-emerald-500 flex items-center justify-center rounded-full mx-auto shadow-sm">
                <CheckCircle2 className="w-8 h-8" />
              </div>
              <div className="space-y-2">
                <h2 className="text-2xl font-black text-slate-900 dark:text-white">Civic Report Broadcasted!</h2>
                <p className="text-xs text-slate-400 max-w-md mx-auto leading-relaxed">
                  Your issue has been logged into the public township feed immediately. Neighbors can now support its resolution by voting, and designated dispatch crews can assign tracking numbers.
                </p>
              </div>

              {/* The newly created report card */}
              <div className="max-w-md mx-auto text-left border border-slate-100 dark:border-slate-850 rounded-2xl overflow-hidden shadow-xs">
                <IssueCard
                  issue={submittedIssue}
                  onUpvote={handleUpvote}
                  onVerify={handleVerify}
                  onSelect={(item) => setSelectedModalIssue(item)}
                />
              </div>

              <div className="pt-4 flex flex-col sm:flex-row gap-3 justify-center">
                <button
                  onClick={() => {
                    setSubmittedIssue(null);
                    setCurrentTab('home');
                  }}
                  className="px-6 py-3 bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-black rounded-xl transition shadow-md cursor-pointer"
                >
                  Go to Main Feed
                </button>
                <button
                  onClick={() => {
                    setSubmittedIssue(null);
                    setCurrentTab('my-reports');
                  }}
                  className="px-6 py-3 bg-slate-100 dark:bg-slate-800 text-slate-750 dark:text-slate-350 text-xs font-black rounded-xl hover:bg-slate-200 dark:hover:bg-slate-750 transition cursor-pointer"
                >
                  View My Reports
                </button>
              </div>
            </div>
          ) : (
            <>
              {/* TAB 1: Home Feed */}
              {currentTab === 'home' && (
            <div className="space-y-8">
              {/* Civic Hero Landing Showcase */}
              <section className="relative rounded-3xl bg-radial from-slate-900 via-slate-900 to-slate-950 text-white p-6 md:p-10 border border-slate-800 shadow-xl overflow-hidden animate-pulse-slow">
                {/* Background graphic elements */}
                <div className="absolute right-0 top-0 bottom-0 w-1/3 opacity-15 pointer-events-none hidden lg:block">
                  <svg className="w-full h-full text-emerald-500" viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <circle cx="50" cy="50" r="40" stroke="currentColor" strokeWidth="1" strokeDasharray="3,3" />
                    <circle cx="50" cy="50" r="25" stroke="currentColor" strokeWidth="1.5" />
                    <path d="M50 10 V90 M10 50 H90" stroke="currentColor" strokeWidth="0.5" />
                  </svg>
                </div>

                <div className="max-w-xl space-y-4 relative z-10">
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/10 text-emerald-400 text-[10px] font-black uppercase tracking-wider border border-emerald-500/20">
                    <HeartHandshake className="w-3.5 h-3.5" />
                    Empower Your Neighborhood
                  </span>
                  
                  <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight text-white leading-tight">
                    Be a <span className="text-emerald-400">Community Hero</span>.<br />Report Local Civic Issues.
                  </h1>
                  
                  <p className="text-xs md:text-sm text-slate-300 leading-relaxed max-w-md">
                    See a pothole, broken streetlight, or garbage piling up? Report it in seconds, coordinate with neighbors, and watch municipal contractors track resolution milestones in real-time.
                  </p>

                  <div className="pt-2 flex flex-wrap gap-3">
                    <button
                      id="hero-report-cta"
                      onClick={() => setCurrentTab('report')}
                      className="bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-xs px-5 py-3 rounded-xl transition-all shadow-md hover:shadow-emerald-500/20 flex items-center gap-1.5"
                    >
                      <PlusCircle className="w-4 h-4" />
                      Report an Issue
                    </button>
                    
                    <button
                      id="hero-map-cta"
                      onClick={() => setCurrentTab('map')}
                      className="bg-slate-800 hover:bg-slate-700 text-white font-extrabold text-xs px-5 py-3 rounded-xl transition flex items-center gap-1.5"
                    >
                      <SlidersHorizontal className="w-4 h-4 text-slate-400" />
                      Explore Incident Map
                    </button>
                  </div>
                </div>
              </section>

              {/* Feed Controls (Search, Sort, Filters) */}
              <div className="space-y-4">
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  {/* Search Bar */}
                  <div className="relative flex-1 max-w-md">
                    <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4.5 h-4.5 text-slate-400" />
                    <input
                      type="text"
                      placeholder="Search reports by description, street, or tags..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white pl-11 pr-4 py-2.5 rounded-xl text-xs focus:ring-2 focus:ring-emerald-500 focus:outline-none transition-all shadow-xs"
                    />
                  </div>

                  {/* Feed Options (Sorting & Status filtering) */}
                  <div className="flex flex-wrap items-center gap-3">
                    {/* Status filter */}
                    <div className="flex items-center gap-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 px-3.5 py-2 rounded-xl shadow-xs text-xs">
                      <span className="text-slate-400 font-bold">Status:</span>
                      <select
                        value={activeStatus}
                        onChange={(e) => setActiveStatus(e.target.value)}
                        className="bg-transparent font-extrabold text-slate-700 dark:text-slate-300 focus:outline-none cursor-pointer"
                      >
                        <option value="all">All States</option>
                        <option value="Reported">Reported</option>
                        <option value="Verified">Verified</option>
                        <option value="In Progress">In Progress</option>
                        <option value="Resolved">Resolved</option>
                      </select>
                    </div>

                    {/* Sort By Toggle */}
                    <button
                      id="feed-sort-toggle"
                      onClick={() => setSortBy(sortBy === 'upvotes' ? 'newest' : 'upvotes')}
                      className="flex items-center gap-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 px-3.5 py-2 rounded-xl shadow-xs text-xs font-extrabold text-slate-700 dark:text-slate-300 hover:border-slate-300 transition"
                    >
                      <ArrowUpDown className="w-3.5 h-3.5 text-slate-400" />
                      Sort by: {sortBy === 'upvotes' ? 'Highest Priority' : 'Most Recent'}
                    </button>
                  </div>
                </div>

                {/* Category Quick Pills */}
                <div className="flex items-center gap-2 overflow-x-auto pb-1.5 max-w-full">
                  <button
                    onClick={() => setActiveCategory('all')}
                    className={`px-4 py-2 rounded-xl text-xs font-extrabold shrink-0 border transition-all ${
                      activeCategory === 'all'
                        ? 'bg-slate-900 text-white border-slate-900 dark:bg-slate-100 dark:text-slate-950 dark:border-white'
                        : 'bg-white text-slate-600 border-slate-200/80 hover:border-slate-300 dark:bg-slate-900 dark:text-slate-300 dark:border-slate-800'
                    }`}
                  >
                    All Categories
                  </button>
                  {Object.entries(CATEGORY_INFO).map(([catKey, info]) => {
                    const isSelected = activeCategory === catKey;
                    return (
                      <button
                        key={catKey}
                        onClick={() => setActiveCategory(catKey)}
                        className={`px-4 py-2 rounded-xl text-xs font-extrabold shrink-0 border transition-all flex items-center gap-1.5 ${
                          isSelected
                            ? 'bg-slate-900 text-white border-slate-900 dark:bg-slate-100 dark:text-slate-950 dark:border-white'
                            : 'bg-white text-slate-600 border-slate-200/80 hover:border-slate-300 dark:bg-slate-900 dark:text-slate-300 dark:border-slate-800'
                        }`}
                      >
                        {info.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Grid Feed Section */}
              <div className="space-y-4">
                <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-800">
                  <h3 className="text-xs font-black tracking-wider text-slate-400 uppercase">
                    Incident Reports ({filteredFeed.length})
                  </h3>
                  {filteredFeed.length > 0 && (
                    <span className="text-[10px] text-slate-400 font-bold">
                      Showing filtered list
                    </span>
                  )}
                </div>

                {issues.length === 0 ? (
                  <div className="bg-white dark:bg-slate-900 border border-dashed border-slate-200 dark:border-slate-800 rounded-3xl p-12 text-center space-y-4">
                    <div className="w-12 h-12 rounded-full bg-emerald-500/10 text-emerald-500 flex items-center justify-center mx-auto">
                      <PlusCircle className="w-5 h-5" />
                    </div>
                    <div className="space-y-1">
                      <p className="text-sm font-extrabold text-slate-800 dark:text-white">No reports yet, be the first!</p>
                      <p className="text-xs text-slate-400 max-w-sm mx-auto">
                        Oakwood Township is clean and quiet. Spot a civic issue like a broken streetlight or water leak? Report it immediately to alert municipal crews!
                      </p>
                    </div>
                    <button
                      onClick={() => setCurrentTab('report')}
                      className="px-4 py-2 bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-black rounded-xl shadow-md transition"
                    >
                      File Civic Report
                    </button>
                  </div>
                ) : filteredFeed.length === 0 ? (
                  <div className="bg-white dark:bg-slate-900 border border-dashed border-slate-200 dark:border-slate-800 rounded-3xl p-12 text-center space-y-4">
                    <div className="w-12 h-12 rounded-full bg-slate-50 dark:bg-slate-950 flex items-center justify-center mx-auto text-slate-400">
                      <Search className="w-5 h-5" />
                    </div>
                    <div className="space-y-1">
                      <p className="text-sm font-extrabold text-slate-800 dark:text-white">No Incidents Found</p>
                      <p className="text-xs text-slate-400 max-w-sm mx-auto">
                        No active reports match your search query or filters. Clear filters or check for typos.
                      </p>
                    </div>
                    <button
                      onClick={() => {
                        setSearchQuery('');
                        setActiveCategory('all');
                        setActiveStatus('all');
                      }}
                      className="px-4 py-2 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-xs font-bold rounded-lg text-slate-700 dark:text-slate-300 transition"
                    >
                      Clear All Filters
                    </button>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                    {filteredFeed.map((issue) => (
                      <IssueCard
                        key={issue.id}
                        issue={issue}
                        onUpvote={handleUpvote}
                        onVerify={handleVerify}
                        onSelect={(item) => setSelectedModalIssue(item)}
                      />
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 2: Report Form */}
          {currentTab === 'report' && (
            <ReportForm 
              issues={issues}
              onSubmit={handleCreateReport} 
              onCancel={() => setCurrentTab('home')} 
              onSelectIssue={(issue) => setSelectedModalIssue(issue)}
              onMergeWithDuplicate={handleMergeWithDuplicate}
            />
          )}

          {/* TAB 3: Map View */}
          {currentTab === 'map' && (
            <MockMap 
              issues={issues} 
              onUpvote={handleUpvote} 
              onVerify={handleVerify} 
              onSelectIssue={(item) => setSelectedModalIssue(item)} 
            />
          )}

          {/* TAB 4: My Reports */}
          {currentTab === 'my-reports' && (
            <div className="space-y-8">
              <div className="border-b border-slate-100 dark:border-slate-800 pb-4">
                <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">My Civic Profile</h2>
                <p className="text-xs text-slate-400 mt-1">Monitor your community impact, points, badge achievements, and personal municipal reports.</p>
              </div>

              {/* Dynamic Gamification bento block */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 bg-slate-50 dark:bg-slate-900/30 p-6 rounded-3xl border border-slate-100 dark:border-slate-800 shadow-xs">
                
                {/* Profile XP Info */}
                <div className="lg:col-span-5 flex flex-col justify-between space-y-4">
                  <div className="flex items-center gap-4">
                    <img
                      src="https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=150&q=80"
                      alt="Jane Doe"
                      className="w-16 h-16 rounded-full object-cover border-2 border-emerald-500 shadow-md shadow-emerald-500/10"
                      referrerPolicy="no-referrer"
                    />
                    <div>
                      <h3 className="text-sm font-black text-slate-800 dark:text-slate-100">Jane Doe (You)</h3>
                      <p className="text-[10px] text-slate-400 font-extrabold uppercase tracking-wider">Level {Math.floor(janeDoePoints / 100) + 1} Civic Champion</p>
                      
                      {/* Badge display */}
                      <div className="flex items-center gap-1.5 mt-1.5">
                        <span className="text-[9px] bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 font-extrabold px-2 py-0.5 rounded-sm uppercase">
                          {janeDoePoints} XP
                        </span>
                        <span className="text-[9px] bg-sky-500/15 text-sky-600 dark:text-sky-400 font-extrabold px-2 py-0.5 rounded-sm uppercase">
                          Rank #4
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* XP Progress Bar */}
                  <div className="space-y-1">
                    <div className="flex justify-between text-[9px] font-black text-slate-400 tracking-wider uppercase">
                      <span>XP TO LEVEL {Math.floor(janeDoePoints / 100) + 2}</span>
                      <span>{janeDoePoints % 100} / 100 XP</span>
                    </div>
                    <div className="h-2 w-full bg-slate-200 dark:bg-slate-800 rounded-full overflow-hidden">
                      <div 
                        className="h-full bg-emerald-500 transition-all duration-500" 
                        style={{ width: `${janeDoePoints % 100}%` }}
                      />
                    </div>
                  </div>

                  {/* Core Statistics row */}
                  <div className="grid grid-cols-3 gap-2 pt-3 text-center border-t border-slate-100 dark:border-slate-800/80">
                    <div className="bg-white dark:bg-slate-900/60 p-2.5 rounded-xl border border-slate-100 dark:border-slate-800/50 shadow-2xs">
                      <span className="block text-sm font-black text-slate-800 dark:text-slate-100">{janeDoeReports}</span>
                      <span className="text-[8px] text-slate-400 font-bold uppercase tracking-wider">Reports</span>
                    </div>
                    <div className="bg-white dark:bg-slate-900/60 p-2.5 rounded-xl border border-slate-100 dark:border-slate-800/50 shadow-2xs">
                      <span className="block text-sm font-black text-slate-800 dark:text-slate-100">{janeDoeVerifications}</span>
                      <span className="text-[8px] text-slate-400 font-bold uppercase tracking-wider">Verifications</span>
                    </div>
                    <div className="bg-white dark:bg-slate-900/60 p-2.5 rounded-xl border border-slate-100 dark:border-slate-800/50 shadow-2xs">
                      <span className="block text-sm font-black text-slate-800 dark:text-slate-100">{janeDoeResolvedReports}</span>
                      <span className="text-[8px] text-slate-400 font-bold uppercase tracking-wider">Resolved</span>
                    </div>
                  </div>
                </div>

                {/* Badge Achievements */}
                <div className="lg:col-span-7 flex flex-col justify-between space-y-3">
                  <h4 className="text-xs font-black text-slate-500 dark:text-slate-400 uppercase tracking-wider">Badge Achievements</h4>
                  
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    
                    {/* Badge 1 */}
                    <div className={`p-3.5 rounded-2xl border flex flex-col items-center text-center space-y-2 transition duration-300 ${
                      janeDoeReports >= 1
                        ? 'bg-white dark:bg-slate-900/80 border-emerald-500/25 text-slate-800 dark:text-white shadow-2xs'
                        : 'bg-slate-100/30 dark:bg-slate-950/20 border-dashed border-slate-200 dark:border-slate-850 text-slate-400/80'
                    }`}>
                      <div className={`w-9 h-9 rounded-full flex items-center justify-center ${
                        janeDoeReports >= 1 
                          ? 'bg-emerald-500/10 text-emerald-500' 
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-400'
                      }`}>
                        <Award className="w-5 h-5" />
                      </div>
                      <div>
                        <h5 className="text-[10px] font-black leading-tight text-slate-800 dark:text-slate-100">First Report</h5>
                        <p className="text-[8px] text-slate-400 mt-0.5 leading-normal">Filed first civic incident report</p>
                      </div>
                      <span className={`text-[8px] font-black px-1.5 py-0.5 rounded-xs ${
                        janeDoeReports >= 1 
                          ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400' 
                          : 'bg-slate-200 dark:bg-slate-800 text-slate-400'
                      }`}>
                        {janeDoeReports >= 1 ? 'UNLOCKED' : 'LOCKED'}
                      </span>
                    </div>

                    {/* Badge 2 */}
                    <div className={`p-3.5 rounded-2xl border flex flex-col items-center text-center space-y-2 transition duration-300 ${
                      janeDoeVerifications >= 5
                        ? 'bg-white dark:bg-slate-900/80 border-emerald-500/25 text-slate-800 dark:text-white shadow-2xs'
                        : 'bg-slate-100/30 dark:bg-slate-950/20 border-dashed border-slate-200 dark:border-slate-850 text-slate-400/80'
                    }`}>
                      <div className={`w-9 h-9 rounded-full flex items-center justify-center ${
                        janeDoeVerifications >= 5 
                          ? 'bg-emerald-500/10 text-emerald-500' 
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-400'
                      }`}>
                        <ShieldCheck className="w-5 h-5" />
                      </div>
                      <div>
                        <h5 className="text-[10px] font-black leading-tight text-slate-800 dark:text-slate-100">Watcher Badge</h5>
                        <p className="text-[8px] text-slate-400 mt-0.5 leading-normal">Verify 5+ community issues ({janeDoeVerifications}/5)</p>
                      </div>
                      <span className={`text-[8px] font-black px-1.5 py-0.5 rounded-xs ${
                        janeDoeVerifications >= 5 
                          ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400' 
                          : 'bg-slate-200 dark:bg-slate-800 text-slate-400'
                      }`}>
                        {janeDoeVerifications >= 5 ? 'UNLOCKED' : 'LOCKED'}
                      </span>
                    </div>

                    {/* Badge 3 */}
                    <div className={`p-3.5 rounded-2xl border flex flex-col items-center text-center space-y-2 transition duration-300 ${
                      janeDoeResolvedReports >= 3
                        ? 'bg-white dark:bg-slate-900/80 border-emerald-500/25 text-slate-800 dark:text-white shadow-2xs'
                        : 'bg-slate-100/30 dark:bg-slate-950/20 border-dashed border-slate-200 dark:border-slate-850 text-slate-400/80'
                    }`}>
                      <div className={`w-9 h-9 rounded-full flex items-center justify-center ${
                        janeDoeResolvedReports >= 3 
                          ? 'bg-emerald-500/10 text-emerald-500' 
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-400'
                      }`}>
                        <Star className="w-5 h-5" />
                      </div>
                      <div>
                        <h5 className="text-[10px] font-black leading-tight text-slate-800 dark:text-slate-100">Solver Badge</h5>
                        <p className="text-[8px] text-slate-400 mt-0.5 leading-normal">3 of your reports resolved ({janeDoeResolvedReports}/3)</p>
                      </div>
                      <span className={`text-[8px] font-black px-1.5 py-0.5 rounded-xs ${
                        janeDoeResolvedReports >= 3 
                          ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400' 
                          : 'bg-slate-200 dark:bg-slate-800 text-slate-400'
                      }`}>
                        {janeDoeResolvedReports >= 3 ? 'UNLOCKED' : 'LOCKED'}
                      </span>
                    </div>

                  </div>
                </div>

              </div>

              {/* Personal Feed Header */}
              <div className="border-t border-slate-150 dark:border-slate-800/80 pt-6 space-y-1">
                <h3 className="text-sm font-extrabold text-slate-900 dark:text-white uppercase tracking-wider">My Reported Incidents Feed</h3>
                <p className="text-xs text-slate-400">Manage, track upvotes, and monitor resolution timelines for your submitted tickets.</p>
              </div>

              {myReportsFeed.length === 0 ? (
                <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-3xl p-12 text-center max-w-md mx-auto space-y-4">
                  <div className="w-14 h-14 rounded-full bg-emerald-500/10 text-emerald-500 flex items-center justify-center mx-auto shadow-xs">
                    <Sparkles className="w-6 h-6" />
                  </div>
                  <div className="space-y-1">
                    <h3 className="text-sm font-extrabold text-slate-800 dark:text-white">No Reports Submitted</h3>
                    <p className="text-xs text-slate-400 leading-relaxed">
                      You haven't filed any municipal incidents yet. Help your community by reporting potholes, broken street lamps or water leaks in your local area!
                    </p>
                  </div>
                  <button
                    onClick={() => setCurrentTab('report')}
                    className="w-full bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-xs py-2.5 rounded-xl transition shadow-md shadow-emerald-500/10"
                  >
                    File Your First Report
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                  {myReportsFeed.map((issue) => (
                    <IssueCard
                      key={issue.id}
                      issue={issue}
                      onUpvote={handleUpvote}
                      onVerify={handleVerify}
                      onSelect={(item) => setSelectedModalIssue(item)}
                    />
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TAB 5: Dashboard analytics */}
          {currentTab === 'dashboard' && (
            <DashboardView issues={issues} />
          )}

            </>
          )}

        </div>
      </main>

      {/* Floating Detailed Modal overlay for deep interaction */}
      {selectedModalIssue && (
        <IssueDetailModal
          issue={selectedModalIssue}
          onClose={() => setSelectedModalIssue(null)}
          onUpvote={handleUpvote}
          onVerify={handleVerify}
          onAddComment={handleAddComment}
          isAdminMode={isAdminMode}
          onUpdateStatus={handleUpdateStatus}
        />
      )}

      {/* Dynamic Points toast notification */}
      <AnimatePresence>
        {pointsToast && (
          <motion.div
            initial={{ opacity: 0, y: 50, scale: 0.8 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -20, scale: 0.8 }}
            className="fixed bottom-20 md:bottom-8 right-6 z-50 bg-emerald-600 text-white rounded-2xl shadow-xl px-4 py-3 flex items-center gap-3 border border-emerald-400"
          >
            <div className="w-8 h-8 rounded-full bg-white/20 flex items-center justify-center font-black text-xs shrink-0">
              +{pointsToast.points}
            </div>
            <div>
              <div className="font-extrabold text-[11px] leading-tight">Civic Points Awarded!</div>
              <div className="text-[10px] opacity-90 leading-tight font-medium">{pointsToast.reason}</div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* First-Visit Onboarding Modal */}
      <AnimatePresence>
        {showOnboarding && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-slate-950/80 backdrop-blur-md z-[60] flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ scale: 0.9, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.9, y: 20 }}
              className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-3xl max-w-lg w-full overflow-hidden shadow-2xl relative flex flex-col p-6 md:p-8 space-y-6"
            >
              {/* Close Button top-right */}
              <button
                id="dismiss-onboarding-top"
                onClick={() => {
                  localStorage.setItem('citizen_onboarding_dismissed', 'true');
                  setShowOnboarding(false);
                }}
                className="absolute top-4 right-4 p-1.5 rounded-full bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-500 dark:text-slate-400 transition"
              >
                <X className="w-4 h-4" />
              </button>

              {/* Slider Content */}
              <div className="flex-1 flex flex-col items-center text-center space-y-4 pt-4">
                <AnimatePresence mode="wait">
                  {onboardingSlide === 0 && (
                    <motion.div
                      key="slide0"
                      initial={{ opacity: 0, x: 20 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: -20 }}
                      className="space-y-4 flex flex-col items-center"
                    >
                      <div className="w-16 h-16 bg-emerald-500/10 text-emerald-500 flex items-center justify-center rounded-2xl shadow-sm">
                        <HeartHandshake className="w-8 h-8" />
                      </div>
                      <div className="space-y-1.5">
                        <h3 className="text-lg font-black text-slate-900 dark:text-white uppercase tracking-wide">Welcome to Citizen Connect</h3>
                        <p className="text-xs text-slate-500 dark:text-slate-400 max-w-xs leading-relaxed">
                          Citizen Connect bridges the gap between active residents and city coordinators. Report community hazards, witness local works, and earn real-time impact rewards.
                        </p>
                      </div>
                    </motion.div>
                  )}

                  {onboardingSlide === 1 && (
                    <motion.div
                      key="slide1"
                      initial={{ opacity: 0, x: 20 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: -20 }}
                      className="space-y-4 flex flex-col items-center"
                    >
                      <div className="w-16 h-16 bg-purple-500/10 text-purple-500 flex items-center justify-center rounded-2xl shadow-sm">
                        <Sparkles className="w-8 h-8 animate-pulse" />
                      </div>
                      <div className="space-y-1.5">
                        <h3 className="text-lg font-black text-slate-900 dark:text-white uppercase tracking-wide">AI-Powered Dispatch</h3>
                        <p className="text-xs text-slate-500 dark:text-slate-400 max-w-xs leading-relaxed">
                          Our integrated Gemini AI model analyzes reported photos and text to suggest categorization, determine severity levels, and auto-route notifications to municipal dispatchers.
                        </p>
                      </div>
                    </motion.div>
                  )}

                  {onboardingSlide === 2 && (
                    <motion.div
                      key="slide2"
                      initial={{ opacity: 0, x: 20 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: -20 }}
                      className="space-y-4 flex flex-col items-center"
                    >
                      <div className="w-16 h-16 bg-sky-500/10 text-sky-500 flex items-center justify-center rounded-2xl shadow-sm">
                        <ShieldCheck className="w-8 h-8" />
                      </div>
                      <div className="space-y-1.5">
                        <h3 className="text-lg font-black text-slate-900 dark:text-white uppercase tracking-wide">Cooperative Impact</h3>
                        <p className="text-xs text-slate-500 dark:text-slate-400 max-w-xs leading-relaxed">
                          Witness neighbor cases to trigger status verification. Earn XP for reporting, verifying, and getting incidents resolved to level up your civic champion rank!
                        </p>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              {/* Slider Controls */}
              <div className="flex items-center justify-between border-t border-slate-100 dark:border-slate-800 pt-4">
                {/* Dots indicators */}
                <div className="flex gap-1.5">
                  {[0, 1, 2].map((idx) => (
                    <button
                      key={idx}
                      onClick={() => setOnboardingSlide(idx)}
                      className={`h-2 rounded-full transition-all duration-300 ${
                        onboardingSlide === idx ? 'w-5 bg-emerald-500' : 'w-2 bg-slate-200 dark:bg-slate-700'
                      }`}
                    />
                  ))}
                </div>

                {/* Back / Next buttons */}
                <div className="flex items-center gap-2">
                  {onboardingSlide > 0 && (
                    <button
                      onClick={() => setOnboardingSlide(onboardingSlide - 1)}
                      className="px-4 py-2 text-xs font-bold text-slate-500 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-xl transition"
                    >
                      Back
                    </button>
                  )}

                  {onboardingSlide < 2 ? (
                    <button
                      onClick={() => setOnboardingSlide(onboardingSlide + 1)}
                      className="px-5 py-2.5 bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-950 text-xs font-black rounded-xl transition"
                    >
                      Next
                    </button>
                  ) : (
                    <button
                      onClick={() => {
                        localStorage.setItem('citizen_onboarding_dismissed', 'true');
                        setShowOnboarding(false);
                      }}
                      className="px-5 py-2.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-black rounded-xl shadow-md transition"
                    >
                      Get Started
                    </button>
                  )}
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

    </div>
  );
}
