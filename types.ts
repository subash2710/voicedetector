
export enum Language {
  TAMIL = 'Tamil',
  ENGLISH = 'English',
  HINDI = 'Hindi',
  MALAYALAM = 'Malayalam',
  TELUGU = 'Telugu'
}

export type Classification = 'Human' | 'AI';

export interface AnalysisResult {
  classification: Classification;
  confidence: number; // 0 to 1
  explanation: string;
  languageDetected: string;
  artifacts?: string[];
}

export interface AudioMetadata {
  name: string;
  size: number;
  type: string;
  duration?: number;
}
