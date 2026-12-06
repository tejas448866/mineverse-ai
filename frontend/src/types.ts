export interface SiteMetrics {
  site_id: string;
  vegetation_loss_ha: number;
  water_change_ha: number;
  new_bare_land_ha: number;
  total_disturbed_ha: number;
  ndvi_change_pct: number;
  ndwi_change_pct: number;
  reclaimed_detected_ha: number;
  outside_boundary_ha: number;
  before_image: string;
  after_image: string;
  overlays: {
    combined: string;
    vegetation: string;
    water: string;
    bare: string;
  };
}

export interface CommunityAsset {
  id: string;
  name: string;
  category: "Village" | "River" | "Lake" | "Farmland" | string;
  coords: [number, number];
  distance_km: number;
  concern: string;
  needs_assessment: boolean;
}

export interface TimelinePoint {
  year: string;
  ndvi_index: number;
  sar_vv_db: number;
  bare_land_ha: number;
  water_change_ha: number;
}

export interface GovernanceInfo {
  risk_level: "High" | "Medium" | "Low";
  risk_score: number;
  risk_breakdown: {
    vegetation_loss_score: number;
    water_change_score: number;
    boundary_encroachment_score: number;
    report_discrepancy_score: number;
  };
  risk_reasons: string[];
  alerts: {
    severity: "High" | "Medium" | "Low" | string;
    title: string;
    detail: string;
  }[];
  legality: {
    classification: string;
    label: string;
    inside_lease_ha: number;
    outside_boundary_ha: number;
    water_buffer_m: number;
    protected_zone: string;
  };
  sentinel1_sar: {
    vv_change_db: number;
    vh_change_db: number;
    threshold_db: number;
    clearing_confirmed: boolean;
    cloud_free_advantage: string;
  };
  data_confidence: {
    score_pct: number;
    label: string;
    sources: string[];
    unresolved_claims: number;
  };
  community_assets: CommunityAsset[];
  timeline: TimelinePoint[];
  inspection_checklist: string[];
}

export interface SiteInfo {
  id: string;
  name: string;
  state: string;
  mineral: string;
  is_sample_data: boolean;
  data_label: string;
  center: [number, number];
  bounds: [[number, number], [number, number]];
  lease_boundary: [number, number][];
  nearest_community: {
    name: string;
    distance_km: number;
  };
  initial_score: number;
  baseline_verified: number;
  baseline_flagged: number;
  sample_report_filename: string;
  metrics: SiteMetrics;
  governance?: GovernanceInfo;
}

export interface LegendItem {
  key: "vegetation" | "water" | "bare";
  label: string;
  color: string;
  pattern: string;
  hectares: number;
}

export interface ChangeMapResponse {
  site: Omit<
    SiteInfo,
    | "metrics"
    | "governance"
    | "initial_score"
    | "baseline_verified"
    | "baseline_flagged"
    | "sample_report_filename"
    | "mineral"
  >;
  metrics: SiteMetrics;
  governance?: GovernanceInfo;
  legend: LegendItem[];
}

export interface ClaimItem {
  id: string;
  claim: string;
  status: "Verified" | "Inconsistent" | "Cannot verify";
  severity: "high" | "medium" | "low";
  evidence: string;
  reason: string;
}

export interface AnalysisResult {
  history_id?: string;
  site_id: string;
  site_name: string;
  report_filename: string;
  compliance_score: number;
  verified_count: number;
  inconsistent_count: number;
  cannot_verify_count: number;
  claims: ClaimItem[];
  summary: string;
  advisory_note: string;
  mode: string;
  created_at?: string;
}

export interface SimulationResponse {
  is_estimate: boolean;
  label: string;
  strategy?: string;
  strategy_label?: string;
  inputs: {
    reclaimed_area_ha: number;
    plantation_density_per_ha: number;
    years: number;
    strategy?: string;
  };
  summary_metrics: {
    final_vegetation_pct: number;
    final_water_pct?: number;
    do_nothing_final_pct: number;
    total_co2_tons: number;
    estimated_cost_lakhs: number;
    water_retention_ml_yr: number;
  };
  assumptions: string[];
  projection: {
    year: string;
    year_num: number;
    projected_recovery_pct: number;
    projected_water_pct?: number;
    do_nothing_pct: number;
    cumulative_co2_tons: number;
  }[];
}

export interface HistoryItem {
  id: string;
  user_email: string;
  site_id: string;
  site_name: string;
  report_filename: string;
  compliance_score: number;
  verified_count: number;
  inconsistent_count: number;
  cannot_verify_count: number;
  summary: string;
  mode: string;
  created_at: string;
}

export interface AskResponse {
  answer: string;
  mode: string;
  referenced_sites: string[];
  suggested_questions: string[];
}

export interface Sentinel2Scene {
  id: string;
  collection: string;
  date: string;
  datetime: string;
  platform: string;
  cloud_cover_pct: number;
  mgrs_tile: string;
  bands: string[];
  crop_url: string;
}

export interface Sentinel1Scene {
  id: string;
  collection: string;
  date: string;
  datetime: string;
  platform: string;
  instrument_mode: string;
  polarizations: string[];
  orbit_state: string;
  bands: string[];
  crop_url: string;
}

export interface LiveSatelliteFeed {
  site_id: string;
  site_name: string;
  source: string;
  status: "live" | "fallback";
  error?: string;
  bbox: number[];
  sentinel2_before: {
    count: number;
    scene: Sentinel2Scene | null;
  };
  sentinel2_after: {
    count: number;
    scene: Sentinel2Scene | null;
  };
  sentinel1_sar: {
    count: number;
    scene: Sentinel1Scene | null;
  };
  images: {
    s2_before: string | null;
    s2_after: string | null;
    s1_vv: string | null;
  };
  fetched_at: string;
}

export interface MiningIntelligence {
  site_id: string;
  site_name: string;
  extraction: {
    data_label: string;
    estimated_volume_m3: number;
    estimated_tonnage_mt: number;
    pit_max_depth_m: number;
    active_benches: number;
    stripping_ratio: string;
    excavation_progress_pct: number;
    haul_path_length_km: number;
    ore_grade_summary: string;
    quarterly_production: {
      period: string;
      extracted_kt: number;
      target_kt: number;
      pit_depth_m: number;
    }[];
  };
  mineral_distribution: {
    data_label: string;
    sectors: {
      sector: string;
      mineral: string;
      concentration_pct: number;
      reserve_kt: number;
      status: string;
    }[];
  };
  iot_sensors: {
    data_label: string;
    readings: {
      id: string;
      name: string;
      location: string;
      value: number;
      unit: string;
      threshold: string;
      status: "Normal" | "Alert" | string;
    }[];
  };
  slope_stability: {
    data_label: string;
    overall_fos: number;
    max_displacement_mm_wk: number;
    overall_status: string;
    sectors: {
      sector: string;
      fos: number;
      displacement_mm_wk: number;
      status: string;
      sar_shift_db: number;
    }[];
  };
  anomalies: {
    id: string;
    title: string;
    severity: "High" | "Medium" | "Low" | string;
    source: string;
    confidence_pct: number;
    detail: string;
    action: string;
  }[];
  drone_satellite_fusion: {
    layer: string;
    resolution: string;
    status: string;
    type: string;
  }[];
}
