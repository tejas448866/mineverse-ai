import type {
  AnalysisResult,
  AskResponse,
  ChangeMapResponse,
  HistoryItem,
  LiveSatelliteFeed,
  MiningIntelligence,
  SimulationResponse,
  SiteInfo,
} from "../types";

const rawBase = import.meta.env.VITE_API_BASE_URL;
export const API_BASE =
  rawBase === undefined || rawBase === ""
    ? typeof window !== "undefined"
      ? window.location.origin
      : "http://localhost:8000"
    : rawBase.replace(/\/$/, "");

export function assetUrl(path: string): string {
  if (path.startsWith("http")) return path;
  return `${API_BASE}${path}`;
}

export function exportReportUrl(siteId: string): string {
  return `${API_BASE}/export-report/${encodeURIComponent(siteId)}`;
}

async function handleJson<T>(res: Response): Promise<T> {
  if (!res.ok) {
    let detail = `Request failed (${res.status})`;
    try {
      const body = await res.json();
      if (body?.detail) detail = body.detail;
    } catch {
      // ignore parse failure
    }
    throw new Error(detail);
  }
  return res.json() as Promise<T>;
}

export async function checkHealth(): Promise<{ status: string; service: string }> {
  const res = await fetch(`${API_BASE}/health`);
  return handleJson<{ status: string; service: string }>(res);
}

export async function fetchSites(): Promise<SiteInfo[]> {
  const res = await fetch(`${API_BASE}/sites`);
  const data = await handleJson<{ sites: SiteInfo[] }>(res);
  return data.sites;
}

export async function fetchChangeMap(siteId: string): Promise<ChangeMapResponse> {
  const res = await fetch(`${API_BASE}/change-map/${encodeURIComponent(siteId)}`);
  return handleJson<ChangeMapResponse>(res);
}

export async function fetchLiveSatelliteFeed(
  siteId: string,
  refresh = false
): Promise<LiveSatelliteFeed> {
  const qs = refresh ? "?refresh=true" : "";
  const res = await fetch(
    `${API_BASE}/satellite/feed/${encodeURIComponent(siteId)}${qs}`
  );
  return handleJson<LiveSatelliteFeed>(res);
}

export async function fetchMiningIntelligence(
  siteId: string
): Promise<MiningIntelligence> {
  const res = await fetch(
    `${API_BASE}/mining-intelligence/${encodeURIComponent(siteId)}`
  );
  return handleJson<MiningIntelligence>(res);
}

export async function analyzeReport(params: {
  siteId: string;
  userEmail?: string;
  file?: File;
  sampleReportFilename?: string;
}): Promise<AnalysisResult> {
  const form = new FormData();
  form.append("site_id", params.siteId);
  if (params.userEmail) form.append("user_email", params.userEmail);
  if (params.file) form.append("file", params.file);
  if (params.sampleReportFilename) {
    form.append("sample_report_filename", params.sampleReportFilename);
  }

  const res = await fetch(`${API_BASE}/analyze-report`, {
    method: "POST",
    body: form,
  });
  return handleJson<AnalysisResult>(res);
}

export async function runSimulation(params: {
  site_id: string;
  reclaimed_area_ha: number;
  plantation_density_per_ha: number;
  years: number;
  strategy?: string;
  user_email?: string;
}): Promise<SimulationResponse> {
  const res = await fetch(`${API_BASE}/simulate`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(params),
  });
  return handleJson<SimulationResponse>(res);
}

export async function askMineverse(params: {
  question: string;
  site_id?: string;
  user_email?: string;
}): Promise<AskResponse> {
  const res = await fetch(`${API_BASE}/ask`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(params),
  });
  return handleJson<AskResponse>(res);
}

export async function fetchHistory(userEmail?: string): Promise<HistoryItem[]> {
  const qs = userEmail ? `?user_email=${encodeURIComponent(userEmail)}` : "";
  const res = await fetch(`${API_BASE}/history${qs}`);
  const data = await handleJson<{ analyses: HistoryItem[] }>(res);
  return data.analyses;
}

export async function logEvent(
  eventName: string,
  userEmail?: string,
  metadata: Record<string, unknown> = {}
): Promise<void> {
  try {
    await fetch(`${API_BASE}/analytics`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        event_name: eventName,
        user_email: userEmail ?? "demo@mineverse.ai",
        metadata,
      }),
    });
  } catch {
    // non-blocking analytics
  }
}
