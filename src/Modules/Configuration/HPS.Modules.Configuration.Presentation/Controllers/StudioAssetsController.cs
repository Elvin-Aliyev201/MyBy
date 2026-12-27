using HPS.BuildingBlocks.Application.Messaging;
using HPS.BuildingBlocks.Presentation.Common;
using HPS.Modules.Configuration.Application.Contracts;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;

namespace HPS.Modules.Configuration.Presentation.Controllers;

[ApiController]
[Authorize]
[Route(BaseRoute)]
public sealed class StudioAssetsController(ISender sender) : ApiControllerBase(sender)
{
    private const string BaseRoute = "api/v1/studio/assets";

    [HttpGet("fonts")]
    [ProducesResponseType(typeof(IReadOnlyList<FontCatalogItem>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetFonts(
        [FromQuery] string? search,
        [FromQuery] string? category,
        [FromQuery] bool? azerbaijaniOnly,
        [FromQuery] bool? cyrillicOnly,
        CancellationToken cancellationToken)
    {
        var query = new GetFontCatalogQuery(search, category, azerbaijaniOnly, cyrillicOnly);
        var result = await Sender.SendAsync(query, cancellationToken);
        return ToActionResult(result, Ok);
    }

    [HttpGet("icons")]
    [ProducesResponseType(typeof(IReadOnlyList<IconCatalogItem>), StatusCodes.Status200OK)]
    public async Task<IActionResult> SearchIcons(
        [FromQuery] string? search,
        [FromQuery] string? prefix,
        [FromQuery] int? limit,
        CancellationToken cancellationToken)
    {
        var query = new SearchIconsQuery(search, prefix, limit);
        var result = await Sender.SendAsync(query, cancellationToken);
        return ToActionResult(result, Ok);
    }

    [HttpGet("stock-photos")]
    [ProducesResponseType(typeof(IReadOnlyList<StockPhotoItem>), StatusCodes.Status200OK)]
    public async Task<IActionResult> SearchStockPhotos(
        [FromQuery] string? search,
        [FromQuery] string? category,
        [FromQuery] int? page,
        CancellationToken cancellationToken)
    {
        var query = new SearchStockPhotosQuery(search, category, page);
        var result = await Sender.SendAsync(query, cancellationToken);
        return ToActionResult(result, Ok);
    }

    [HttpGet("lottie")]
    [ProducesResponseType(typeof(IReadOnlyList<LottieCatalogItem>), StatusCodes.Status200OK)]
    public async Task<IActionResult> SearchLottieAnimations(
        [FromQuery] string? search,
        [FromQuery] string? category,
        CancellationToken cancellationToken)
    {
        var query = new SearchLottieAnimationsQuery(search, category);
        var result = await Sender.SendAsync(query, cancellationToken);
        return ToActionResult(result, Ok);
    }

    [HttpGet("stock-videos")]
    [ProducesResponseType(typeof(IReadOnlyList<StockVideoItem>), StatusCodes.Status200OK)]
    public async Task<IActionResult> SearchStockVideos(
        [FromQuery] string? search,
        [FromQuery] string? category,
        CancellationToken cancellationToken)
    {
        var query = new SearchStockVideosQuery(search, category);
        var result = await Sender.SendAsync(query, cancellationToken);
        return ToActionResult(result, Ok);
    }

    [HttpGet("dividers")]
    [ProducesResponseType(typeof(IReadOnlyList<DividerCatalogItem>), StatusCodes.Status200OK)]
    public async Task<IActionResult> SearchDividers(
        [FromQuery] string? search,
        [FromQuery] string? category,
        CancellationToken cancellationToken)
    {
        var query = new SearchDividersQuery(search, category);
        var result = await Sender.SendAsync(query, cancellationToken);
        return ToActionResult(result, Ok);
    }
}
