namespace HPS.Modules.Catalog.Presentation.Requests;

public sealed record SubmitProductReviewRequest(
    string AuthorName,
    int Rating,
    string? Title,
    string Comment);

public sealed record SetProductReviewApprovalRequest(bool IsApproved);
