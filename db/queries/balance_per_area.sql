SELECT
  build_version,
  platform,
  area,
  session_count,
  event_count,
  area_start_count,
  area_complete_count,
  kill_count,
  death_count,
  long_frame_count,
  avg_completion_seconds,
  avg_shield_end_percent,
  avg_hull_end_percent,
  avg_long_frame_ms
FROM public.v_balance_per_area
WHERE (:build_version IS NULL OR build_version = :build_version)
  AND (:platform IS NULL OR platform = :platform)
  AND (:area IS NULL OR area = :area)
ORDER BY build_version DESC, platform, area;
