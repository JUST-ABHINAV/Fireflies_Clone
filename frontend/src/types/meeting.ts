export interface Participant {
  id: number;
  meeting_id: string;
  name: string;
  email: string | null;
  avatar_color: string;
}

export interface TranscriptSegment {
  id: number;
  meeting_id: string;
  speaker_name: string;
  start_time: number;
  end_time: number;
  text: string;
}

export interface OutlineChapter {
  title: string;
  timestamp: number;
  summary: string;
}

export interface Summary {
  id: number;
  meeting_id: string;
  overview: string;
  key_points: string[];
  outline_chapters: OutlineChapter[];
}

export interface ActionItem {
  id: number;
  meeting_id: string;
  text: string;
  assignee: string | null;
  is_completed: boolean;
  timestamp: number | null;
}

export interface MeetingListItem {
  id: string;
  title: string;
  date: string;
  duration_seconds: number;
  audio_url: string | null;
  status: string;
  created_at: string;
  updated_at: string;
  participants: Participant[];
  overview_preview: string;
  action_item_count: number;
  completed_action_item_count: number;
  segment_count: number;
}

export interface MeetingDetail {
  id: string;
  title: string;
  date: string;
  duration_seconds: number;
  audio_url: string | null;
  status: string;
  created_at: string;
  updated_at: string;
  participants: Participant[];
  transcript_segments: TranscriptSegment[];
  summary: Summary | null;
  action_items: ActionItem[];
}

export interface MeetingFilters {
  search?: string;
  participant?: string;
  date_from?: string;
  date_to?: string;
  sort?: "newest" | "oldest";
}

export interface ManualSegmentInput {
  speaker_name: string;
  start_time: number;
  end_time?: number;
  text: string;
}

export interface CreateMeetingJsonPayload {
  title: string;
  date?: string;
  participants?: string[];
  raw_transcript?: string;
  segments?: ManualSegmentInput[];
}

export interface UpdateMeetingPayload {
  title?: string;
  participants?: Array<{
    name: string;
    email?: string | null;
    avatar_color?: string;
  }>;
}

export interface ActionItemCreatePayload {
  text: string;
  assignee?: string | null;
  is_completed?: boolean;
  timestamp?: number | null;
}

export interface ActionItemUpdatePayload {
  text?: string;
  assignee?: string | null;
  is_completed?: boolean;
  timestamp?: number | null;
}

export interface DeleteResponse {
  message: string;
  id: string | number;
}
