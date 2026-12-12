using HPS.BuildingBlocks.Application.Messaging;
using HPS.BuildingBlocks.Domain.Results;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;

namespace HPS.Modules.Catalog.Presentation.Common;

public abstract class CatalogApiControllerBase(ISender sender) : ControllerBase
{
    private const string ErrorCodeExtensionKey = "errorCode";
    private const string ErrorsExtensionKey = "errors";

    protected ISender Sender { get; } = sender;

    protected IActionResult ToActionResult(Result result, Func<IActionResult> onSuccess) =>
        result.IsSuccess ? onSuccess() : HandleFailure(result);

    protected IActionResult ToActionResult<TResponse>(
        Result<TResponse> result,
        Func<TResponse, IActionResult> onSuccess) =>
        result.IsSuccess ? onSuccess(result.Value) : HandleFailure(result);

    protected IActionResult HandleFailure(Result result)
    {
        if (result.IsSuccess)
        {
            throw new InvalidOperationException("Cannot handle failure for a successful result.");
        }

        var (statusCode, title) = MapError(result.Error.Type);

        var problemDetails = ProblemDetailsFactory?.CreateProblemDetails(
            HttpContext,
            statusCode: statusCode,
            title: title,
            detail: result.Error.Description,
            instance: HttpContext?.Request.Path)
            ?? new ProblemDetails
            {
                Status = statusCode,
                Title = title,
                Detail = result.Error.Description,
                Instance = HttpContext?.Request.Path
            };

        problemDetails.Extensions[ErrorCodeExtensionKey] = result.Error.Code;

        if (result.Error.Type == ErrorType.Validation)
        {
            problemDetails.Extensions[ErrorsExtensionKey] = result.Errors
                .Select(e => new ErrorDetail(e.Code, e.Description))
                .ToArray();
        }

        return new ObjectResult(problemDetails)
        {
            StatusCode = statusCode
        };
    }

    private static (int StatusCode, string Title) MapError(ErrorType errorType) =>
        errorType switch
        {
            ErrorType.Validation => (StatusCodes.Status400BadRequest, "Validation Error"),
            ErrorType.Unauthorized => (StatusCodes.Status401Unauthorized, "Unauthorized"),
            ErrorType.Forbidden => (StatusCodes.Status403Forbidden, "Forbidden"),
            ErrorType.NotFound => (StatusCodes.Status404NotFound, "Not Found"),
            ErrorType.Conflict => (StatusCodes.Status409Conflict, "Conflict"),
            _ => (StatusCodes.Status500InternalServerError, "Internal Server Error")
        };

    private sealed record ErrorDetail(string Code, string Description);
}
