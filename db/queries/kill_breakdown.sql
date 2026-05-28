SELECT
  build_version,
  platform,
  area,
  enemy_type,
  weapon,
  kill_count,
  session_count,
  energy_dropped
FROM public.v_kill_breakdown
WHERE (:build_version IS NULL OR build_version = :build_version)
  AND (:platform IS NULL OR platform = :platform)
  AND (:area IS NULL OR area = :area)
ORDER BY kill_count DESC, enemy_type, weapon;
