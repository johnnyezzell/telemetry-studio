SELECT
  build_version,
  platform,
  area,
  damage_source,
  event_count,
  damage_event_count,
  death_count,
  session_count,
  total_damage
FROM public.v_damage_sources
WHERE (:build_version IS NULL OR build_version = :build_version)
  AND (:platform IS NULL OR platform = :platform)
  AND (:area IS NULL OR area = :area)
ORDER BY death_count DESC, total_damage DESC, damage_source;
