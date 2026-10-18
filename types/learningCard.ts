export interface LearningCard {
  id: string;
  label: string;
  category: string;
  description: string | null;
  learning_phrase: string | null;
  image_uri: string | null;
  created_at: string;
  updated_at: string;
}

export interface CreateLearningCardInput {
  label: string;
  category?: string;
  description?: string | null;
  learning_phrase?: string | null;
  image_uri?: string | null;
}

export interface UpdateLearningCardInput {
  label: string;
  category: string;
  description: string | null;
  learning_phrase: string | null;
  image_uri: string | null;
}
