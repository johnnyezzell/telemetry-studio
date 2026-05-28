SELECT
  session_id,
  user_id,
  steam_id,
  session_num,
  build_version,
  platform,
  started_at,
  ended_at,
  duration_seconds,
  event_count,
  kill_count,
  death_count,
  long_frame_count,
  error_count,
  encounter_start_count,
  encounter_clear_count,
  boss_event_count,
  energy_collected,
  first_area,
  last_area,
  areas
FROM public.v_session_summary
WHERE (:from_ts IS NULL OR started_at >= :from_ts)
  AND (:to_ts IS NULL OR started_at < :to_ts)
  AND (:build_version IS NULL OR build_version = :build_version)
  AND (:platform IS NULL OR platform = :platform)
ORDER BY started_at DESC, session_id;
