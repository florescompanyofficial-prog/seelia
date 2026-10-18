export interface LearningCollection {
  id: string;
  name: string;
  created_at: string;
  updated_at: string;
  card_count: number;
  preview_image_uri: string | null;
  session_count: number;
}
