import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json({ limit: "15mb" }));

// Initialize the Google Gen AI client with User-Agent for telemetry
const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      "User-Agent": "aistudio-build",
    },
  },
});

// Bounding box mapping for Oakwood Township centered near Austin, TX
const TOWN_BOUNDS = {
  minLat: 30.2500,
  maxLat: 30.2850,
  minLng: -97.7700,
  maxLng: -97.7100
};

// Maps percentage grid (0-100) to Austin coordinate bounds
function projectCoords(gridLat: number, gridLng: number): [number, number] {
  const lat = TOWN_BOUNDS.minLat + (gridLat / 100) * (TOWN_BOUNDS.maxLat - TOWN_BOUNDS.minLat);
  const lng = TOWN_BOUNDS.minLng + (gridLng / 100) * (TOWN_BOUNDS.maxLng - TOWN_BOUNDS.minLng);
  return [lat, lng];
}

// Haversine distance in meters
function getDistanceInMeters(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371000; // Radius of the Earth in meters
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLng = (lng2 - lng1) * Math.PI / 180;
  const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
            Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
            Math.sin(dLng / 2) * Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

// Server-side API endpoint for issue auto-categorization and enrichment
app.post("/api/gemini/analyze", async (req, res) => {
  try {
    const { image, description, title } = req.body;

    if (!description) {
      return res.status(400).json({ error: "Description is required" });
    }

    let imagePart: any = null;

    if (image) {
      if (image.startsWith("http://") || image.startsWith("https://")) {
        // Fetch public image and convert to base64
        try {
          const imgRes = await fetch(image);
          if (imgRes.ok) {
            const mimeType = imgRes.headers.get("content-type") || "image/jpeg";
            const arrayBuf = await imgRes.arrayBuffer();
            const base64Data = Buffer.from(arrayBuf).toString("base64");
            imagePart = {
              inlineData: {
                mimeType,
                data: base64Data,
              },
            };
          }
        } catch (fetchErr) {
          console.error("Failed to fetch preset or external image URL:", fetchErr);
        }
      } else if (image.startsWith("data:")) {
        // Extract base64 and mimeType from data URL
        const matches = image.match(/^data:([A-Za-z-+\/]+);base64,(.+)$/);
        if (matches && matches.length === 3) {
          imagePart = {
            inlineData: {
              mimeType: matches[1],
              data: matches[2],
            },
          };
        }
      }
    }

    const prompt = `You are a municipal dispatch assistant. Analyze this civic issue report.
Title: ${title || "Not provided"}
Description: ${description}

Analyze the details (and the image if provided). Return a structured JSON response categorizing and enriching the report.
The output suggested_category MUST match one of these categories exactly:
- "Pothole"
- "Water Leakage"
- "Broken Streetlight"
- "Garbage & Waste"
- "Vandalism"
- "Other"`;

    const contents: any[] = [];
    if (imagePart) {
      contents.push(imagePart);
    }
    contents.push({ text: prompt });

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            suggested_category: {
              type: Type.STRING,
              description: 'Must be exactly: "Pothole" | "Water Leakage" | "Broken Streetlight" | "Garbage & Waste" | "Vandalism" | "Other"',
            },
            severity: {
              type: Type.STRING,
              description: 'Must be exactly: "Low" | "Medium" | "High" | "Critical"',
            },
            ai_summary: {
              type: Type.STRING,
              description: "One-line clean, high-quality, professional summary",
            },
            duplicate_risk_keywords: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: "3-4 lowercase keyword tags representing key concepts to find duplicates (e.g. ['pothole', 'puddle', 'asphalt'])",
            },
          },
          required: ["suggested_category", "severity", "ai_summary", "duplicate_risk_keywords"],
        },
      },
    });

    const textResult = response.text;
    if (!textResult) {
      throw new Error("Empty text response from Gemini API");
    }

    const parsed = JSON.parse(textResult.trim());
    return res.json(parsed);
  } catch (error: any) {
    console.error("Gemini Analysis Endpoint Error:", error);
    return res.status(500).json({ error: error.message || "Failed to analyze civic issue" });
  }
});

// Autonomous Triage & AI-powered Duplicate Detection
app.post("/api/gemini/triage", async (req, res) => {
  try {
    const { title, description, category, location, openIssues, image } = req.body;

    if (!description || !location) {
      return res.status(400).json({ error: "Description and location are required" });
    }

    // 1. Calculate and filter nearby open issues (distance <= 250 meters)
    const nearbyOpenIssues = (openIssues || [])
      .filter((issue: any) => issue.status !== "Resolved")
      .map((issue: any) => {
        const [latA, lngA] = projectCoords(location.lat, location.lng);
        const [latB, lngB] = projectCoords(issue.location.lat, issue.location.lng);
        const dist = getDistanceInMeters(latA, lngA, latB, lngB);
        return {
          id: issue.id,
          title: issue.title,
          description: issue.description,
          category: issue.category,
          status: issue.status,
          distanceMeters: Math.round(dist),
        };
      })
      .filter((issue: any) => issue.distanceMeters <= 250);

    let imagePart: any = null;
    if (image) {
      if (image.startsWith("http://") || image.startsWith("https://")) {
        try {
          const imgRes = await fetch(image);
          if (imgRes.ok) {
            const mimeType = imgRes.headers.get("content-type") || "image/jpeg";
            const arrayBuf = await imgRes.arrayBuffer();
            const base64Data = Buffer.from(arrayBuf).toString("base64");
            imagePart = {
              inlineData: {
                mimeType,
                data: base64Data,
              },
            };
          }
        } catch (fetchErr) {
          console.error("Triage: Failed to fetch image URL:", fetchErr);
        }
      } else if (image.startsWith("data:")) {
        const matches = image.match(/^data:([A-Za-z-+\/]+);base64,(.+)$/);
        if (matches && matches.length === 3) {
          imagePart = {
            inlineData: {
              mimeType: matches[1],
              data: matches[2],
            },
          };
        }
      }
    }

    // 2. Formulate the Gemini Prompt
    const prompt = `You are an autonomous municipal dispatch agent. Your goal is to triage the incoming report and check if it is a duplicate of nearby active reports.

Incoming Report details:
Title: ${title || "Untitled"}
Description: ${description}
Claimed Category: ${category}
Address: ${location.address}
Neighborhood: ${location.neighborhood}

Nearby Active Reports (within 250m radius of the reporter's coordinates):
${nearbyOpenIssues.length > 0 ? JSON.stringify(nearbyOpenIssues, null, 2) : "None found in proximity."}

Please analyze and return a highly precise JSON containing:
1. Category & Severity Classification: Classify based on the description and optional image details.
2. Spatial Duplicate Analysis: Is this report likely a duplicate of one of the nearby active reports? Evaluate descriptions, categories, and locations. Mark as duplicate (duplicate_detected: true) only if there is a very high confidence match (>=75%).
3. Critical Hazard Safeguard check: If the issue contains immediate high hazards (e.g. gushing water main breakage, active fires, dangling electrical wires, massive sinkholes, blocked high-speed lanes), set auto_flagged_priority to true.
4. Professional one-line authority notification draft.
5. Exactly 5 structured reasoning steps representing your agent triage activity log:
   - Step 1: Ingestion & Spatial Mapping (Explain coordinates parsing and geofence mapping)
   - Step 2: Category & Severity Classification (Explain how you evaluated urgency/type)
   - Step 3: Proximity Duplicate Assessment (Explain your analysis of nearby open issues and why it is/is not a duplicate)
   - Step 4: Critical Safeguard Analysis (Explain if any critical priority triggers were flagged, e.g. severe water main, gas/power threats)
   - Step 5: Departmental Dispatch Draft (Drafting the live alert message for town workers)

Each step must contain 'title', a fully personalized 'description' about this specific issue, and 'status' ('info' | 'success' | 'warning' | 'critical').`;

    const contents: any[] = [];
    if (imagePart) {
      contents.push(imagePart);
    }
    contents.push({ text: prompt });

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            suggested_category: { type: Type.STRING },
            severity: { type: Type.STRING },
            ai_summary: { type: Type.STRING },
            duplicate_risk_keywords: {
              type: Type.ARRAY,
              items: { type: Type.STRING }
            },
            duplicate_detected: { type: Type.BOOLEAN },
            duplicate_id: { type: Type.STRING, description: "Set to matching issue ID from nearby reports list if duplicate detected, else empty string ''" },
            duplicate_confidence: { type: Type.INTEGER, description: "Confidence score 0-100 of the match" },
            duplicate_reason: { type: Type.STRING, description: "AI explanation of why this matches or does not match" },
            auto_flagged_priority: { type: Type.BOOLEAN, description: "True if critical municipal priority hazard" },
            department_notification: { type: Type.STRING, description: "One-line alert draft message" },
            agent_steps: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  title: { type: Type.STRING },
                  description: { type: Type.STRING },
                  status: { type: Type.STRING },
                },
                required: ["title", "description", "status"]
              }
            }
          },
          required: [
            "suggested_category",
            "severity",
            "ai_summary",
            "duplicate_risk_keywords",
            "duplicate_detected",
            "duplicate_id",
            "duplicate_confidence",
            "duplicate_reason",
            "auto_flagged_priority",
            "department_notification",
            "agent_steps"
          ]
        }
      }
    });

    const textResult = response.text;
    if (!textResult) throw new Error("Empty response from Gemini");

    const parsed = JSON.parse(textResult.trim());
    return res.json(parsed);
  } catch (error: any) {
    console.error("Gemini Triage Endpoint Error:", error);
    return res.status(500).json({ error: error.message || "Failed to triage incident" });
  }
});

// Predictive Insights Dashboard Analytics
app.post("/api/gemini/predictive-insights", async (req, res) => {
  try {
    const { issues } = req.body;

    if (!issues || !Array.isArray(issues)) {
      return res.status(400).json({ error: "Issues array is required" });
    }

    // Summarize list of issues to minimize token payload
    const summaryData = issues.map((i: any) => ({
      category: i.category,
      neighborhood: i.location.neighborhood,
      status: i.status,
      reportedAt: i.reportedAt,
      severity: i.severity || "Medium"
    }));

    const prompt = `You are a municipal urban planning AI analyst. Evaluate the current dataset of town issues and identify key patterns:
1. Recurring hotspot areas (Clustering of similar complaints in the same neighborhood).
2. Categories trending upward (Relative frequency trends of complaints this week compared to historical norms).
3. A short, natural-language, high-intelligence tactical insight card explaining a specific anomaly (e.g. water leakage spikes causing soil/pavement erosion, or streetlight clustering suggesting a systemic transformer/breaker failure in a specific district).

Dataset:
${JSON.stringify(summaryData, null, 2)}

Provide exactly 3 insight panels in the requested JSON structure.`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            hotspot: {
              type: Type.OBJECT,
              properties: {
                title: { type: Type.STRING },
                description: { type: Type.STRING },
                value: { type: Type.STRING }
              },
              required: ["title", "description", "value"]
            },
            trend: {
              type: Type.OBJECT,
              properties: {
                title: { type: Type.STRING },
                description: { type: Type.STRING },
                value: { type: Type.STRING }
              },
              required: ["title", "description", "value"]
            },
            insight: {
              type: Type.OBJECT,
              properties: {
                title: { type: Type.STRING },
                description: { type: Type.STRING },
                value: { type: Type.STRING }
              },
              required: ["title", "description", "value"]
            }
          },
          required: ["hotspot", "trend", "insight"]
        }
      }
    });

    const textResult = response.text;
    if (!textResult) throw new Error("Empty response");

    const parsed = JSON.parse(textResult.trim());
    return res.json(parsed);
  } catch (error: any) {
    console.error("Predictive Insights Endpoint Error:", error);
    return res.status(500).json({ error: error.message || "Failed to generate predictive insights" });
  }
});

// Configure Vite middleware and static routes
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on port ${PORT}`);
  });
}

startServer();

