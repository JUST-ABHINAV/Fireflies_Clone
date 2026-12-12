import { API_BASE_URL } from "@/lib/utils";
import type {
  ActionItem,
  ActionItemCreatePayload,
  ActionItemUpdatePayload,
  CreateMeetingJsonPayload,
  DeleteResponse,
  MeetingDetail,
  MeetingFilters,
  MeetingListItem,
  UpdateMeetingPayload,
} from "@/types/meeting";

export class ApiError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const url = `${API_BASE_URL}${path}`;
  const response = await fetch(url, {
    ...init,
    cache: "no-store",
  });

  if (!response.ok) {
    let errorMessage = `Request failed with status ${response.status}`;
    try {
      const data = (await response.json()) as { detail?: string; message?: string };
      if (data?.detail) {
        errorMessage = typeof data.detail === "string" ? data.detail : JSON.stringify(data.detail);
      } else if (data?.message) {
        errorMessage = data.message;
      }
    } catch {
      // Fall back to default message if response body is not JSON
    }
    throw new ApiError(errorMessage, response.status);
  }

  return (await response.json()) as T;
}

export const meetingsApi = {
  list(filters?: MeetingFilters): Promise<MeetingListItem[]> {
    const params = new URLSearchParams();
    if (filters?.search?.trim()) params.set("search", filters.search.trim());
    if (filters?.participant?.trim()) params.set("participant", filters.participant.trim());
    if (filters?.date_from?.trim()) params.set("date_from", filters.date_from.trim());
    if (filters?.date_to?.trim()) params.set("date_to", filters.date_to.trim());
    if (filters?.sort) params.set("sort", filters.sort);
    const qs = params.toString();
    return request<MeetingListItem[]>(`/api/meetings${qs ? `?${qs}` : ""}`);
  },

  get(id: string): Promise<MeetingDetail> {
    return request<MeetingDetail>(`/api/meetings/${encodeURIComponent(id)}`);
  },

  createJson(payload: CreateMeetingJsonPayload): Promise<MeetingDetail> {
    return request<MeetingDetail>("/api/meetings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
  },

  createUpload(formData: FormData): Promise<MeetingDetail> {
    return request<MeetingDetail>("/api/meetings", {
      method: "POST",
      body: formData,
    });
  },

  update(id: string, payload: UpdateMeetingPayload): Promise<MeetingDetail> {
    return request<MeetingDetail>(`/api/meetings/${encodeURIComponent(id)}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
  },

  remove(id: string): Promise<DeleteResponse> {
    return request<DeleteResponse>(`/api/meetings/${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
  },
};

export const actionItemsApi = {
  create(meetingId: string, payload: ActionItemCreatePayload): Promise<ActionItem> {
    return request<ActionItem>(`/api/meetings/${encodeURIComponent(meetingId)}/action-items`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
  },

  update(itemId: number, payload: ActionItemUpdatePayload): Promise<ActionItem> {
    return request<ActionItem>(`/api/action-items/${itemId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
  },

  remove(itemId: number): Promise<DeleteResponse> {
    return request<DeleteResponse>(`/api/action-items/${itemId}`, {
      method: "DELETE",
    });
  },
};
