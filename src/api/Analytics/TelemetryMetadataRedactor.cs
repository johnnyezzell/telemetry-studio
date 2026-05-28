using System.Collections.ObjectModel;

namespace TelemetryStudio.Api.Analytics;

public static class TelemetryMetadataRedactor
{
  private const int MaxMetadataFields = 24;
  private const int MaxMetadataValueLength = 160;

  public static IReadOnlyDictionary<string, string> Redact(IReadOnlyDictionary<string, string> metadata)
  {
    Dictionary<string, string> redacted = new(StringComparer.Ordinal);

    foreach ((string key, string value) in metadata)
    {
      if (IsSensitiveKey(key))
      {
        continue;
      }

      if (redacted.Count == MaxMetadataFields)
      {
        redacted.Add("metadataTruncated", "true");
        break;
      }

      redacted.Add(key, TruncateValue(value));
    }

    return new ReadOnlyDictionary<string, string>(redacted);
  }

  public static bool IsSensitiveKey(string key)
  {
    return key.Contains("steam", StringComparison.OrdinalIgnoreCase)
      || key.Contains("user", StringComparison.OrdinalIgnoreCase)
      || key.Contains("playerId", StringComparison.OrdinalIgnoreCase)
      || key.Contains("account", StringComparison.OrdinalIgnoreCase);
  }

  private static string TruncateValue(string value)
  {
    if (value.Length <= MaxMetadataValueLength)
    {
      return value;
    }

    return string.Concat(value.AsSpan(0, MaxMetadataValueLength - 3), "...");
  }
}
