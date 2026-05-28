using TelemetryStudio.Api.Analytics;

namespace TelemetryStudio.Api.Tests.Analytics;

public sealed class TelemetryMetadataRedactorTests
{
  [Fact]
  public void RedactRemovesSensitiveIdentifierKeys()
  {
    Dictionary<string, string> metadata = new(StringComparer.Ordinal)
    {
      ["steamId"] = "sample-steam-1001",
      ["user_id"] = "steam:sample-1001",
      ["playerId"] = "player-1",
      ["accountName"] = "private",
      ["weapon"] = "PulseBlaster"
    };

    IReadOnlyDictionary<string, string> redacted = TelemetryMetadataRedactor.Redact(metadata);

    Assert.Single(redacted);
    Assert.Equal("PulseBlaster", redacted["weapon"]);
    Assert.True(TelemetryMetadataRedactor.IsSensitiveKey("SteamIdentifier"));
    Assert.True(TelemetryMetadataRedactor.IsSensitiveKey("userId"));
    Assert.True(TelemetryMetadataRedactor.IsSensitiveKey("playerId"));
    Assert.True(TelemetryMetadataRedactor.IsSensitiveKey("account"));
    Assert.False(TelemetryMetadataRedactor.IsSensitiveKey("weapon"));
  }

  [Fact]
  public void RedactTruncatesLargeMetadataPayloads()
  {
    Dictionary<string, string> metadata = new(StringComparer.Ordinal)
    {
      ["longValue"] = new string('x', 170)
    };

    for (int index = 0; index < 26; index++)
    {
      metadata[$"field{index:00}"] = $"value-{index}";
    }

    IReadOnlyDictionary<string, string> redacted = TelemetryMetadataRedactor.Redact(metadata);

    Assert.Equal(25, redacted.Count);
    Assert.Equal(160, redacted["longValue"].Length);
    Assert.EndsWith("...", redacted["longValue"]);
    Assert.Equal("true", redacted["metadataTruncated"]);
    Assert.False(redacted.ContainsKey("field24"));
  }
}
