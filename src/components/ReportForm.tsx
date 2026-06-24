import React, { useState, useRef, useEffect } from 'react';
import { Camera, MapPin, Upload, Sparkles, Check, Info, FilePlus, RefreshCcw, Locate, Trash2, GitMerge, AlertTriangle, ExternalLink } from 'lucide-react';
import { Issue, IssueCategory } from '../types';
import { NEIGHBORHOODS } from '../data/mockIssues';

interface ReportFormProps {
  issues: Issue[];
  onSubmit: (newIssue: Omit<Issue, 'id' | 'reportedBy' | 'reportedAt' | 'upvotes' | 'votedByMe' | 'verifications' | 'verifiedByMe' | 'timeline' | 'comments'>) => void;
  onCancel: () => void;
  onSelectIssue?: (issue: Issue) => void;
  onMergeWithDuplicate?: (existingId: string) => void;
}

// Preset photo assets to simplify quick-testing inside the preview
const PRESET_PHOTOS = [
  {
    id: 'pothole',
    category: 'Pothole' as IssueCategory,
    label: 'Road Pothole',
    url: 'https://images.unsplash.com/photo-1599740831144-53df4022a0c7?auto=format&fit=crop&w=600&q=80'
  },
  {
    id: 'leak',
    category: 'Water Leakage' as IssueCategory,
    label: 'Burst Pipe',
    url: 'https://images.unsplash.com/photo-1504307651254-35680f356dfd?auto=format&fit=crop&w=600&q=80'
  },
  {
    id: 'streetlight',
    category: 'Broken Streetlight' as IssueCategory,
    label: 'Dark Streetlamp',
    url: 'https://images.unsplash.com/photo-1473163928189-364b2c4e1135?auto=format&fit=crop&w=600&q=80'
  },
  {
    id: 'litter',
    category: 'Garbage & Waste' as IssueCategory,
    label: 'Garbage Pile',
    url: 'https://images.unsplash.com/photo-1611284446314-60a58ac0deb9?auto=format&fit=crop&w=600&q=80'
  },
  {
    id: 'graffiti',
    category: 'Vandalism' as IssueCategory,
    label: 'Park Graffiti',
    url: 'https://images.unsplash.com/photo-1579783900882-c0d3dad7b119?auto=format&fit=crop&w=600&q=80'
  }
];

// Easy templates to auto-fill description and title for rapid trial
const TEMPLATES = [
  {
    category: 'Pothole' as IssueCategory,
    title: 'Debris & Deep Pothole on Pine Street',
    desc: 'There is a severe pothole about 6 inches deep in the northbound lane of Pine Street, right near the highway slip road entrance. It forces vehicles to swerve to avoid tire damage.',
    address: '102 Pine Street, opposite Shell Gas',
    neighborhood: 'Westside',
    lat: 42,
    lng: 18
  },
  {
    category: 'Broken Streetlight' as IssueCategory,
    title: 'Entire block of streetlights completely dead',
    desc: 'The entire line of streetlights along Jefferson Avenue has failed for the past two nights. The street is completely dark, creating safety concerns for children and residents walking home.',
    address: '800 Jefferson Avenue, near the library',
    neighborhood: 'Downtown',
    lat: 31,
    lng: 55
  },
  {
    category: 'Water Leakage' as IssueCategory,
    title: 'Gushing Fire Hydrant Leaking',
    desc: 'A fire hydrant appears to have a slow but persistent high-pressure leak spraying water directly onto the bike lanes, forming an icy hazard in the shade.',
    address: 'Corner of 4th St & Broadway Ave',
    neighborhood: 'East End',
    lat: 65,
    lng: 78
  }
];

export default function ReportForm({ issues, onSubmit, onCancel, onSelectIssue, onMergeWithDuplicate }: ReportFormProps) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<IssueCategory>('Pothole');
  const [neighborhood, setNeighborhood] = useState(NEIGHBORHOODS[0]);
  const [address, setAddress] = useState('');
  const [lat, setLat] = useState(50);
  const [lng, setLng] = useState(50);
  const [severity, setSeverity] = useState<'Low' | 'Medium' | 'High' | 'Critical'>('Medium');

  const [isCheckingTriage, setIsCheckingTriage] = useState(false);
  const [triageError, setTriageError] = useState<string | null>(null);
  const [triageResult, setTriageResult] = useState<any>(null);
  const [duplicateMatch, setDuplicateMatch] = useState<{
    id: string;
    confidence: number;
    reason: string;
    title: string;
  } | null>(null);
  const [showDuplicateWarning, setShowDuplicateWarning] = useState(false);
  
  // Real Geolocation values
  const [realLat, setRealLat] = useState<number | null>(null);
  const [realLng, setRealLng] = useState<number | null>(null);
  const [isLocating, setIsLocating] = useState(false);

  // Photos: Presets, Upload File, and Webcam camera capture
  const [photoSourceType, setPhotoSourceType] = useState<'presets' | 'upload' | 'camera'>('presets');
  const [imageUrl, setImageUrl] = useState(PRESET_PHOTOS[0].url);
  const [selectedPresetId, setSelectedPresetId] = useState('pothole');
  const [customImageUrl, setCustomImageUrl] = useState('');
  const [isCustomImage, setIsCustomImage] = useState(false);
  
  // Camera capture state
  const [cameraStream, setCameraStream] = useState<MediaStream | null>(null);
  const [isCameraActive, setIsCameraActive] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);

  // AI Assistant states
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [aiAnalysisResult, setAiAnalysisResult] = useState<{
    suggested_category: string;
    severity: 'Low' | 'Medium' | 'High' | 'Critical';
    ai_summary: string;
    duplicate_risk_keywords: string[];
  } | null>(null);

  // Handle camera stream lifecycle
  useEffect(() => {
    return () => {
      if (cameraStream) {
        cameraStream.getTracks().forEach(track => track.stop());
      }
    };
  }, [cameraStream]);

  const handlePresetSelect = (preset: typeof PRESET_PHOTOS[0]) => {
    setSelectedPresetId(preset.id);
    setImageUrl(preset.url);
    setCategory(preset.category);
    setIsCustomImage(false);
  };

  const applyTemplate = (tpl: typeof TEMPLATES[0]) => {
    setTitle(tpl.title);
    setDescription(tpl.desc);
    setCategory(tpl.category);
    setAddress(tpl.address);
    setNeighborhood(tpl.neighborhood);
    setLat(tpl.lat);
    setLng(tpl.lng);

    // Sync matching photo preset if available
    const matchedPreset = PRESET_PHOTOS.find(p => p.category === tpl.category);
    if (matchedPreset) {
      handlePresetSelect(matchedPreset);
    }
  };

  // Browser Location Capture Auto-Fill
  const handleDetectLocation = () => {
    if (!navigator.geolocation) {
      alert("Browser Geolocation is not supported on this device.");
      return;
    }
    setIsLocating(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const { latitude, longitude } = position.coords;
        setRealLat(latitude);
        setRealLng(longitude);
        
        // Populate standard address line if empty
        if (!address.trim()) {
          setAddress(`📍 Geolocation Coords: ${latitude.toFixed(5)}, ${longitude.toFixed(5)}`);
        }

        // Map real coordinates to grid percentage for our township interactive grid-map
        const mappedX = Math.abs(Math.round((longitude * 1000) % 100));
        const mappedY = Math.abs(Math.round((latitude * 1000) % 100));
        setLng(mappedX);
        setLat(mappedY);
        setIsLocating(false);
      },
      (error) => {
        console.error("Geolocation capture error:", error);
        setIsLocating(false);
        alert("Unable to retrieve location. Please click on the township map below to set coordinates manually.");
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  // Handle photo file uploads
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        const dataUrl = reader.result as string;
        setCustomImageUrl(dataUrl);
        setIsCustomImage(true);
      };
      reader.readAsDataURL(file);
    }
  };

  // Setup/Tear down video stream for native webcam camera capture
  const startCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment', width: 400, height: 300 }
      });
      setCameraStream(stream);
      setIsCameraActive(true);
      setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
      }, 100);
    } catch (err) {
      console.error("Camera stream retrieval failed:", err);
      alert("Could not access camera. Please upload an image file instead.");
    }
  };

  const stopCamera = () => {
    if (cameraStream) {
      cameraStream.getTracks().forEach(track => track.stop());
      setCameraStream(null);
    }
    setIsCameraActive(false);
  };

  const capturePhoto = () => {
    if (videoRef.current) {
      const canvas = document.createElement('canvas');
      canvas.width = videoRef.current.videoWidth || 400;
      canvas.height = videoRef.current.videoHeight || 300;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(videoRef.current, 0, 0, canvas.width, canvas.height);
        const base64Url = canvas.toDataURL('image/jpeg');
        setCustomImageUrl(base64Url);
        setIsCustomImage(true);
        stopCamera();
      }
    }
  };

  // Trigger server-side Gemini API AI Auto-Categorization & Enrichment
  const handleAiCategorization = async () => {
    if (!description.trim()) {
      alert("Please provide a description first so that Gemini Civic AI can analyze the incident correctly!");
      return;
    }

    setIsAnalyzing(true);
    setAiError(null);
    const finalImage = isCustomImage && customImageUrl.trim() ? customImageUrl.trim() : imageUrl;

    try {
      const response = await fetch('/api/gemini/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          image: finalImage,
          description: description.trim(),
          title: title.trim()
        })
      });

      if (!response.ok) {
        throw new Error(`AI categorization request failed with status: ${response.status}`);
      }

      const data = await response.json();
      setAiAnalysisResult(data);

      // Map suggested_category if valid, else fallback
      if (data.suggested_category) {
        const validCats: IssueCategory[] = ['Pothole', 'Water Leakage', 'Broken Streetlight', 'Garbage & Waste', 'Vandalism', 'Other'];
        if (validCats.includes(data.suggested_category as IssueCategory)) {
          setCategory(data.suggested_category as IssueCategory);
        } else if (data.suggested_category.toLowerCase().includes('pothole') || data.suggested_category.toLowerCase().includes('road')) {
          setCategory('Pothole');
        } else if (data.suggested_category.toLowerCase().includes('water') || data.suggested_category.toLowerCase().includes('leak')) {
          setCategory('Water Leakage');
        } else if (data.suggested_category.toLowerCase().includes('light') || data.suggested_category.toLowerCase().includes('lamp')) {
          setCategory('Broken Streetlight');
        } else if (data.suggested_category.toLowerCase().includes('garbage') || data.suggested_category.toLowerCase().includes('waste') || data.suggested_category.toLowerCase().includes('trash')) {
          setCategory('Garbage & Waste');
        } else if (data.suggested_category.toLowerCase().includes('vandal') || data.suggested_category.toLowerCase().includes('graffiti')) {
          setCategory('Vandalism');
        } else {
          setCategory('Other');
        }
      }

      if (data.severity) {
        setSeverity(data.severity);
      }
    } catch (err: any) {
      console.error("AI Enrichment Failure:", err);
      setAiError(err.message || "An unexpected error occurred during AI analysis.");
    } finally {
      setIsAnalyzing(false);
    }
  };

  const finalizeSubmission = (triageData: any) => {
    const finalImage = isCustomImage && customImageUrl.trim() ? customImageUrl.trim() : imageUrl;

    // Map suggested category to valid category types
    let finalCategory: IssueCategory = category;
    if (triageData?.suggested_category) {
      const validCats: IssueCategory[] = ['Pothole', 'Water Leakage', 'Broken Streetlight', 'Garbage & Waste', 'Vandalism', 'Other'];
      if (validCats.includes(triageData.suggested_category as IssueCategory)) {
        finalCategory = triageData.suggested_category as IssueCategory;
      }
    }

    onSubmit({
      title: title.trim(),
      description: description.trim(),
      category: finalCategory,
      status: 'Reported',
      location: {
        address: address.trim(),
        lat,
        lng,
        neighborhood
      },
      image: finalImage,
      severity: triageData?.severity || severity,
      aiSummary: triageData?.ai_summary || "Reported via Citizen Dashboard.",
      duplicateRiskKeywords: triageData?.duplicate_risk_keywords || [],
      agentActivityLog: triageData?.agent_steps ? {
        timestamp: new Date().toISOString(),
        steps: triageData.agent_steps,
        departmentNotification: triageData.department_notification,
        autoFlaggedPriority: triageData.auto_flagged_priority
      } : undefined
    });
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !description.trim() || !address.trim()) return;

    setIsCheckingTriage(true);
    setTriageError(null);

    const finalImage = isCustomImage && customImageUrl.trim() ? customImageUrl.trim() : imageUrl;

    try {
      const response = await fetch('/api/gemini/triage', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: title.trim(),
          description: description.trim(),
          category,
          location: {
            address: address.trim(),
            lat,
            lng,
            neighborhood
          },
          openIssues: issues,
          image: finalImage
        })
      });

      if (!response.ok) {
        throw new Error(`Triage request failed with status: ${response.status}`);
      }

      const data = await response.json();
      setTriageResult(data);

      if (data.duplicate_detected && data.duplicate_id) {
        const matchedIssue = issues.find(i => i.id === data.duplicate_id);
        setDuplicateMatch({
          id: data.duplicate_id,
          confidence: data.duplicate_confidence,
          reason: data.duplicate_reason,
          title: matchedIssue ? matchedIssue.title : "Nearby Incident"
        });
        setShowDuplicateWarning(true);
      } else {
        finalizeSubmission(data);
      }
    } catch (err: any) {
      console.error("AI Triage Dispatch Failure:", err);
      // Fallback submit if the API fails
      onSubmit({
        title: title.trim(),
        description: description.trim(),
        category,
        status: 'Reported',
        location: {
          address: address.trim(),
          lat,
          lng,
          neighborhood
        },
        image: finalImage,
        severity,
        aiSummary: aiAnalysisResult?.ai_summary || "Reported via Citizen Dashboard (Triage API Offline).",
        duplicateRiskKeywords: aiAnalysisResult?.duplicate_risk_keywords || []
      });
    } finally {
      setIsCheckingTriage(false);
    }
  };

  // Click handler on coordinate mini-map grid
  const handleMapClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const pctX = Math.round((x / rect.width) * 100);
    const pctY = Math.round((y / rect.height) * 100);
    setLng(pctX);
    setLat(pctY);
  };

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-3xl p-6 md:p-8 space-y-8 max-w-3xl mx-auto shadow-sm relative">
      {/* Immersive AI Triage Loader */}
      {isCheckingTriage && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-md z-50 flex items-center justify-center p-4 animate-fade-in">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 md:p-8 max-w-md w-full shadow-2xl text-center space-y-6">
            <div className="relative w-20 h-20 mx-auto">
              <div className="absolute inset-0 rounded-full border-4 border-emerald-500/10 border-t-emerald-500 animate-spin" />
              <div className="absolute inset-3 bg-emerald-500/10 rounded-full flex items-center justify-center animate-pulse">
                <Sparkles className="w-8 h-8 text-emerald-500" />
              </div>
            </div>

            <div className="space-y-2">
              <h3 className="text-lg font-black text-white uppercase tracking-wider">AI Municipal Dispatch Triage</h3>
              <p className="text-xs text-slate-400 max-w-xs mx-auto">
                Our autonomous agent is validating the report, assessing municipal hazards, and scanning nearby active reports within a 250m geofence...
              </p>
            </div>

            <div className="space-y-3 text-left bg-slate-950/50 p-4 rounded-2xl border border-slate-800 text-[11px] font-mono">
              <div className="flex items-center gap-2 text-emerald-400">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping" />
                <span>[Active] Scanning geocoded buffer...</span>
              </div>
              <div className="flex items-center gap-2 text-emerald-500">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-700" />
                <span>[Pending] AI Categorization & Severity Rating</span>
              </div>
              <div className="flex items-center gap-2 text-emerald-500">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-700" />
                <span>[Pending] Duplicate Spatial Merging Scan</span>
              </div>
              <div className="flex items-center gap-2 text-emerald-500">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-700" />
                <span>[Pending] Critical Safeguard Verification</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Spatial Duplicate Warning Dialog */}
      {showDuplicateWarning && duplicateMatch && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-md z-50 flex items-center justify-center p-4 animate-fade-in">
          <div className="bg-slate-900 border border-amber-500/20 rounded-3xl p-6 md:p-8 max-w-lg w-full shadow-2xl space-y-6 relative overflow-hidden text-left">
            <div className="absolute -right-6 -top-6 w-24 h-24 bg-amber-500/10 rounded-full blur-xl animate-pulse" />
            
            <div className="flex items-start gap-4">
              <div className="p-3 bg-amber-500/10 rounded-2xl border border-amber-500/20 text-amber-400 shrink-0">
                <AlertTriangle className="w-7 h-7 animate-bounce" />
              </div>
              <div className="space-y-1">
                <span className="text-[10px] font-black uppercase text-amber-400 tracking-wider bg-amber-500/10 border border-amber-500/20 px-2.5 py-0.5 rounded-md">
                  Duplicate Alert Match: {duplicateMatch.confidence}%
                </span>
                <h3 className="text-base font-black text-white leading-snug">
                  Similar Incident Already Active
                </h3>
                <p className="text-[11px] text-slate-400 leading-normal">
                  Our spatial duplicate analysis detected a highly similar incident reported nearby.
                </p>
              </div>
            </div>

            {/* Existing matched incident details */}
            <div className="bg-slate-950/60 border border-slate-800 p-4 rounded-2xl space-y-2.5">
              <div className="flex justify-between items-start gap-2">
                <h4 className="text-xs font-black text-slate-200 uppercase tracking-wide">
                  "{duplicateMatch.title}"
                </h4>
                {onSelectIssue && (
                  <button
                    type="button"
                    onClick={() => {
                      const matched = issues.find(i => i.id === duplicateMatch.id);
                      if (matched) {
                        onSelectIssue(matched);
                        setShowDuplicateWarning(false);
                      }
                    }}
                    className="text-[10px] text-amber-400 hover:text-amber-300 font-extrabold flex items-center gap-1 shrink-0"
                  >
                    Inspect Details <ExternalLink className="w-3 h-3" />
                  </button>
                )}
              </div>
              
              <p className="text-[11px] text-slate-400 leading-normal italic bg-slate-900/50 p-2.5 rounded-xl border border-slate-800/40">
                "AI Dispatcher: {duplicateMatch.reason}"
              </p>
            </div>

            {/* Options */}
            <div className="space-y-2">
              <button
                type="button"
                onClick={() => {
                  if (onMergeWithDuplicate) {
                    onMergeWithDuplicate(duplicateMatch.id);
                  }
                  setShowDuplicateWarning(false);
                }}
                className="w-full bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs py-3 rounded-xl shadow-md flex items-center justify-center gap-2 transition cursor-pointer"
              >
                <GitMerge className="w-4 h-4" />
                Yes, Upvote & Witness Existing Report instead
              </button>
              
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setShowDuplicateWarning(false)}
                  className="bg-slate-800 hover:bg-slate-750 border border-slate-700 text-slate-300 font-black text-xs py-2.5 rounded-xl transition cursor-pointer"
                >
                  Edit My Report
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowDuplicateWarning(false);
                    finalizeSubmission(triageResult);
                  }}
                  className="bg-slate-950 hover:bg-slate-900 border border-slate-800 text-slate-400 hover:text-slate-200 font-black text-xs py-2.5 rounded-xl transition cursor-pointer"
                >
                  Submit as New Anyway
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Header */}
      <div className="border-b border-slate-100 dark:border-slate-800 pb-4 flex items-start justify-between">
        <div>
          <h2 className="text-xl font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
            <FilePlus className="w-5.5 h-5.5 text-emerald-500" />
            Report Local Civic Issue
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Your report will be displayed on the public township roadmap. Admins will verify it, and citizens can upvote to raise urgency.
          </p>
        </div>
      </div>

      {/* Developer Presets Quick Fill */}
      <div className="space-y-3 bg-slate-50 dark:bg-slate-950 p-4 rounded-2xl border border-slate-100 dark:border-slate-800/80">
        <div className="flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-emerald-400" />
          <h4 className="text-xs font-extrabold text-slate-700 dark:text-slate-350 uppercase tracking-wide">Developer Quick-Fill Presets</h4>
        </div>
        <p className="text-[11px] text-slate-400 leading-relaxed">
          Select one of our templates to auto-populate complex test data instantly for fast UI review.
        </p>
        <div className="flex flex-wrap gap-2 pt-1">
          {TEMPLATES.map((tpl, i) => (
            <button
              key={i}
              type="button"
              onClick={() => applyTemplate(tpl)}
              className="px-3.5 py-1.5 rounded-lg bg-white dark:bg-slate-900 text-xs font-bold border border-slate-200/80 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-emerald-500 hover:text-emerald-500 dark:hover:border-emerald-500 dark:hover:text-emerald-400 transition"
            >
              Preset: {tpl.category}
            </button>
          ))}
        </div>
      </div>

      <form onSubmit={handleFormSubmit} className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          
          {/* Left Column: Form Fields */}
          <div className="space-y-5">
            {/* Title */}
            <div className="space-y-1.5">
              <label className="text-xs font-black text-slate-400 uppercase tracking-wider">Report Headline</label>
              <input
                type="text"
                required
                placeholder="e.g. Clogged drain causing street flood"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white rounded-xl px-4 py-2.5 text-sm placeholder:text-slate-400 focus:ring-2 focus:ring-emerald-500 focus:outline-none transition"
              />
            </div>

            {/* Description */}
            <div className="space-y-1.5">
              <label className="text-xs font-black text-slate-400 uppercase tracking-wider">Detailed Description</label>
              <textarea
                required
                rows={4}
                placeholder="Describe the severity, when you first noticed it, and any immediate impact or vehicle risk..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white rounded-xl px-4 py-2.5 text-sm placeholder:text-slate-400 focus:ring-2 focus:ring-emerald-500 focus:outline-none transition resize-none"
              />
            </div>

            {/* Category selection */}
            <div className="space-y-1.5">
              <div className="flex justify-between items-center">
                <label className="text-xs font-black text-slate-400 uppercase tracking-wider">Issue Category</label>
                {aiAnalysisResult && (
                  <span className="text-[10px] bg-emerald-500/10 text-emerald-500 dark:text-emerald-400 px-2 py-0.5 rounded font-extrabold flex items-center gap-1">
                    <Check className="w-3 h-3" /> AI Suggested
                  </span>
                )}
              </div>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as IssueCategory)}
                className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white rounded-xl px-4 py-2.5 text-sm font-semibold focus:ring-2 focus:ring-emerald-500 focus:outline-none cursor-pointer"
              >
                <option value="Pothole">Pothole & Roads</option>
                <option value="Water Leakage">Water Leakage</option>
                <option value="Broken Streetlight">Broken Streetlight</option>
                <option value="Garbage & Waste">Garbage & Waste</option>
                <option value="Vandalism">Vandalism / Damage</option>
                <option value="Other">Other Issues</option>
              </select>
            </div>

            {/* Severity selection */}
            <div className="space-y-1.5">
              <div className="flex justify-between items-center">
                <label className="text-xs font-black text-slate-400 uppercase tracking-wider">Severity Priority (Overrideable)</label>
                {aiAnalysisResult && (
                  <span className="text-[10px] bg-emerald-500/10 text-emerald-500 dark:text-emerald-400 px-2 py-0.5 rounded font-extrabold flex items-center gap-1">
                    <Check className="w-3 h-3" /> AI Predicted
                  </span>
                )}
              </div>
              <select
                value={severity}
                onChange={(e) => setSeverity(e.target.value as any)}
                className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white rounded-xl px-4 py-2.5 text-sm font-semibold focus:ring-2 focus:ring-emerald-500 focus:outline-none cursor-pointer"
              >
                <option value="Low">Low Priority</option>
                <option value="Medium">Medium Priority</option>
                <option value="High">High Priority</option>
                <option value="Critical">Critical Priority</option>
              </select>
            </div>
          </div>

          {/* Right Column: Photo source tab selection & Coordinates */}
          <div className="space-y-5">
            {/* Verify with photo card */}
            <div className="space-y-2.5">
              <label className="text-xs font-black text-slate-400 uppercase tracking-wider block">Verify with Photo</label>
              
              {/* Photo selection tabs */}
              <div className="flex bg-slate-50 dark:bg-slate-950 p-1.5 rounded-xl border border-slate-200/80 dark:border-slate-800 text-xs">
                <button
                  type="button"
                  onClick={() => { setPhotoSourceType('presets'); stopCamera(); }}
                  className={`flex-1 py-1.5 rounded-lg text-center font-bold transition-all ${
                    photoSourceType === 'presets' ? 'bg-white dark:bg-slate-900 shadow-sm text-emerald-500' : 'text-slate-500'
                  }`}
                >
                  Presets
                </button>
                <button
                  type="button"
                  onClick={() => { setPhotoSourceType('upload'); stopCamera(); }}
                  className={`flex-1 py-1.5 rounded-lg text-center font-bold transition-all ${
                    photoSourceType === 'upload' ? 'bg-white dark:bg-slate-900 shadow-sm text-emerald-500' : 'text-slate-500'
                  }`}
                >
                  Upload File
                </button>
                <button
                  type="button"
                  onClick={() => { setPhotoSourceType('camera'); startCamera(); }}
                  className={`flex-1 py-1.5 rounded-lg text-center font-bold transition-all ${
                    photoSourceType === 'camera' ? 'bg-white dark:bg-slate-900 shadow-sm text-emerald-500' : 'text-slate-500'
                  }`}
                >
                  Webcam
                </button>
              </div>

              {/* View 1: Presets Selection */}
              {photoSourceType === 'presets' && (
                <div className="space-y-3">
                  <div className="grid grid-cols-5 gap-1.5">
                    {PRESET_PHOTOS.map((preset) => {
                      const isSelected = !isCustomImage && selectedPresetId === preset.id;
                      return (
                        <button
                          key={preset.id}
                          type="button"
                          onClick={() => handlePresetSelect(preset)}
                          className={`relative aspect-square rounded-lg overflow-hidden border-2 transition-all ${
                            isSelected ? 'border-emerald-500 scale-105 shadow-md' : 'border-slate-100 dark:border-slate-800 opacity-60 hover:opacity-100'
                          }`}
                          title={preset.label}
                        >
                          <img
                            src={preset.url}
                            alt={preset.label}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover"
                          />
                          {isSelected && (
                            <div className="absolute inset-0 bg-emerald-500/10 flex items-center justify-center">
                              <Check className="w-4 h-4 text-emerald-500 bg-white dark:bg-slate-900 rounded-full p-0.5" />
                            </div>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* View 2: Drag and drop/Manual upload */}
              {photoSourceType === 'upload' && (
                <div className="border border-dashed border-slate-200 dark:border-slate-800 rounded-2xl p-4 text-center bg-slate-50/50 dark:bg-slate-950/20">
                  {isCustomImage && customImageUrl.startsWith('data:image') ? (
                    <div className="space-y-3">
                      <div className="relative w-32 h-32 mx-auto rounded-xl overflow-hidden border border-slate-100 dark:border-slate-800">
                        <img src={customImageUrl} alt="Uploaded preview" className="w-full h-full object-cover" />
                        <button
                          type="button"
                          onClick={() => { setCustomImageUrl(''); setIsCustomImage(false); }}
                          className="absolute top-1 right-1 bg-rose-500 text-white rounded-full p-1 shadow-md hover:bg-rose-600 transition"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <p className="text-[10px] text-emerald-500 font-extrabold flex items-center justify-center gap-1">
                        <Check className="w-3.5 h-3.5" /> Custom photo uploaded successfully
                      </p>
                    </div>
                  ) : (
                    <label className="cursor-pointer block py-4 space-y-2">
                      <div className="w-10 h-10 rounded-full bg-emerald-500/10 text-emerald-500 flex items-center justify-center mx-auto">
                        <Upload className="w-5 h-5" />
                      </div>
                      <div>
                        <p className="text-xs font-bold text-slate-700 dark:text-slate-350">Drag and drop file or click to choose</p>
                        <p className="text-[10px] text-slate-400 mt-1">Supports PNG, JPG, or JPEG formats</p>
                      </div>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleFileUpload}
                        className="hidden"
                      />
                    </label>
                  )}
                </div>
              )}

              {/* View 3: Live Camera Capture */}
              {photoSourceType === 'camera' && (
                <div className="border border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-3 rounded-2xl text-center space-y-3">
                  {isCameraActive ? (
                    <div className="space-y-3">
                      <div className="relative aspect-video rounded-xl overflow-hidden bg-black max-w-xs mx-auto">
                        <video
                          ref={videoRef}
                          autoPlay
                          playsInline
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="flex justify-center gap-2">
                        <button
                          type="button"
                          onClick={capturePhoto}
                          className="px-4 py-1.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-black rounded-lg shadow-md transition flex items-center gap-1"
                        >
                          <Camera className="w-3.5 h-3.5" /> Snap Photo
                        </button>
                        <button
                          type="button"
                          onClick={stopCamera}
                          className="px-3 py-1.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 text-xs font-bold rounded-lg transition"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="py-4 text-center space-y-3">
                      {isCustomImage && customImageUrl.startsWith('data:image') ? (
                        <div className="space-y-3">
                          <div className="relative w-32 h-32 mx-auto rounded-xl overflow-hidden border border-slate-100 dark:border-slate-800 animate-fade-in">
                            <img src={customImageUrl} alt="Captured camera preview" className="w-full h-full object-cover" />
                            <button
                              type="button"
                              onClick={() => { setCustomImageUrl(''); setIsCustomImage(false); }}
                              className="absolute top-1 right-1 bg-rose-500 text-white rounded-full p-1 shadow-md hover:bg-rose-600 transition"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                          <p className="text-[10px] text-emerald-500 font-extrabold flex items-center justify-center gap-1">
                            <Check className="w-3.5 h-3.5" /> Camera snapshot saved!
                          </p>
                        </div>
                      ) : (
                        <p className="text-xs text-slate-400">Webcam stream deactivated.</p>
                      )}
                      <button
                        type="button"
                        onClick={startCamera}
                        className="px-4 py-2 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-500 text-xs font-black rounded-lg border border-emerald-500/20 transition flex items-center gap-1.5 mx-auto"
                      >
                        <Camera className="w-4 h-4" /> Initialize Camera Stream
                      </button>
                    </div>
                  )}
                </div>
              )}

              {/* Enter custom URL string as secondary choice */}
              {!isCameraActive && (
                <div className="pt-1 border-t border-slate-100 dark:border-slate-800/85">
                  <button
                    type="button"
                    onClick={() => setIsCustomImage(true)}
                    className={`text-[10px] font-bold underline ${isCustomImage ? 'text-emerald-500' : 'text-slate-400 hover:text-slate-600'}`}
                  >
                    Or enter custom web image URL instead
                  </button>
                  {isCustomImage && !customImageUrl.startsWith('data:image') && (
                    <input
                      type="url"
                      placeholder="https://example.com/photo.jpg"
                      value={customImageUrl}
                      onChange={(e) => setCustomImageUrl(e.target.value)}
                      className="w-full mt-1.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-950 dark:text-white rounded-xl px-3 py-1.5 text-xs placeholder:text-slate-500 focus:ring-2 focus:ring-emerald-500 focus:outline-none transition"
                    />
                  )}
                </div>
              )}
            </div>

            {/* Address */}
            <div className="space-y-1.5">
              <label className="text-xs font-black text-slate-400 uppercase tracking-wider block">Street Address / Landmark</label>
              <div className="flex gap-2">
                <input
                  type="text"
                  required
                  placeholder="e.g. 505 East River Rd, next to playground"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  className="flex-1 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white rounded-xl px-4 py-2.5 text-sm placeholder:text-slate-400 focus:ring-2 focus:ring-emerald-500 focus:outline-none transition"
                />
                
                {/* Geolocation trigger */}
                <button
                  type="button"
                  onClick={handleDetectLocation}
                  disabled={isLocating}
                  className={`px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:border-emerald-500 hover:text-emerald-500 dark:hover:border-emerald-500 dark:hover:text-emerald-400 transition flex items-center justify-center relative shadow-xs shrink-0 ${
                    isLocating ? 'opacity-70 cursor-not-allowed' : ''
                  }`}
                  title="Capture current browser location coordinates"
                >
                  <Locate className={`w-4 h-4 ${isLocating ? 'animate-spin text-emerald-500' : ''}`} />
                </button>
              </div>
              
              {realLat !== null && realLng !== null && (
                <div className="text-[10px] font-semibold text-emerald-500 dark:text-emerald-400 bg-emerald-500/10 px-3 py-1.5 rounded-lg border border-emerald-500/10 flex items-center justify-between">
                  <span>GPS Capture: {realLat.toFixed(6)}, {realLng.toFixed(6)}</span>
                  <button
                    type="button"
                    onClick={() => { setRealLat(null); setRealLng(null); }}
                    className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                  >
                    Clear GPS
                  </button>
                </div>
              )}
            </div>

            {/* Neighborhood Dropdown */}
            <div className="space-y-1.5">
              <label className="text-xs font-black text-slate-400 uppercase tracking-wider block">Township Neighborhood</label>
              <select
                value={neighborhood}
                onChange={(e) => setNeighborhood(e.target.value)}
                className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white rounded-xl px-4 py-2.5 text-sm font-semibold focus:ring-2 focus:ring-emerald-500 focus:outline-none cursor-pointer"
              >
                {NEIGHBORHOODS.map((nh) => (
                  <option key={nh} value={nh}>{nh}</option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Map Coordinate Pinpoint */}
        <div className="space-y-3 bg-slate-50 dark:bg-slate-950 p-4.5 rounded-2xl border border-slate-100 dark:border-slate-800/80">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5">
              <MapPin className="w-4 h-4 text-emerald-500" />
              <h4 className="text-xs font-extrabold text-slate-700 dark:text-slate-300 uppercase tracking-wide">Coordinate Pinpoint Map</h4>
            </div>
            <span className="text-[10px] font-mono text-slate-400">Selected Pin: X={lng}%, Y={lat}%</span>
          </div>
          <p className="text-[11px] text-slate-400 leading-normal mb-3">
            Click anywhere on the grid below to mark the precise coordinates where city maintenance can find the issue.
          </p>

          {/* Miniature interactive coordinate pad */}
          <div 
            onClick={handleMapClick}
            className="h-28 bg-[#e2e8f0] dark:bg-[#0f172a] rounded-xl relative overflow-hidden border border-slate-200 dark:border-slate-800 cursor-crosshair select-none"
          >
            {/* Fake topological grids */}
            <div className="absolute inset-0 opacity-10 bg-[linear-gradient(to_right,#808080_1px,transparent_1px),linear-gradient(to_bottom,#808080_1px,transparent_1px)] bg-[size:14px_24px]" />
            <span className="absolute left-[30%] top-0 bottom-0 w-0.5 bg-blue-400/20" />
            <span className="absolute left-0 right-0 top-[40%] h-0.5 bg-blue-400/20" />
            <span className="absolute left-[45%] top-[45%] text-[9px] font-bold text-slate-400/60 dark:text-slate-500/50 uppercase">Township Center</span>

            {/* Selected Pin Indicator */}
            <div 
              className="absolute transform -translate-x-1/2 -translate-y-1/2 flex flex-col items-center z-10 transition-all duration-150"
              style={{ top: `${lat}%`, left: `${lng}%` }}
            >
              <div className="w-4.5 h-4.5 bg-emerald-500 ring-4 ring-emerald-400/30 rounded-full flex items-center justify-center shadow-md">
                <MapPin className="w-2.5 h-2.5 text-slate-950" />
              </div>
            </div>
          </div>
        </div>

        {/* Gemini Civic AI Analysis Section */}
        <div className="space-y-4 bg-emerald-50/50 dark:bg-emerald-950/10 p-5 rounded-2xl border border-emerald-100 dark:border-emerald-950/40 relative overflow-hidden">
          {/* Subtle sparkles watermark */}
          <div className="absolute -right-2 -bottom-2 opacity-5 pointer-events-none">
            <Sparkles className="w-32 h-32 text-emerald-500" />
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 relative z-10">
            <div>
              <h4 className="text-sm font-black text-slate-800 dark:text-emerald-400 flex items-center gap-1.5">
                <Sparkles className="w-4.5 h-4.5 text-emerald-500 animate-pulse" />
                Civic AI Categorization & Enrichment
              </h4>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed mt-1">
                Have the Gemini AI analyze your description and photo to automatically recommend category and evaluate severity.
              </p>
            </div>
            
            <button
              type="button"
              onClick={handleAiCategorization}
              disabled={isAnalyzing || !description.trim()}
              className={`px-4.5 py-2.5 rounded-xl text-xs font-black flex items-center gap-2 transition shadow-sm shrink-0 ${
                !description.trim() 
                  ? 'bg-slate-100 text-slate-400 border border-slate-200 cursor-not-allowed dark:bg-slate-800 dark:border-slate-700' 
                  : 'bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black cursor-pointer shadow-md shadow-emerald-500/10'
              }`}
            >
              {isAnalyzing ? (
                <>
                  <RefreshCcw className="w-3.5 h-3.5 animate-spin" />
                  Analyzing Report...
                </>
              ) : (
                <>
                  <Sparkles className="w-3.5 h-3.5" />
                  Run AI Categorization
                </>
              )}
            </button>
          </div>

          {aiError && (
            <div className="p-3 bg-rose-50 dark:bg-rose-950/20 border border-rose-200 dark:border-rose-900/50 text-rose-600 dark:text-rose-400 text-xs rounded-xl font-bold">
              AI Error: {aiError}. Please fill manually.
            </div>
          )}

          {/* AI Output Showcase Loader */}
          {isAnalyzing && (
            <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-emerald-100/85 dark:border-emerald-950/60 space-y-4 text-xs shadow-xs animate-pulse relative z-10">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 border-b border-slate-100 dark:border-slate-800 pb-3">
                <div className="space-y-2">
                  <div className="h-3 w-24 bg-slate-200 dark:bg-slate-800 rounded" />
                  <div className="h-7 w-28 bg-slate-100 dark:bg-slate-800 rounded-lg" />
                </div>
                <div className="space-y-2">
                  <div className="h-3 w-24 bg-slate-200 dark:bg-slate-800 rounded" />
                  <div className="h-7 w-28 bg-slate-100 dark:bg-slate-800 rounded-lg" />
                </div>
              </div>
              <div className="space-y-2">
                <div className="h-3 w-28 bg-slate-200 dark:bg-slate-800 rounded" />
                <div className="h-4 w-full bg-slate-100 dark:bg-slate-800 rounded" />
              </div>
              <div className="space-y-2 pt-1">
                <div className="h-3 w-40 bg-slate-200 dark:bg-slate-800 rounded" />
                <div className="flex gap-1.5">
                  <div className="h-5 w-12 bg-slate-100 dark:bg-slate-800 rounded" />
                  <div className="h-5 w-16 bg-slate-100 dark:bg-slate-800 rounded" />
                  <div className="h-5 w-14 bg-slate-100 dark:bg-slate-800 rounded" />
                </div>
              </div>
            </div>
          )}

          {/* AI Output Showcase */}
          {aiAnalysisResult && !isAnalyzing && (
            <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-emerald-100/80 dark:border-emerald-950/60 space-y-3 text-xs shadow-xs animate-fade-in relative z-10">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 border-b border-slate-100 dark:border-slate-800 pb-3">
                
                {/* Category recommendation */}
                <div className="space-y-1">
                  <span className="text-[10px] font-black text-slate-400 uppercase tracking-wide block">Suggested Category</span>
                  <div className="flex items-center gap-1.5 font-bold text-slate-800 dark:text-slate-200">
                    <span className="px-2.5 py-1 rounded-lg bg-emerald-50 dark:bg-emerald-950 text-emerald-600 dark:text-emerald-400 font-extrabold border border-emerald-100 dark:border-emerald-900">
                      {aiAnalysisResult.suggested_category}
                    </span>
                    <span className="text-[10px] text-slate-400 font-normal italic">(Auto-Applied)</span>
                  </div>
                </div>

                {/* Severity evaluation */}
                <div className="space-y-1">
                  <span className="text-[10px] font-black text-slate-400 uppercase tracking-wide block">Predicted Severity</span>
                  <div className="flex items-center gap-1.5 font-bold">
                    <span className={`px-2.5 py-1 rounded-lg font-extrabold border ${
                      aiAnalysisResult.severity === 'Critical' ? 'bg-rose-50 text-rose-600 border-rose-100 dark:bg-rose-950 dark:text-rose-400 dark:border-rose-900' :
                      aiAnalysisResult.severity === 'High' ? 'bg-amber-50 text-amber-600 border-amber-100 dark:bg-amber-950 dark:text-amber-400 dark:border-amber-900' :
                      aiAnalysisResult.severity === 'Medium' ? 'bg-yellow-50 text-yellow-600 border-yellow-100 dark:bg-yellow-950 dark:text-yellow-400 dark:border-yellow-900' :
                      'bg-slate-50 text-slate-600 border-slate-100 dark:bg-slate-950 dark:text-slate-400 dark:border-slate-800'
                    }`}>
                      {aiAnalysisResult.severity}
                    </span>
                    <span className="text-[10px] text-slate-400 font-normal italic">(Auto-Applied)</span>
                  </div>
                </div>
              </div>

              {/* Summary line */}
              <div className="space-y-1">
                <span className="text-[10px] font-black text-slate-400 uppercase tracking-wide block">AI Summarization</span>
                <p className="font-semibold text-slate-700 dark:text-slate-300 italic">
                  "{aiAnalysisResult.ai_summary}"
                </p>
              </div>

              {/* Keywords Tagging */}
              <div className="space-y-1 pt-1">
                <span className="text-[10px] font-black text-slate-400 uppercase tracking-wide block">Duplicate Risk Matching Tags</span>
                <div className="flex flex-wrap gap-1.5">
                  {aiAnalysisResult.duplicate_risk_keywords.map((kw, i) => (
                    <span key={i} className="px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 text-[10px] font-mono">
                      #{kw}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Form Actions */}
        <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-end gap-3.5">
          <button
            type="button"
            id="cancel-report-btn"
            onClick={onCancel}
            className="px-5 py-2.5 rounded-xl text-xs font-extrabold text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
          >
            Discard
          </button>
          
          <button
            type="submit"
            id="submit-report-btn"
            className="bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-xs px-6 py-2.5 rounded-xl shadow-md hover:shadow-emerald-500/10 transition flex items-center gap-1.5"
          >
            File Public Report
          </button>
        </div>
      </form>
    </div>
  );
}
