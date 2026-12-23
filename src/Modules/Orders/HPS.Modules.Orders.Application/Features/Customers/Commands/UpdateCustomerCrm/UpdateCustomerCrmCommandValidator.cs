using System.Text.Encodings.Web;
using System.Text.Json;
using FluentValidation;
using HPS.Modules.Orders.Application.Contracts;
using HPS.Modules.Orders.Application.Features.Common;

namespace HPS.Modules.Orders.Application.Features.Customers.Commands.UpdateCustomerCrm;

public sealed class UpdateCustomerCrmCommandValidator : AbstractValidator<UpdateCustomerCrmCommand>
{
    private const int MaxTagsJsonLength = 1000;

    private static readonly JsonSerializerOptions CrmTagsJsonOptions = new()
    {
        Encoder = JavaScriptEncoder.UnsafeRelaxedJsonEscaping
    };

    public UpdateCustomerCrmCommandValidator()
    {
        RuleFor(x => x.TenantId)
            .NotEmpty();

        RuleFor(x => x.CustomerId)
            .NotEmpty();

        RuleFor(x => x.Tags)
            .NotNull()
            .Must(tags => tags.Count <= OrdersApplicationConstants.CustomerCrmMaxTags)
            .WithMessage($"A customer can have at most {OrdersApplicationConstants.CustomerCrmMaxTags} tags.")
            .Must(HaveSerializedLengthWithinLimit)
            .WithMessage($"Serialized tags length must not exceed {MaxTagsJsonLength} characters.");

        RuleForEach(x => x.Tags)
            .MaximumLength(OrdersApplicationConstants.CustomerCrmTagMaxLength)
            .When(x => x.Tags is not null);

        RuleFor(x => x.AdminNotes)
            .MaximumLength(OrdersApplicationConstants.CustomerAdminNotesMaxLength)
            .When(x => x.AdminNotes is not null);
    }

    private static bool HaveSerializedLengthWithinLimit(IReadOnlyList<string>? tags)
    {
        if (tags is null)
        {
            return true;
        }

        var cleanedTags = tags
            .Where(t => !string.IsNullOrWhiteSpace(t))
            .Select(t => t.Trim())
            .Where(t => t.Length <= OrdersApplicationConstants.CustomerCrmTagMaxLength)
            .Distinct(StringComparer.OrdinalIgnoreCase)
            .Take(OrdersApplicationConstants.CustomerCrmMaxTags)
            .ToArray();

        return JsonSerializer.Serialize(cleanedTags, CrmTagsJsonOptions).Length <= MaxTagsJsonLength;
    }
}
