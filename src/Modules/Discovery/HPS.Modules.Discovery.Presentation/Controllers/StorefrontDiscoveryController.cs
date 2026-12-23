using System.Globalization;
using HPS.BuildingBlocks.Application.Messaging;
using HPS.BuildingBlocks.Domain.Results;
using HPS.BuildingBlocks.Presentation.Common;
using HPS.Modules.Discovery.Application.Contracts;
using HPS.Modules.Discovery.Domain.Errors;
using HPS.Modules.Discovery.Presentation.Requests;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Extensions.Primitives;

namespace HPS.Modules.Discovery.Presentation.Controllers;

[ApiController]
[AllowAnonymous]
[Route(BaseRoute)]
public sealed class StorefrontDiscoveryController(ISender sender) : ApiControllerBase(sender)
{
    private const string BaseRoute = "api/v1/storefront/{slug}/discovery";
    private const string LayoutRoute = "layout";
    private const string SearchRoute = "search";
    private const string SuggestRoute = "suggest";
    private const string ProductsRoute = "products";
    private const string FilterQueryPrefix = "flt_";
    private const string RangeSeparator = "..";
    private const int MaxFilterCount = 25;
    private const int MaxFilterValuesCount = 50;
    private const int MaxFilterValueLength = 200;

    [HttpGet(LayoutRoute)]
    [ProducesResponseType(typeof(DiscoveryLayoutResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<IActionResult> GetLayout(
        [FromRoute] string slug,
        [FromQuery] string? categorySlug,
        CancellationToken cancellationToken)
    {
        var query = new GetDiscoveryLayoutQuery(slug, categorySlug);
        var result = await Sender.SendAsync(query, cancellationToken);
        return ToActionResult(result, Ok);
    }

    [HttpPost(SearchRoute)]
    [ProducesResponseType(typeof(DiscoverySearchResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Search(
        [FromRoute] string slug,
        [FromBody] DiscoverySearchRequest request,
        CancellationToken cancellationToken)
    {
        var query = new ExecuteDiscoverySearchQuery(
            slug,
            request.CategorySlug,
            request.SearchId,
            request.SearchTerm,
            request.Filters,
            request.SortBy,
            request.Page,
            request.PageSize);

        var result = await Sender.SendAsync(query, cancellationToken);
        return ToActionResult(result, Ok);
    }

    [HttpGet(SuggestRoute)]
    [ProducesResponseType(typeof(DiscoverySuggestResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Suggest(
        [FromRoute] string slug,
        [FromQuery] string? q,
        [FromQuery] int limit = 6,
        CancellationToken cancellationToken = default)
    {
        var query = new ExecuteDiscoverySuggestQuery(slug, q ?? string.Empty, limit);
        var result = await Sender.SendAsync(query, cancellationToken);
        return ToActionResult(result, Ok);
    }

    [HttpGet(ProductsRoute)]
    [ProducesResponseType(typeof(DiscoverySearchResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<IActionResult> GetProducts(
        [FromRoute] string slug,
        [FromQuery] string? categorySlug,
        [FromQuery] string? searchId,
        [FromQuery] string? q,
        [FromQuery] string? sortBy,
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 20,
        CancellationToken cancellationToken = default)
    {
        var filterParseResult = ParseQueryFilters(Request.Query);
        if (filterParseResult.IsFailure)
        {
            return HandleFailure(filterParseResult);
        }

        var query = new ExecuteDiscoverySearchQuery(
            slug,
            categorySlug,
            searchId,
            q,
            filterParseResult.Value,
            sortBy,
            page,
            pageSize);

        var result = await Sender.SendAsync(query, cancellationToken);
        return ToActionResult(result, Ok);
    }

    private static Result<IReadOnlyList<DiscoveryFilterInput>> ParseQueryFilters(IQueryCollection queryCollection)
    {
        var filters = new List<DiscoveryFilterInput>();

        foreach (var pair in queryCollection)
        {
            if (!pair.Key.StartsWith(FilterQueryPrefix, StringComparison.OrdinalIgnoreCase))
            {
                continue;
            }

            var filterId = pair.Key[FilterQueryPrefix.Length..].Trim();
            if (string.IsNullOrWhiteSpace(filterId))
            {
                return DiscoveryErrors.InvalidFilterValue(string.Empty, "Filter id cannot be empty.");
            }

            var parsed = ParseSingleFilter(filterId, pair.Value);
            if (parsed.IsFailure)
            {
                return parsed.Error;
            }

            if (parsed.Value is not null)
            {
                if (filters.Count >= MaxFilterCount)
                {
                    return DiscoveryErrors.InvalidFilterValue(filterId, $"At most {MaxFilterCount} filters are allowed per request.");
                }

                filters.Add(parsed.Value);
            }
        }

        return filters;
    }

    private static Result<DiscoveryFilterInput?> ParseSingleFilter(string filterId, StringValues rawValues)
    {
        var nonEmptyValues = rawValues
            .Where(v => !string.IsNullOrWhiteSpace(v))
            .Select(v => v!.Trim())
            .ToList();

        if (nonEmptyValues.Count == 0)
        {
            return (DiscoveryFilterInput?)null;
        }

        if (nonEmptyValues.Count == 1 && nonEmptyValues[0].Contains(RangeSeparator, StringComparison.Ordinal))
        {
            var rangeParts = nonEmptyValues[0].Split(RangeSeparator, StringSplitOptions.None);
            if (rangeParts.Length != 2)
            {
                return DiscoveryErrors.InvalidFilterValue(filterId, "Invalid range filter syntax. Expected 'min..max'.");
            }

            decimal? min = null;
            decimal? max = null;

            if (!string.IsNullOrWhiteSpace(rangeParts[0]))
            {
                if (!decimal.TryParse(rangeParts[0].Trim(), NumberStyles.Number, CultureInfo.InvariantCulture, out var parsedMin))
                {
                    return DiscoveryErrors.InvalidFilterValue(filterId, "Range minimum must be a valid number.");
                }

                min = parsedMin;
            }

            if (!string.IsNullOrWhiteSpace(rangeParts[1]))
            {
                if (!decimal.TryParse(rangeParts[1].Trim(), NumberStyles.Number, CultureInfo.InvariantCulture, out var parsedMax))
                {
                    return DiscoveryErrors.InvalidFilterValue(filterId, "Range maximum must be a valid number.");
                }

                max = parsedMax;
            }

            return new DiscoveryFilterInput(filterId, Min: min, Max: max);
        }

        var splitValues = nonEmptyValues
            .SelectMany(v => v.Split(',', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries))
            .Where(v => !string.IsNullOrWhiteSpace(v))
            .Distinct(StringComparer.OrdinalIgnoreCase)
            .ToList();

        if (splitValues.Count == 0)
        {
            return (DiscoveryFilterInput?)null;
        }

        if (splitValues.Count > MaxFilterValuesCount)
        {
            return DiscoveryErrors.InvalidFilterValue(filterId, $"At most {MaxFilterValuesCount} filter values are allowed per filter.");
        }

        if (splitValues.Any(v => v.Length > MaxFilterValueLength))
        {
            return DiscoveryErrors.InvalidFilterValue(filterId, $"Filter value length must not exceed {MaxFilterValueLength} characters.");
        }

        if (splitValues.Count == 1 && bool.TryParse(splitValues[0], out var boolValue))
        {
            return new DiscoveryFilterInput(filterId, Values: splitValues, BoolValue: boolValue);
        }

        return new DiscoveryFilterInput(filterId, Values: splitValues);
    }
}
