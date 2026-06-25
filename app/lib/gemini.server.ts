import { adminDb } from "./firebase.server";
import { FieldValue } from "firebase-admin/firestore";

const GEMINI_URL =
  "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent";
const DAILY_LIMIT = 1400;

async function checkAndIncrementUsage(feature: string): Promise<boolean> {
  const today = new Date().toISOString().split("T")[0];
  const ref = adminDb.collection("ai_usage").doc(today);
  const doc = await ref.get();

  if (doc.exists && (doc.data()?.count || 0) >= DAILY_LIMIT) {
    return false;
  }

  await ref.set(
    {
      count: FieldValue.increment(1),
      [`breakdown.${feature}`]: FieldValue.increment(1),
    },
    { merge: true }
  );
  return true;
}

export async function callGemini(prompt: string, feature: string): Promise<string> {
  const allowed = await checkAndIncrementUsage(feature);
  if (!allowed) {
    throw new Error("AI daily quota reached (1400/1500). Try again tomorrow.");
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new Error("GEMINI_API_KEY not configured");

  const response = await fetch(`${GEMINI_URL}?key=${apiKey}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: {
        temperature: 0.7,
        maxOutputTokens: 2048,
        responseMimeType: "application/json",
      },
    }),
  });

  if (!response.ok) {
    const err = await response.text();
    throw new Error(`Gemini API error: ${response.status} — ${err}`);
  }

  const data = await response.json();
  return data.candidates?.[0]?.content?.parts?.[0]?.text || "";
}

export async function getAiUsageToday() {
  const today = new Date().toISOString().split("T")[0];
  const doc = await adminDb.collection("ai_usage").doc(today).get();
  return doc.exists ? doc.data() : { count: 0, breakdown: {} };
}
