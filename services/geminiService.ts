
import { GoogleGenAI, Type } from "@google/genai";
import { AnalysisResult } from "../types";

const API_KEY =
  (import.meta as any).env?.VITE_GEMINI_API_KEY ||
  (process.env.GEMINI_API_KEY as string) ||
  (process.env.API_KEY as string) ||
  "";

export const analyzeVoice = async (
  base64Audio: string,
  mimeType: string,
  targetLanguage: string
): Promise<AnalysisResult> => {
  if (!API_KEY) {
    throw new Error(
      "Missing Gemini API key. Set VITE_GEMINI_API_KEY in .env.local and restart the dev server."
    );
  }
  const ai = new GoogleGenAI({ apiKey: API_KEY });
  
  const response = await ai.models.generateContent({
    model: 'gemini-3-flash-preview',
    contents: [
      {
        parts: [
          {
            inlineData: {
              mimeType,
              data: base64Audio
            }
          },
          {
            text: `Analyze this audio clip specifically for voice synthesis markers. 
            The suspected language is ${targetLanguage}, but it could be Tamil, English, Hindi, Malayalam, or Telugu.
            Identify if this is a Human voice or an AI-generated (Deepfake/TTS) voice.
            Look for: 
            - Spectral artifacts or robotic jitters
            - Perfectly consistent pitch (unnatural prosody)
            - Unusual breath patterns or lack thereof
            - Synthetic blending between phonemes
            
            Return the result in a structured JSON format.`
          }
        ]
      }
    ],
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          classification: {
            type: Type.STRING,
            description: "Must be 'Human' or 'AI'",
          },
          confidence: {
            type: Type.NUMBER,
            description: "Probability score between 0 and 1",
          },
          explanation: {
            type: Type.STRING,
            description: "Detailed forensic explanation of the classification",
          },
          languageDetected: {
            type: Type.STRING,
            description: "The actual language detected in the clip",
          },
          artifacts: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
            description: "Specific technical anomalies found"
          }
        },
        required: ["classification", "confidence", "explanation", "languageDetected"]
      },
      systemInstruction: "You are an expert audio forensic scientist specializing in deepfake detection. You must provide highly accurate classifications with technical reasoning. Always return valid JSON."
    }
  });

  try {
    const data = JSON.parse(response.text);
    return data as AnalysisResult;
  } catch (error) {
    console.error("Failed to parse Gemini response:", error);
    throw new Error("Invalid analysis format received from AI.");
  }
};
