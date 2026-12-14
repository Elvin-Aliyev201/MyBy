namespace HPS.Modules.Analytics.Domain.Services;

public static class AnalyticsMetricsCalculator
{
    public const string Range7Days = "7d";
    public const string Range30Days = "30d";
    public const string Range90Days = "90d";
    public const string RangeYearToDate = "ytd";
    public const string RangeAll = "all";

    public static (
        bool IsValid,
        string NormalizedRange,
        DateTime FromUtc,
        DateTime ToUtc,
        DateTime? PreviousFromUtc,
        DateTime? PreviousToUtc,
        bool UseWeeklyBuckets) ResolveDateRange(string? range, DateTime utcNow)
    {
        var normalized = string.IsNullOrWhiteSpace(range)
            ? Range30Days
            : range.Trim().ToLowerInvariant();

        var normalizedNow = utcNow.Kind == DateTimeKind.Utc
            ? utcNow
            : DateTime.SpecifyKind(utcNow, DateTimeKind.Utc);

        switch (normalized)
        {
            case Range7Days:
            {
                var fromUtc = normalizedNow.AddDays(-7);
                return (true, Range7Days, fromUtc, normalizedNow, fromUtc.AddDays(-7), fromUtc, false);
            }
            case Range30Days:
            {
                var fromUtc = normalizedNow.AddDays(-30);
                return (true, Range30Days, fromUtc, normalizedNow, fromUtc.AddDays(-30), fromUtc, false);
            }
            case Range90Days:
            {
                var fromUtc = normalizedNow.AddDays(-90);
                return (true, Range90Days, fromUtc, normalizedNow, fromUtc.AddDays(-90), fromUtc, true);
            }
            case RangeYearToDate:
            {
                var fromUtc = new DateTime(normalizedNow.Year, 1, 1, 0, 0, 0, DateTimeKind.Utc);
                var elapsed = normalizedNow - fromUtc;
                return (true, RangeYearToDate, fromUtc, normalizedNow, fromUtc - elapsed, fromUtc, true);
            }
            case RangeAll:
            {
                var fromUtc = normalizedNow.AddYears(-2);
                return (true, RangeAll, fromUtc, normalizedNow, null, null, true);
            }
            default:
                return (false, normalized, normalizedNow, normalizedNow, null, null, false);
        }
    }

    public static decimal? CalculateChangePct(decimal current, decimal previous)
    {
        if (previous == 0m)
        {
            return null;
        }

        return Math.Round((current - previous) / previous * 100m, 1, MidpointRounding.AwayFromZero);
    }
}
