using HPS.Modules.Configuration.Application.Abstractions;
using HPS.Modules.Configuration.Application.Contracts;

namespace HPS.Modules.Configuration.Infrastructure.Services;

internal sealed class DividerCatalogProvider : IDividerCatalogProvider
{
    private static readonly IReadOnlyList<DividerCatalogItem> CuratedDividers =
    [
        new("hairline", "Hairline Rule", "line", "0 0 1440 24", "M0,12 L1440,12", null, true, 16, 1, null),
        new("dashed_line", "Dashed Rule", "line", "0 0 1440 24", "M0,12 L1440,12", null, true, 16, 2, "12 8"),
        new("dotted_line", "Dotted Rule", "line", "0 0 1440 24", "M0,12 L1440,12", null, true, 16, 2, "2 10"),
        new("double_line", "Double Rule", "line", "0 0 1440 24", "M0,8 L1440,8", "M0,16 L1440,16", true, 20, 1, null),
        new("zigzag_line", "Zigzag Line", "line", "0 0 1440 24", "M0,18 L30,6 L60,18 L90,6 L120,18 L150,6 L180,18 L210,6 L240,18 L270,6 L300,18 L330,6 L360,18 L390,6 L420,18 L450,6 L480,18 L510,6 L540,18 L570,6 L600,18 L630,6 L660,18 L690,6 L720,18 L750,6 L780,18 L810,6 L840,18 L870,6 L900,18 L930,6 L960,18 L990,6 L1020,18 L1050,6 L1080,18 L1110,6 L1140,18 L1170,6 L1200,18 L1230,6 L1260,18 L1290,6 L1320,18 L1350,6 L1380,18 L1410,6 L1440,18", null, true, 20, 2, null),
        new("wave_line", "Sine Wave Line", "line", "0 0 1440 24", "M0,12 Q45,2 90,12 T180,12 T270,12 T360,12 T450,12 T540,12 T630,12 T720,12 T810,12 T900,12 T990,12 T1080,12 T1170,12 T1260,12 T1350,12 T1440,12", null, true, 20, 2, null),
        new("scallop_line", "Scallop Line", "line", "0 0 1440 24", "M0,16 Q30,4 60,16 Q90,4 120,16 Q150,4 180,16 Q210,4 240,16 Q270,4 300,16 Q330,4 360,16 Q390,4 420,16 Q450,4 480,16 Q510,4 540,16 Q570,4 600,16 Q630,4 660,16 Q690,4 720,16 Q750,4 780,16 Q810,4 840,16 Q870,4 900,16 Q930,4 960,16 Q990,4 1020,16 Q1050,4 1080,16 Q1110,4 1140,16 Q1170,4 1200,16 Q1230,4 1260,16 Q1290,4 1320,16 Q1350,4 1380,16 Q1410,4 1440,16", null, true, 20, 2, null),
        new("stitch_line", "Stitch Dash Line", "line", "0 0 1440 24", "M0,12 L1440,12", null, true, 16, 2, "20 10 4 10"),
        new("diamond_rule", "Diamond Rule", "line", "0 0 1440 24", "M0,12 L704,12 M736,12 L1440,12", "M720,4 L728,12 L720,20 L712,12 Z", true, 22, 2, null),
        new("center_star_line", "Center Star Rule", "line", "0 0 1440 24", "M0,12 L696,12 M744,12 L1440,12", "M720,3 L723,9 L729,12 L723,15 L720,21 L717,15 L711,12 L717,9 Z", true, 22, 2, null),
        new("fade_beam", "Tapered Fade Beam", "line", "0 0 1440 24", "M0,12 Q720,2 1440,12 Q720,22 0,12 Z", null, false, 16, 1, null),
        new("wave", "Classic Wave", "wave", "0 0 1440 64", "M0,32 C240,72 480,0 720,32 C960,64 1200,4 1440,32 L1440,64 L0,64 Z", null, false, 48, 1, null),
        new("wave_layered", "Layered Wave", "wave", "0 0 1440 64", "M0,38 C280,68 560,12 840,38 C1120,64 1300,20 1440,36 L1440,64 L0,64 Z", "M0,24 C220,56 500,0 780,28 C1060,56 1280,8 1440,24 L1440,64 L0,64 Z", false, 56, 1, null),
        new("wave_gentle", "Gentle Wave", "wave", "0 0 1440 64", "M0,40 Q360,14 720,40 T1440,40 L1440,64 L0,64 Z", null, false, 40, 1, null),
        new("wave_asymmetric", "Asymmetric Wave", "wave", "0 0 1440 64", "M0,48 C320,8 680,60 1040,20 C1220,0 1360,28 1440,40 L1440,64 L0,64 Z", null, false, 52, 1, null),
        new("wave_ocean", "Ocean Multi Wave", "wave", "0 0 1440 64", "M0,30 C180,58 360,4 540,30 C720,56 900,8 1080,30 C1260,52 1350,18 1440,30 L1440,64 L0,64 Z", "M0,42 C240,18 480,62 720,40 C960,18 1200,58 1440,38 L1440,64 L0,64 Z", false, 56, 1, null),
        new("slant", "Diagonal Slant", "geometric", "0 0 1440 64", "M0,64 L1440,0 L1440,64 Z", null, false, 44, 1, null),
        new("slant_reverse", "Reverse Slant", "geometric", "0 0 1440 64", "M0,0 L1440,64 L0,64 Z", null, false, 44, 1, null),
        new("triangle_peak", "Triangle Peak", "geometric", "0 0 1440 64", "M0,64 L720,6 L1440,64 Z", null, false, 44, 1, null),
        new("chevron_cut", "Chevron Cut", "geometric", "0 0 1440 64", "M0,0 L720,58 L1440,0 L1440,64 L0,64 Z", null, false, 44, 1, null),
        new("sawtooth", "Sawtooth Edge", "geometric", "0 0 1440 64", "M0,64 L60,16 L120,64 L180,16 L240,64 L300,16 L360,64 L420,16 L480,64 L540,16 L600,64 L660,16 L720,64 L780,16 L840,64 L900,16 L960,64 L1020,16 L1080,64 L1140,16 L1200,64 L1260,16 L1320,64 L1380,16 L1440,64 Z", null, false, 32, 1, null),
        new("stepped_stairs", "Stepped Cut", "geometric", "0 0 1440 64", "M0,64 L0,48 L360,48 L360,32 L720,32 L720,16 L1080,16 L1080,0 L1440,0 L1440,64 Z", null, false, 40, 1, null),
        new("book_fold", "Open Book Fold", "geometric", "0 0 1440 64", "M0,64 L0,0 Q360,64 720,16 Q1080,64 1440,0 L1440,64 Z", null, false, 48, 1, null),
        new("curve", "Smooth Curve", "curve", "0 0 1440 64", "M0,0 Q720,68 1440,0 L1440,64 L0,64 Z", null, false, 44, 1, null),
        new("curve_concave", "Concave Arch", "curve", "0 0 1440 64", "M0,64 Q720,-20 1440,64 Z", null, false, 44, 1, null),
        new("swoosh_asymmetric", "Asymmetric Swoosh", "curve", "0 0 1440 64", "M0,56 C480,-12 960,68 1440,8 L1440,64 L0,64 Z", null, false, 48, 1, null),
        new("dots_triad", "Dots Triad", "ornament", "0 0 1440 24", "M0,12 L680,12 M760,12 L1440,12", "M702,12 A3,3 0 1,0 708,12 A3,3 0 1,0 702,12 M717,12 A4,4 0 1,0 725,12 A4,4 0 1,0 717,12 M734,12 A3,3 0 1,0 740,12 A3,3 0 1,0 734,12", true, 22, 2, null),
        new("minimal_bracket", "Minimal Bracket", "ornament", "0 0 1440 24", "M0,16 L0,8 L1440,8 L1440,16", null, true, 20, 2, null),
        new("sparkle_rule", "Sparkle Divider", "ornament", "0 0 1440 24", "M0,12 L660,12 M780,12 L1440,12", "M690,12 L720,4 L750,12 L720,20 Z", true, 24, 2, null)
    ];

    public Task<IReadOnlyList<DividerCatalogItem>> SearchAsync(
        string? search,
        string? category,
        CancellationToken cancellationToken = default)
    {
        cancellationToken.ThrowIfCancellationRequested();

        IEnumerable<DividerCatalogItem> filtered = CuratedDividers;

        if (!string.IsNullOrWhiteSpace(category) && !string.Equals(category, "all", StringComparison.OrdinalIgnoreCase))
        {
            var normalizedCategory = category.Trim();
            filtered = filtered.Where(item =>
                string.Equals(item.Category, normalizedCategory, StringComparison.OrdinalIgnoreCase));
        }

        if (!string.IsNullOrWhiteSpace(search))
        {
            var term = search.Trim();
            filtered = filtered.Where(item =>
                item.Name.Contains(term, StringComparison.OrdinalIgnoreCase) ||
                item.Category.Contains(term, StringComparison.OrdinalIgnoreCase) ||
                item.Id.Contains(term, StringComparison.OrdinalIgnoreCase));
        }

        IReadOnlyList<DividerCatalogItem> result = filtered.ToList();
        return Task.FromResult(result);
    }
}
