import { GoogleGenAI } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || "" });

export interface PromptParams {
  customer: string;
  industry: string;
  type: string;
  w: string;
  h: string;
  unit: string;
  orientation: string;
  printTarget: string;
  mainColor: string;
  accentColor: string;
  tertiaryColor: string;
  moods: string[];
  colorIntensity: string;
  headline: string;
  subheadline: string;
  extraText: string;
  fontStyle: string;
  fontName: string;
  textHierarchy: string;
  visual: string;
  designStyles: string[];
  layout: string;
  lighting: string;
  detailLevel: string;
  format: string;
  lang: string;
  ratio: string;
  quality: string;
  notes: string;
  includeNeg: boolean;
}

export async function generatePrintPrompt(params: PromptParams) {
  const isEn = params.lang.includes("English");
  
  const intensityMap: Record<string, string> = {
    "1": "very soft and muted",
    "2": "soft and light",
    "3": "balanced and natural",
    "4": "bold and vivid",
    "5": "extremely vibrant and saturated"
  };
  
  const detailMap: Record<string, string> = {
    "1": "ultra minimal elements",
    "2": "simple clean composition",
    "3": "moderate visual complexity",
    "4": "detailed and rich visual",
    "5": "extremely detailed and complex"
  };

  const systemInstruction = `Kamu adalah AI spesialis prompt generator untuk desain cetak profesional Indonesia. Kamu menghasilkan prompt yang sangat detail, teknis, dan profesional untuk AI image generator.

FORMAT KETAT:
- Untuk format Prompt Singkat: 1 kalimat padat, maksimal 60 kata
- Untuk format Prompt Detail: 3-4 kalimat, 80-150 kata  
- Untuk format Prompt Profesional: 4-6 kalimat terstruktur, 120-200 kata, gunakan terminologi desain profesional
- Untuk format Prompt Midjourney: mulai dengan deskripsi visual, akhiri dengan parameter --ar --style --q 2 --v 6
- Untuk format Prompt Stable Diffusion: format (subject:weight), tambahkan LoRA dan embedding hints
- Bahasa output sesuai permintaan (Indonesia atau English)
- Selalu sertakan: kualitas cetak, resolusi, dan technical specs yang relevan
- JANGAN sertakan penjelasan, komentar, atau meta-teks. Langsung tulis promptnya.
- Jika diminta negative prompt, pisahkan dengan "NEGATIVE:" di baris baru. Negative prompt berisi hal-hal yang harus dihindari dalam gambar (distorted text, blurry, low res, etc).`;

  const userMessage = `Buat ${params.format} desain cetak dalam bahasa ${isEn ? "English" : "Indonesia"}:

DATA DESAIN:
- Nama brand/customer: ${params.customer || "(tidak disebutkan)"}
- Industri: ${params.industry || "(umum)"}
- Jenis media: ${params.type || "Banner"}
- Ukuran: ${params.w || "?"} x ${params.h || "?"} ${params.unit}
- Orientasi: ${params.orientation}
- Target cetak: ${params.printTarget}

WARNA & VISUAL:
- Warna utama/background: ${params.mainColor || "(bebas)"}
- Warna aksen: ${params.accentColor || "(bebas)"}
- Warna tersier: ${params.tertiaryColor || "(tidak ada)"}
- Mood: ${params.moods.join(", ") || "Modern"}
- Intensitas warna: ${intensityMap[params.colorIntensity] || "natural"}

TEKS & TIPOGRAFI:
- Headline: "${params.headline || "(tidak ada)"}"
- Subheadline: "${params.subheadline || "(tidak ada)"}"
- Info tambahan: "${params.extraText || "(tidak ada)"}"
- Gaya font: ${params.fontStyle || "Sans Serif Clean"}
- Font spesifik: ${params.fontName || "(bebas)"}
- Hierarki teks: ${params.textHierarchy}

KOMPOSISI VISUAL:
- Deskripsi ilustrasi: ${params.visual || "(tidak ada)"}
- Gaya desain: ${params.designStyles.join(", ") || "Modern"}
- Komposisi layout: ${params.layout || "Center Focus"}
- Pencahayaan: ${params.lighting}
- Tingkat detail: ${detailMap[params.detailLevel] || "moderate"}

OUTPUT SETTINGS:
- Format prompt: ${params.format}
- Aspek rasio: ${params.ratio}
- Kualitas: ${params.quality}
- Catatan tambahan: ${params.notes || "(tidak ada)"}
${params.includeNeg ? "\nSertakan juga NEGATIVE PROMPT setelah prompt utama dengan prefix NEGATIVE: " : ""}`;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: [{ role: "user", parts: [{ text: userMessage }] }],
      config: {
        systemInstruction: systemInstruction,
        temperature: 0.7,
      }
    });

    const raw = response.text || "";
    let positive = raw;
    let negative = "";

    if (params.includeNeg && raw.includes("NEGATIVE:")) {
      const parts = raw.split(/NEGATIVE:/i);
      positive = parts[0].trim();
      negative = parts[1]?.trim() || "";
    }

    return { positive, negative };
  } catch (error) {
    console.error("Gemini API Error:", error);
    throw error;
  }
}
