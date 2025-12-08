
export type CalculationMode = 'forward' | 'reverse';

export interface GlobalInputs {
  costPrice: number;
  targetSellingPrice: number; // For reverse mode
  packagingCost: number;
  desiredProfit: number;
  taxRate: number; // In percentage (e.g., 5 for 5%)
  supplier: string;
}

export interface PlatformConfig {
  id: string;
  name: string;
  commissionRate: number; // In percentage (e.g., 20 for 20%)
  fixedFee: number;
  color: string;
}

export interface CalculationResult {
  mainValue: number; // Selling Price (forward) or Max Cost (reverse)
  totalDeductions: number;
  commissionAmount: number;
  taxAmount: number;
  grossProfit: number; // Price - Cost - Packaging - Fees - Taxes
  isFeasible: boolean; // False if math doesn't check out
}

export interface SavedSimulation {
  id: string;
  title: string;
  date: number;
  mode: CalculationMode;
  inputs: GlobalInputs;
  platforms: PlatformConfig[];
}

// --- AD GENERATOR TYPES ---

export interface AdGeneratorInput {
  productName: string;
  description: string;
  image: string | null; // Base64
}

export interface CompetitorAnalysis {
  title: string;
  price?: string;
  platform?: string;
  reasonForSuccess: string;
  url?: string;
}

export interface GeneratedAdContent {
  titles: {
    mercadolivre: string[];
    shopee: string[];
    shein: string[];
  };
  description: string;
  technicalSpecs: Record<string, string>;
  keywords: string[];
  competitors?: CompetitorAnalysis[]; // Made optional/deprecated
}

export interface SavedAd {
  id: string;
  date: number;
  input: AdGeneratorInput;
  content: GeneratedAdContent;
  generatedImages: string[];
  generatedVideo?: string; // Base64 or URL
}

// --- AUTH TYPES ---

export type UserRole = 'admin' | 'pro' | 'free';

export interface User {
  username: string;
  password?: string; // In a real app, never store plain text passwords
  role: UserRole;
  approved: boolean;
}

export interface UsageLog {
  username: string;
  feature: 'calculator' | 'ad_generator';
  timestamp: number;
  cost: number;
}
