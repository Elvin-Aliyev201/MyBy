namespace HPS.Modules.Discovery.Application.Features.Common;

internal static class DiscoveryApplicationConstants
{
    public const int StoreSlugMaxLength = 64;
    public const int CategorySlugMaxLength = 128;
    public const int MaxPage = 10_000;
    public const int MaxPageSize = 100;
    public const int MaxSearchTermLength = 200;
    public const int MaxFilterCount = 25;
    public const int MaxFilterValuesCount = 50;
    public const int MaxFilterValueLength = 200;

    public const string BuiltInPriceTarget = "built_in:price";
    public const string BuiltInCategoryTarget = "built_in:category";

    public const string DataTypeRange = "range";
    public const string DataTypeSelect = "select";
    public const string DataTypeMultiSelect = "multi-select";
    public const string DataTypeBoolean = "boolean";

    public const string FilterTypeRangeSlider = "range_slider";
    public const string FilterTypeToggle = "toggle";

    public const string DefaultSearchKey = "default";
}
