import express from "express";
import cors from "cors";
import path from "path";
import { fileURLToPath } from "url";

const app = express();
const PORT = process.env.PORT || 3000;
const __dirname = path.dirname(fileURLToPath(import.meta.url));

app.use(cors());
app.use(express.json({ limit: "1mb" }));
app.use(express.static(path.join(__dirname, "public")));

const stopWords = new Set(["the","and","is","are","to","of","in","for","a","an","on","with","this","that","hai","ka","ki","ke","me","ko","se","par","aur","mein"]);

function tokenize(s) {
  return String(s).toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, " ").split(/\s+/)
    .filter(w => w && !stopWords.has(w));
}

function cosine(a,b){
  const A = new Map(), B = new Map();
  tokenize(a).forEach(x => A.set(x,(A.get(x)||0)+1));
  tokenize(b).forEach(x => B.set(x,(B.get(x)||0)+1));
  const keys = new Set([...A.keys(),...B.keys()]);
  let dot=0, na=0, nb=0;
  for (const k of keys) {
    const x=A.get(k)||0, y=B.get(k)||0;
    dot += x*y; na += x*x; nb += y*y;
  }
  return na && nb ? dot/(Math.sqrt(na)*Math.sqrt(nb)) : 0;
}

function fallbackAnalysis(text, lang="auto") {
  const t = text.toLowerCase();
  let category="Other", department="General Administration", rootCause="Insufficient evidence; needs officer review.", priority="Medium";
  const rules = [
    [/water|pani|tap|supply|jal/, "Water Supply", "Urban/Local Body"],
    [/road|pothole|sadak|gadd/, "Roads & Infrastructure", "Public Works / Local Body"],
    [/electric|bijli|power|transformer/, "Electricity", "Energy / DISCOM"],
    [/ration|food|fair price|anaj/, "Food & Civil Supplies", "Food & Civil Supplies"],
    [/hospital|doctor|medicine|dawai|health/, "Healthcare", "Health Department"],
    [/school|teacher|student|scholarship/, "Education", "School / Higher Education"],
    [/pension|widow|old age|vriddh/, "Social Security", "Social Welfare"],
  ];
  for (const [re,cat,dep] of rules) if(re.test(t)){ category=cat; department=dep; break; }
  if (/urgent|danger|accident|outage|emergency|not safe/.test(t)) priority="High";
  if (/again|repeat|multiple|many times|baar baar|dobara|phir se/.test(t))
    rootCause = "Recurring service-delivery failure is indicated; investigate the responsible process/vendor and resolution quality.";
  else if (category==="Water Supply")
    rootCause = "Likely supply-side or maintenance issue; cluster by locality and outage duration to distinguish network failure from isolated complaints.";
  else if (category==="Roads & Infrastructure")
    rootCause = "Likely recurring maintenance backlog or contractor/asset issue; compare complaint locations with recent repair records.";
  else
    rootCause = "Potential process or service-capacity issue; compare similar complaints by location, department and resolution status.";

  return {
    language: lang==="auto" ? (/[ऀ-ॿ]/u.test(text) ? "Hindi" : "English") : lang,
    category, department, priority,
    rootCause,
    preventiveActions: [
      "Cluster similar complaints by location, service and time window.",
      "Review unresolved/reopened cases with the responsible department.",
      "Assign an owner and target date for the preventive action."
    ],
    explanation: "This is a prototype recommendation. An officer should validate the root cause before acting.",
    confidence: 0.68
  };
}

app.post("/api/analyze", async (req,res)=>{
  const { text, language="auto" } = req.body || {};
  if(!text || text.trim().length < 8) return res.status(400).json({error:"Enter a complaint of at least 8 characters."});

  // Optional Gemini integration. Keep the API key server-side in GEMINI_API_KEY.
  if (process.env.GEMINI_API_KEY) {
    try {
      const prompt = `You are an explainable public-service grievance analytics assistant.
Analyze this de-identified complaint. Return ONLY valid JSON with keys:
language, category, department, priority, rootCause, preventiveActions (array of 3 strings), explanation, confidence.
Do not identify or infer a person's sensitive traits. Do not recommend adverse action against complainants or officers.
Complaint: ${text}
Language hint: ${language}`;
      const r = await fetch("https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key="+encodeURIComponent(process.env.GEMINI_API_KEY), {
        method:"POST", headers:{"Content-Type":"application/json"},
        body:JSON.stringify({contents:[{parts:[{text:prompt}]}], generationConfig:{temperature:0.2}})
      });
      const data = await r.json();
      const raw = data?.candidates?.[0]?.content?.parts?.[0]?.text || "";
      const cleaned = raw.replace(/```json|```/g,"").trim();
      const parsed = JSON.parse(cleaned);
      return res.json(parsed);
    } catch(e) {
      // Fall back to local prototype intelligence.
    }
  }
  res.json(fallbackAnalysis(text, language));
});

app.post("/api/duplicate-score",(req,res)=>{
  const { text, complaints=[] } = req.body || {};
  const scores = complaints.map(c => ({...c, similarity: Number(cosine(text,c.text).toFixed(2))}))
    .sort((a,b)=>b.similarity-a.similarity).slice(0,5);
  res.json({matches:scores});
});

app.get("*",(req,res)=>{
  res.sendFile(path.join(__dirname,"public","index.html"));
});

app.listen(PORT, ()=>console.log(`Nivaran AI running on http://localhost:${PORT}`));
