using System.Collections.ObjectModel;
using System.Globalization;

namespace TelemetryStudio.Api.Analytics;

public static class SampleTelemetryEvents
{
  public static IReadOnlyList<TelemetryEventRecord> Events { get; } =
  [
    Event(1, "anon:aurora-probe", null, "sample-session-aurora-001", 1, "v0.6.0-alpha", "windows", "2026-05-01T14:00:00Z", "session_start", "Cradle", null, ("playerAlias", "Aurora"), ("startReason", "new_run")),
    Event(2, "anon:aurora-probe", null, "sample-session-aurora-001", 1, "v0.6.0-alpha", "windows", "2026-05-01T14:00:08Z", "area_start", "Cradle", null, ("route", "intro"), ("checkpoint", "arrival")),
    Event(3, "anon:aurora-probe", null, "sample-session-aurora-001", 1, "v0.6.0-alpha", "windows", "2026-05-01T14:00:31Z", "encounter_start", "Cradle", null, ("encounterId", "cradle-drone-wave"), ("spawnCount", "3")),
    Event(4, "anon:aurora-probe", null, "sample-session-aurora-001", 1, "v0.6.0-alpha", "windows", "2026-05-01T14:01:05Z", "enemy_killed", "Cradle", 1m, ("enemyType", "Drone"), ("weapon", "PulseBlaster"), ("energyDropped", "3")),
    Event(5, "anon:aurora-probe", null, "sample-session-aurora-001", 1, "v0.6.0-alpha", "windows", "2026-05-01T14:01:07Z", "energy_collected", "Cradle", 3m, ("source", "enemy_kill"), ("pickupType", "small")),
    Event(6, "anon:aurora-probe", null, "sample-session-aurora-001", 1, "v0.6.0-alpha", "windows", "2026-05-01T14:02:11Z", "long_frame", "Cradle", 42.700m, ("frameMs", "42.7"), ("scene", "Cradle"), ("sampleReason", "shader_warmup")),
    Event(7, "anon:aurora-probe", null, "sample-session-aurora-001", 1, "v0.6.0-alpha", "windows", "2026-05-01T14:03:06Z", "area_complete", "Cradle", 1m, ("durationSeconds", "186"), ("shieldEndPercent", "88"), ("hullEndPercent", "95")),
    Event(8, "anon:aurora-probe", null, "sample-session-aurora-001", 1, "v0.6.0-alpha", "windows", "2026-05-01T14:03:20Z", "area_start", "Rust Bucket", null, ("route", "standard"), ("checkpoint", "cargo_gate")),
    Event(9, "anon:aurora-probe", null, "sample-session-aurora-001", 1, "v0.6.0-alpha", "windows", "2026-05-01T14:03:58Z", "encounter_start", "Rust Bucket", null, ("encounterId", "rust-bucket-laser-drones"), ("spawnCount", "4")),
    Event(10, "anon:aurora-probe", null, "sample-session-aurora-001", 1, "v0.6.0-alpha", "windows", "2026-05-01T14:04:42Z", "player_damage", "Rust Bucket", 12m, ("damageSource", "LaserDrone"), ("shieldPercent", "76"), ("hullPercent", "95")),
    Event(11, "anon:aurora-probe", null, "sample-session-aurora-001", 1, "v0.6.0-alpha", "windows", "2026-05-01T14:05:12Z", "death", "Rust Bucket", 1m, ("damageSource", "LaserDrone"), ("reason", "shield_break")),
    Event(12, "anon:aurora-probe", null, "sample-session-aurora-001", 1, "v0.6.0-alpha", "windows", "2026-05-01T14:05:18Z", "error", "Rust Bucket", 1m, ("severity", "warning"), ("category", "recoverable"), ("messageHash", "sample-null-teleporter")),
    Event(13, "anon:aurora-probe", null, "sample-session-aurora-001", 1, "v0.6.0-alpha", "windows", "2026-05-01T14:05:26Z", "session_end", "Rust Bucket", null, ("endReason", "death"), ("finalCheckpoint", "cargo_gate")),
    Event(14, "steam:sample-1001", "sample-steam-1001", "sample-session-basilisk-002", 4, "v0.6.1-alpha", "linux", "2026-05-02T18:15:00Z", "session_start", "Cradle", null, ("playerAlias", "Basilisk"), ("startReason", "continue_run")),
    Event(15, "steam:sample-1001", "sample-steam-1001", "sample-session-basilisk-002", 4, "v0.6.1-alpha", "linux", "2026-05-02T18:15:18Z", "area_start", "The Belt", null, ("route", "belt_main"), ("checkpoint", "outer_ring")),
    Event(16, "steam:sample-1001", "sample-steam-1001", "sample-session-basilisk-002", 4, "v0.6.1-alpha", "linux", "2026-05-02T18:16:02Z", "encounter_start", "The Belt", null, ("encounterId", "belt-miner-ambush"), ("spawnCount", "5")),
    Event(17, "steam:sample-1001", "sample-steam-1001", "sample-session-basilisk-002", 4, "v0.6.1-alpha", "linux", "2026-05-02T18:16:28Z", "enemy_killed", "The Belt", 1m, ("enemyType", "Miner"), ("weapon", "PulseBlaster"), ("energyDropped", "4")),
    Event(18, "steam:sample-1001", "sample-steam-1001", "sample-session-basilisk-002", 4, "v0.6.1-alpha", "linux", "2026-05-02T18:16:47Z", "enemy_killed", "The Belt", 1m, ("enemyType", "ShieldCrawler"), ("weapon", "DashBurst"), ("energyDropped", "3")),
    Event(19, "steam:sample-1001", "sample-steam-1001", "sample-session-basilisk-002", 4, "v0.6.1-alpha", "linux", "2026-05-02T18:16:50Z", "energy_collected", "The Belt", 7m, ("source", "enemy_kill"), ("pickupType", "mixed")),
    Event(20, "steam:sample-1001", "sample-steam-1001", "sample-session-basilisk-002", 4, "v0.6.1-alpha", "linux", "2026-05-02T18:18:11Z", "boss_encounter_start", "Dread Halo", null, ("bossName", "Dread Halo"), ("encounterId", "dread-halo-core")),
    Event(21, "steam:sample-1001", "sample-steam-1001", "sample-session-basilisk-002", 4, "v0.6.1-alpha", "linux", "2026-05-02T18:19:02Z", "boss_phase_change", "Dread Halo", 2m, ("bossName", "Dread Halo"), ("fromPhase", "1"), ("toPhase", "2")),
    Event(22, "steam:sample-1001", "sample-steam-1001", "sample-session-basilisk-002", 4, "v0.6.1-alpha", "linux", "2026-05-02T18:19:37Z", "player_damage", "Dread Halo", 18m, ("damageSource", "DreadHaloBeam"), ("shieldPercent", "61"), ("hullPercent", "83")),
    Event(23, "steam:sample-1001", "sample-steam-1001", "sample-session-basilisk-002", 4, "v0.6.1-alpha", "linux", "2026-05-02T18:20:06Z", "boss_damage", "Dread Halo", 45m, ("bossName", "Dread Halo"), ("weapon", "returned_bomb")),
    Event(24, "steam:sample-1001", "sample-steam-1001", "sample-session-basilisk-002", 4, "v0.6.1-alpha", "linux", "2026-05-02T18:21:39Z", "boss_defeated", "Dread Halo", 1m, ("bossName", "Dread Halo"), ("durationSeconds", "208")),
    Event(25, "steam:sample-1001", "sample-steam-1001", "sample-session-basilisk-002", 4, "v0.6.1-alpha", "linux", "2026-05-02T18:21:45Z", "encounter_cleared", "Dread Halo", 1m, ("encounterId", "dread-halo-core"), ("clearReason", "boss_defeated")),
    Event(26, "steam:sample-1001", "sample-steam-1001", "sample-session-basilisk-002", 4, "v0.6.1-alpha", "linux", "2026-05-02T18:22:24Z", "area_complete", "Dread Halo", 1m, ("durationSeconds", "426"), ("shieldEndPercent", "61"), ("hullEndPercent", "83")),
    Event(27, "steam:sample-1001", "sample-steam-1001", "sample-session-basilisk-002", 4, "v0.6.1-alpha", "linux", "2026-05-02T18:22:41Z", "session_end", "Dread Halo", null, ("endReason", "manual_exit"), ("finalCheckpoint", "dread_halo_clear")),
    Event(28, "steam:sample-1002", "sample-steam-1002", "sample-session-citrine-003", 2, "v0.6.1-alpha", "macos", "2026-05-03T09:40:00Z", "session_start", "Cradle", null, ("playerAlias", "Citrine"), ("startReason", "new_run")),
    Event(29, "steam:sample-1002", "sample-steam-1002", "sample-session-citrine-003", 2, "v0.6.1-alpha", "macos", "2026-05-03T09:41:14Z", "area_start", "Void Garden", null, ("route", "garden_entry"), ("checkpoint", "spore_gate")),
    Event(30, "steam:sample-1002", "sample-steam-1002", "sample-session-citrine-003", 2, "v0.6.1-alpha", "macos", "2026-05-03T09:41:44Z", "encounter_start", "Void Garden", null, ("encounterId", "void-garden-spore-cloud"), ("spawnCount", "6")),
    Event(31, "steam:sample-1002", "sample-steam-1002", "sample-session-citrine-003", 2, "v0.6.1-alpha", "macos", "2026-05-03T09:42:09Z", "enemy_killed", "Void Garden", 1m, ("enemyType", "SporeBat"), ("weapon", "PulseBlaster"), ("energyDropped", "4")),
    Event(32, "steam:sample-1002", "sample-steam-1002", "sample-session-citrine-003", 2, "v0.6.1-alpha", "macos", "2026-05-03T09:42:33Z", "player_damage", "Void Garden", 9m, ("damageSource", "SporeCloud"), ("shieldPercent", "54"), ("hullPercent", "71")),
    Event(33, "steam:sample-1002", "sample-steam-1002", "sample-session-citrine-003", 2, "v0.6.1-alpha", "macos", "2026-05-03T09:43:18Z", "long_frame", "Void Garden", 67.400m, ("frameMs", "67.4"), ("scene", "Void Garden"), ("sampleReason", "particle_burst")),
    Event(34, "steam:sample-1002", "sample-steam-1002", "sample-session-citrine-003", 2, "v0.6.1-alpha", "macos", "2026-05-03T09:44:16Z", "encounter_cleared", "Void Garden", 1m, ("encounterId", "void-garden-spore-cloud"), ("clearReason", "all_enemies_defeated")),
    Event(35, "steam:sample-1002", "sample-steam-1002", "sample-session-citrine-003", 2, "v0.6.1-alpha", "macos", "2026-05-03T09:45:12Z", "area_complete", "Void Garden", 1m, ("durationSeconds", "238"), ("shieldEndPercent", "54"), ("hullEndPercent", "71")),
    Event(36, "steam:sample-1002", "sample-steam-1002", "sample-session-citrine-003", 2, "v0.6.1-alpha", "macos", "2026-05-03T09:45:30Z", "error", "Void Garden", 1m, ("severity", "error"), ("category", "exception"), ("messageHash", "sample-void-spawn-boundary"), ("stackHash", "sample-stack-0003")),
    Event(37, "steam:sample-1002", "sample-steam-1002", "sample-session-citrine-003", 2, "v0.6.1-alpha", "macos", "2026-05-03T09:46:03Z", "death", "Void Garden", 1m, ("damageSource", "VoidBloom"), ("reason", "hazard")),
    Event(38, "steam:sample-1002", "sample-steam-1002", "sample-session-citrine-003", 2, "v0.6.1-alpha", "macos", "2026-05-03T09:46:10Z", "session_end", "Void Garden", null, ("endReason", "death"), ("finalCheckpoint", "spore_gate")),
    Event(39, "editor:qa-cassiopeia", null, "sample-session-draco-004", 12, "v0.6.2-alpha", "editor", "2026-05-04T16:05:00Z", "session_start", "Cradle", null, ("playerAlias", "Cassiopeia"), ("startReason", "editor_diagnostic")),
    Event(40, "editor:qa-cassiopeia", null, "sample-session-draco-004", 12, "v0.6.2-alpha", "editor", "2026-05-04T16:05:21Z", "area_start", "Titans Shadow", null, ("route", "comet_test"), ("checkpoint", "shadow_entry")),
    Event(41, "editor:qa-cassiopeia", null, "sample-session-draco-004", 12, "v0.6.2-alpha", "editor", "2026-05-04T16:05:55Z", "encounter_start", "Titans Shadow", null, ("encounterId", "titans-shadow-comet-test"), ("spawnCount", "7")),
    Event(42, "editor:qa-cassiopeia", null, "sample-session-draco-004", 12, "v0.6.2-alpha", "editor", "2026-05-04T16:06:27Z", "enemy_killed", "Titans Shadow", 1m, ("enemyType", "CometSprite"), ("weapon", "PulseBlaster"), ("energyDropped", "2")),
    Event(43, "editor:qa-cassiopeia", null, "sample-session-draco-004", 12, "v0.6.2-alpha", "editor", "2026-05-04T16:06:59Z", "enemy_killed", "Titans Shadow", 1m, ("enemyType", "TitanShard"), ("weapon", "DashBurst"), ("energyDropped", "5")),
    Event(44, "editor:qa-cassiopeia", null, "sample-session-draco-004", 12, "v0.6.2-alpha", "editor", "2026-05-04T16:07:15Z", "long_frame", "Titans Shadow", 51.250m, ("frameMs", "51.25"), ("scene", "Titans Shadow"), ("sampleReason", "comet_spawn")),
    Event(45, "editor:qa-cassiopeia", null, "sample-session-draco-004", 12, "v0.6.2-alpha", "editor", "2026-05-04T16:07:42Z", "error", "Titans Shadow", 1m, ("severity", "warning"), ("category", "validation"), ("messageHash", "sample-missing-vfx-pool")),
    Event(46, "editor:qa-cassiopeia", null, "sample-session-draco-004", 12, "v0.6.2-alpha", "editor", "2026-05-04T16:09:24Z", "encounter_cleared", "Titans Shadow", 1m, ("encounterId", "titans-shadow-comet-test"), ("clearReason", "diagnostic_complete")),
    Event(47, "editor:qa-cassiopeia", null, "sample-session-draco-004", 12, "v0.6.2-alpha", "editor", "2026-05-04T16:10:33Z", "area_complete", "Titans Shadow", 1m, ("durationSeconds", "312"), ("shieldEndPercent", "93"), ("hullEndPercent", "100")),
    Event(48, "editor:qa-cassiopeia", null, "sample-session-draco-004", 12, "v0.6.2-alpha", "editor", "2026-05-04T16:10:47Z", "session_end", "Titans Shadow", null, ("endReason", "editor_stop"), ("finalCheckpoint", "shadow_exit"))
  ];

  private static TelemetryEventRecord Event(
    long sequenceId,
    string userId,
    string? steamId,
    string sessionId,
    int sessionNumber,
    string buildVersion,
    string platform,
    string clientTimestamp,
    string eventId,
    string? area,
    decimal? value,
    params (string Key, string Value)[] metadata
  )
  {
    var clientTime = DateTimeOffset.Parse(
      clientTimestamp,
      CultureInfo.InvariantCulture,
      DateTimeStyles.AssumeUniversal | DateTimeStyles.AdjustToUniversal
    );

    return new TelemetryEventRecord(
      sequenceId,
      userId,
      steamId,
      sessionId,
      sessionNumber,
      buildVersion,
      platform,
      clientTime,
      clientTime.AddSeconds(1),
      eventId,
      area,
      value,
      Metadata(metadata)
    );
  }

  private static ReadOnlyDictionary<string, string> Metadata((string Key, string Value)[] values)
  {
    Dictionary<string, string> metadata = new(StringComparer.Ordinal);

    foreach ((string key, string value) in values)
    {
      metadata.Add(key, value);
    }

    return new ReadOnlyDictionary<string, string>(metadata);
  }
}
