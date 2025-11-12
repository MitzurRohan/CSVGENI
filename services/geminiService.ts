import { GoogleGenAI, Type } from '@google/genai';
import { MediaFile, ControlsState } from '../types';

const fileToGenerativePart = async (file: File): Promise<{ inlineData: { mimeType: string; data: string } }> => {
  const base64encodedData = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => resolve((reader.result as string).split(',')[1]);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });

  return {
    inlineData: {
      mimeType: file.type,
      data: base64encodedData,
    }
  };
};

export const generateMetadata = async (
  mediaFile: MediaFile,
  controls: ControlsState
) => {
  if (!controls.apiKey) {
    throw new Error('Google AI Studio API key is missing.');
  }

  const ai = new GoogleGenAI({ apiKey: controls.apiKey });
  const modelName = controls.useProModel ? 'gemini-2.5-pro' : 'gemini-2.5-flash';
  const imagePart = await fileToGenerativePart(mediaFile.file);
  const fileType = mediaFile.file.type.startsWith('image/') ? (mediaFile.file.type.includes('svg') ? controls.vectorInputType : 'image') : 'video';

  let prompt = `Analyze this ${fileType}. Generate commercially viable, SEO-optimized metadata for a microstock platform.

Instructions:
1.  **Title:** Create a descriptive title.
    - It must be between 50 and ${controls.titleLength} characters long.
    - ${controls.prefix.enabled ? `It must start with the prefix: "${controls.prefix.value}".` : ''}
    - ${controls.suffix.enabled ? `It must end with the suffix: "${controls.suffix.value}".` : ''}
2.  **Description:** Write a detailed description about the content.
    - It must be exactly ${controls.descriptionLength} characters long.
3.  **Keywords:** Provide exactly ${controls.keywordsCount} highly relevant keywords, comma-separated. Keywords should be a mix of specific and conceptual terms. Focus on commercial viability and common search queries on microstock sites.

Constraints:
- ${controls.negativeKeywords.enabled ? `The title, description, and keywords must NOT contain any of these words: "${controls.negativeKeywords.value}".` : 'No negative keywords specified.'}

Return the output in the specified JSON format.
`;

  try {
    const response = await ai.models.generateContent({
      model: modelName,
      contents: [{ parts: [imagePart, { text: prompt }] }],
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            title: { type: Type.STRING, description: 'The generated title.' },
            description: { type: Type.STRING, description: 'The generated description.' },
            keywords: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: 'An array of generated keywords.'
            },
          },
          required: ['title', 'description', 'keywords'],
        },
      },
    });

    const jsonText = response.text.trim();
    const parsedJson = JSON.parse(jsonText);
    
    if (!parsedJson.title || !parsedJson.description || !Array.isArray(parsedJson.keywords)) {
        throw new Error("Invalid JSON structure received from API.");
    }

    return parsedJson;

  } catch (error) {
    console.error("Error generating metadata:", error);
    if (error instanceof Error) {
        throw new Error(`API Error: ${error.message}`);
    }
    throw new Error('An unknown error occurred while contacting the Gemini API.');
  }
};