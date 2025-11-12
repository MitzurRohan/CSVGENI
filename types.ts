export type GenerationStatus = 'pending' | 'generating' | 'complete' | 'error';

export interface Metadata {
  title: string;
  description: string;
  keywords: string[];
}

export interface MediaFile {
  id: string;
  file: File;
  previewUrl: string | null;
  status: GenerationStatus;
  metadata: Metadata | null;
  error?: string;
}

export enum VectorInputType {
    Illustration = 'vector illustration',
    Icon = 'icon',
    Isolated = 'isolated on transparent background',
}

export interface ControlsState {
    useProModel: boolean;
    titleLength: number;
    descriptionLength: number;
    keywordsCount: number;
    vectorInputType: VectorInputType;
    prefix: { enabled: boolean; value: string };
    suffix: { enabled: boolean; value: string };
    negativeKeywords: { enabled: boolean; value: string };
    apiKey: string;
}