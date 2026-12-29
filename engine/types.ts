// not Bend: TypeScript interface declarations for press configuration, evidence bundles, and gate contracts.
export type ConsentTier =
  | "auto-with-notice"
  | "preview-required"
  | "submission-only"
  | "explicit-each-time";

export interface CircleMember {
  id: string;
  display_name: string;
  role: string;
  pronouns?: string;
  consent_tier: ConsentTier;
  allowed_scopes: string[];
  public_handles?: Record<string, string>;
}

export interface PaletteEntry {
  name: string;
  accent: string;
  accent_deep: string;
  accent_soft: string;
}

export interface CapFeedConfig {
  code: string;
  url: string;
  regional: boolean;
  multi?: boolean;
  core: boolean;
  home_area_pattern?: string;
}

export interface DesignConfig {
  paper_hex: string;
  min_contrast_ratio: number;
  min_delta_e_recent: number;
  reuse_after_issues: number;
  palette: PaletteEntry[];
}

/** Words by which the circle's own record says its members are related, for exactly these members. */
export interface CircleRelation {
  members: string[];
  words: string[];
}

/** Limits of the desk check, as in `Limits` of kernel/desk-check/kernel.bend. */
export interface DeskLimits {
  /** Short items about changes to programs, and their length together in characters. */
  programs: number;
  program_chars: number;
  /** Items in a row that open with a clock time. */
  chain: number;
  /** Characters of official text that need not be printed whole. */
  quote: number;
  /** Sources told in more than one place. */
  twice: number;
  /** A story may be this many times as long as its sources, and is never too long up to `small` characters. */
  stretch: number;
  small: number;
  /** How often a story may name one day, and how many clock times it may tell. */
  again: number;
  times: number;
}

export interface PressConfig {
  schema_version: 1;
  publication: {
    name: string;
    motto: string;
    language: string;
    timezone: string;
    send_time_local: string;
    cadence: "daily" | "weekly" | "custom";
    issue_prefix?: string;
  };
  circle: {
    keepers: string[];
    members: CircleMember[];
    /** Without this record the desk check does not judge words for relations, and does not guess. */
    relations?: CircleRelation[];
    privacy: {
      require_consent_for_images: boolean;
      blocked_patterns: string[];
    };
  };
  voice: {
    banned_phrases: string[];
    relative_future_ban: string[];
    social_only_hosts: string[];
    quote_min_chars: number;
  };
  design: DesignConfig;
  sources?: {
    cap_feeds?: CapFeedConfig[];
  };
  /** tries: how often the desk check may return a version that could be sent (2 unless set). */
  desk_check?: {
    tries?: number;
    limits?: Partial<DeskLimits>;
  };
  delivery: {
    mode: "human-stage" | "scheduled-cron";
    require_three_layer_proof: boolean;
    allow_scripts: boolean;
  };
}

export type EvidenceKind =
  | "message"
  | "submission"
  | "news"
  | "public-post"
  | "calendar"
  | "activity";

export interface EvidenceItem {
  source_id: string;
  author_id: string;
  kind: EvidenceKind;
  title?: string;
  occurred_at?: string;
  arrived_at_ms: number;
  consent_scope: string;
  fresh: boolean;
  printable: boolean;
  verbatim_submission: boolean;
  preview_required?: boolean;
  /** What the record shows its author did. moved: brought a branch up to date without new work of their own. */
  act?: "wrote" | "opened" | "merged" | "spoke" | "moved";
  text: string;
  links?: string[];
  media?: string[];
}

export interface EvidenceAlert {
  code: string;
  title: string;
  issued: string;
  validto: string;
  overview: string;
  source_url?: string;
  areas?: string[];
  severity_tiers: string[];
}

export interface EvidenceBundle {
  schema_version: 1;
  issue: number;
  target_date: string;
  cutoff_ms: number;
  frozen_at: string;
  previous_issue?: number;
  previous_articles?: string[];
  items: EvidenceItem[];
  alerts: EvidenceAlert[];
}

export interface DeliveryProof {
  send_receipt?: string;
  platform_record?: string;
  endpoint_confirm?: string;
}

export interface DeliveryRecord {
  schema_version: 1;
  issue: number;
  target_date: string;
  sha256: string;
  artifact_identity?: string;
  sent_at: string;
  sent_at_ms: number;
  status: "proven" | "sent-unproven";
  proof: DeliveryProof;
}

export interface GateCheck {
  passed: boolean;
  name: string;
  detail: string;
}

export interface ReviewPacket {
  route: string;
  failsafe: boolean;
  integrity_verdict: string;
  integrity_blockers: number;
  hard_dimension_failed: boolean;
  developmental_blockers: number;
  attempt: number;
  max_attempts: number;
  final_review_verdict: string;
  expected_claims: number;
  checked_claims: number;
  unresolved_claims: number;
  expected_vision?: number;
  checked_vision?: number;
  vision_conformance?: boolean;
}

export interface GateReport {
  passed: boolean;
  mayShip: boolean;
  artifactIdentity: string;
  checks: GateCheck[];
  failures: string[];
  reviewDecision?: string;
  finalDecision?: string;
}

export interface StageReceipt {
  schema_version: 1;
  issue: number;
  target_date: string;
  sha256: string;
  artifact_identity: string;
  staged_at: string;
  canonical_file: string;
  bytes: number;
  /** Faults the desk check still names in the version that goes out, for the keeper. */
  desk_check: { verdict: "release" | "refuse"; lines: string[] };
}

export interface IntegritySeal {
  captured_at: string;
  files: Record<string, string>;
}

// ---------------------------------------------------------------------------
// Endoskeletal desk — controller-owned structure produced before copy exists.
// ---------------------------------------------------------------------------

export type DeskMaterial = "copy" | "verbatim" | "calendar" | "hold";
export type DeskSeat = "lead" | "second" | "brief" | "verbatim" | "calendar" | "hold";
export type StructureSectionSeat = "lead" | "second" | "brief" | "verbatim" | "calendar";

export interface StructureAssignment {
  source_id: string;
  author_id: string;
  kind: EvidenceKind;
  material: DeskMaterial;
  seat: DeskSeat;
  consent_scope: string;
  title?: string;
  links?: string[];
  preview_required?: boolean;
}

export interface HeldSource {
  source_id: string;
  reason: "stale" | "unprintable" | "unknown-kind";
  material: "hold";
}

export interface IssueStructure {
  schema_version: 1;
  issue: number;
  target_date: string;
  /** Binds writer copy to this exact structure (sha256 of its assignments). */
  edition: string;
  frozen_at: string;
  assignments: StructureAssignment[];
  seats: Record<StructureSectionSeat, string[]>;
  held: HeldSource[];
  gaps: string[];
}

export interface CopySection {
  source_id: string;
  kicker: string;
  title: string;
  paragraphs: string[];
}

export interface BriefCopy {
  source_id: string;
  title?: string;
  paragraph: string;
}

export interface VerbatimCopy {
  source_id: string;
  kicker?: string;
  title?: string;
}

export interface CalendarCopy {
  source_id: string;
  when?: string;
  what: string;
}

/** Plain-text copy the writer fills into the seats the structure assigns. */
export interface IssueCopy {
  schema_version: 1;
  issue: number;
  target_date: string;
  edition: string;
  lead?: CopySection;
  second?: CopySection;
  briefs?: BriefCopy[];
  verbatim?: VerbatimCopy[];
  calendar?: CalendarCopy[];
}
