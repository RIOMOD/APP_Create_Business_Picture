
import { GoogleGenAI, Modality } from "@google/genai";
import type { GeneratePortraitsParams, GeneratedImage } from "../types";

export const generatePortraits = async (params: GeneratePortraitsParams): Promise<GeneratedImage[]> => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

  const hasReference = !!params.referenceImageBase64;

  const identityInstruction = `[IDENTITY PRESERVATION - CRITICAL]: 
You are an expert portrait editor. Your goal is to keep the EXACT facial features, bone structure, eye shape, and identity of the person in the FIRST image provided (the source face). 
The output person must be the SAME person as in the source face image.`;

  const contextInstruction = hasReference 
    ? `[STYLE & COMPOSITION]: 
Use the SECOND image provided as a TEMPLATE. Copy the pose, clothing, background, and lighting from this second image. 
Effectively perform a 'face swap': place the face from the first image onto the body and environment of the second image. 
Ensure the skin tone and lighting are harmonized perfectly.`
    : `[STYLE & COMPOSITION]: 
Apply the following concept: "${params.prompt}". 
Clothing must be high-end professional business attire.
Environment must be professional and expensive.`;

  const technicalInstruction = `The final output must be a hyper-realistic 8k photograph. 
Avoid any artistic distortion. Preserve skin texture.
Aspect ratio: ${params.aspectRatio}.
Negative prompt: ${params.negativePrompt}.`;

  // 8 distinct variations to ensure diversity in the collection
  const variations = [
    "Looking directly at camera with a confident, neutral expression.",
    "A slight, professional smile, head tilted 15 degrees to the left.",
    "Looking slightly away from the camera, deep in thought, visionary aura.",
    "Warm and approachable smile, bright and clear lighting.",
    "Authoritative pose, slightly lower camera angle to emphasize leadership.",
    "Close-up portrait focusing on eyes and expression of success.",
    "Cinematic lighting with professional shallow depth of field (bokeh).",
    "Relaxed yet professional posture, naturally positioned hands."
  ];

  const generationPromises = Array.from({ length: params.numberOfImages }, (_, index) => {
    const variationText = variations[index % variations.length];

    const contentParts: any[] = [
      {
        inlineData: {
          data: params.imageBase64,
          mimeType: params.mimeType,
        },
      }
    ];

    if (hasReference && params.referenceImageBase64) {
      contentParts.push({
        inlineData: {
          data: params.referenceImageBase64,
          mimeType: params.referenceMimeType,
        },
      });
    }

    contentParts.push({
      text: `${identityInstruction}\n${contextInstruction}\n[VARIATION]: ${variationText}\n${technicalInstruction}`,
    });

    return ai.models.generateContent({
      model: 'gemini-2.5-flash-image',
      contents: {
        parts: contentParts,
      },
      config: {
        responseModalities: [Modality.IMAGE, Modality.TEXT],
      },
    });
  });

  const results = await Promise.allSettled(generationPromises);

  const generatedImages: GeneratedImage[] = [];
  let firstError: Error | null = null;

  results.forEach((result, i) => {
    if (result.status === 'fulfilled') {
      const response = result.value;
      const imagePart = response.candidates?.[0]?.content?.parts.find(part => part.inlineData);
      if (imagePart && imagePart.inlineData) {
        generatedImages.push({
          id: `biz-${i}-${new Date().getTime()}`,
          url: `data:${imagePart.inlineData.mimeType};base64,${imagePart.inlineData.data}`,
          seed: Math.floor(Math.random() * 1000000).toString(),
        });
      }
    } else {
      console.error(`Error during iteration ${i + 1}:`, result.reason);
      if (!firstError) firstError = result.reason as Error;
    }
  });
  
  if (generatedImages.length === 0) {
    throw firstError || new Error("Không thể tạo được ảnh nào. Vui lòng thử lại.");
  }

  return generatedImages;
};

export const refinePromptWithAI = async (prompt: string): Promise<string> => {
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    try {
        const response = await ai.models.generateContent({
            model: 'gemini-flash-lite-latest',
            contents: `Rewrite this professional portrait prompt to be more descriptive and high-end for an AI image generator. Focus on lighting, texture, and professional atmosphere. Keep it in English. Original prompt: "${prompt}"`,
        });
        return response.text || prompt;
    } catch (e) {
        return prompt;
    }
};
