// Response shapes of the ch38 API (app/main.py). Field names match the OpenAPI models.

export interface ProviderInfo {
  provider: string;
  model: string;
  dimensions: number;
  deterministic: boolean;
  note: string;
}

export interface EmbedResult {
  masked_text: string;
  provider: string;
  model: string;
  dimensions: number;
  deterministic: boolean;
  norm: number;
  nonzero: number;
  min_value: number;
  max_value: number;
  head: number[];
  buckets: number[];
}

export interface ApiErrorBody {
  code: string;
  message: string;
}
