// not Bend: TypeScript signature for the module emitted by Bend.
export type AreaSuffix = { $: "AsNone" | "AsOutsideAdvisory" | "AsOutsideElevated" };

declare const capAreaKernel: {
  area_suffix(has_home: boolean, in_overview: boolean, has_areas: boolean, in_areas: boolean, elevated: boolean): AreaSuffix;
  claims_outside(s: AreaSuffix): boolean;
  regional_accept(regional: boolean, has_pattern: boolean, pattern_matched: boolean): boolean;
  alert_status_accept(is_actual: boolean, is_cancel: boolean, valid_window: boolean, has_body: boolean): boolean;
};

export default capAreaKernel;
