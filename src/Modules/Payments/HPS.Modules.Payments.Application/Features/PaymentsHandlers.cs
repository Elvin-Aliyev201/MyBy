using FluentValidation;
using HPS.BuildingBlocks.Application.Messaging;
using HPS.BuildingBlocks.Domain.Results;
using HPS.Modules.Payments.Application.Abstractions;
using HPS.Modules.Payments.Application.Contracts;
using HPS.Modules.Payments.Domain.Entities;

namespace HPS.Modules.Payments.Application.Features;

internal sealed class GetPlatformPaymentConfigQueryHandler(IPaymentsService service)
    : IQueryHandler<GetPlatformPaymentConfigQuery, PlatformPaymentConfigDto>
{
    public Task<Result<PlatformPaymentConfigDto>> HandleAsync(GetPlatformPaymentConfigQuery request, CancellationToken ct) =>
        service.GetPlatformConfigAsync(ct);
}

internal sealed class UpdatePlatformPaymentConfigCommandHandler(IPaymentsService service)
    : ICommandHandler<UpdatePlatformPaymentConfigCommand, PlatformPaymentConfigDto>
{
    public Task<Result<PlatformPaymentConfigDto>> HandleAsync(UpdatePlatformPaymentConfigCommand request, CancellationToken ct) =>
        service.UpdatePlatformConfigAsync(request, ct);
}

internal sealed class UpdatePlatformPaymentConfigCommandValidator : AbstractValidator<UpdatePlatformPaymentConfigCommand>
{
    public UpdatePlatformPaymentConfigCommandValidator()
    {
        RuleFor(x => x.Provider).NotEmpty();
        RuleFor(x => x.CommissionPercent).InclusiveBetween(0m, 100m);
        RuleFor(x => x.DefaultInstructions).MaximumLength(1000);
    }
}

internal sealed class GetPlatformCardsQueryHandler(IPaymentsService service)
    : IQueryHandler<GetPlatformCardsQuery, IReadOnlyList<PaymentCardDto>>
{
    public Task<Result<IReadOnlyList<PaymentCardDto>>> HandleAsync(GetPlatformCardsQuery request, CancellationToken ct) =>
        service.GetPlatformCardsAsync(ct);
}

internal sealed class CreatePlatformCardCommandHandler(IPaymentsService service)
    : ICommandHandler<CreatePlatformCardCommand, PaymentCardDto>
{
    public Task<Result<PaymentCardDto>> HandleAsync(CreatePlatformCardCommand request, CancellationToken ct) =>
        service.CreatePlatformCardAsync(request, ct);
}

internal sealed class CreatePlatformCardCommandValidator : AbstractValidator<CreatePlatformCardCommand>
{
    public CreatePlatformCardCommandValidator()
    {
        RuleFor(x => x.BankName).NotEmpty().MaximumLength(120);
        RuleFor(x => x.CardHolderName).NotEmpty().MaximumLength(150);
        RuleFor(x => x.CardNumber)
            .NotEmpty()
            .Must(v =>
            {
                var d = PaymentCard.ExtractDigits(v);
                return d.Length is >= 12 and <= 19;
            })
            .WithMessage("Card number must contain between 12 and 19 digits.");
        RuleFor(x => x.Currency).NotEmpty().MaximumLength(10);
    }
}

internal sealed class UpdatePlatformCardCommandHandler(IPaymentsService service)
    : ICommandHandler<UpdatePlatformCardCommand, PaymentCardDto>
{
    public Task<Result<PaymentCardDto>> HandleAsync(UpdatePlatformCardCommand request, CancellationToken ct) =>
        service.UpdatePlatformCardAsync(request, ct);
}

internal sealed class UpdatePlatformCardCommandValidator : AbstractValidator<UpdatePlatformCardCommand>
{
    public UpdatePlatformCardCommandValidator()
    {
        RuleFor(x => x.CardId).NotEmpty();
        RuleFor(x => x.BankName).NotEmpty().MaximumLength(120);
        RuleFor(x => x.CardHolderName).NotEmpty().MaximumLength(150);
        RuleFor(x => x.CardNumber)
            .NotEmpty()
            .Must(v =>
            {
                var d = PaymentCard.ExtractDigits(v);
                return d.Length is >= 12 and <= 19;
            })
            .WithMessage("Card number must contain between 12 and 19 digits.");
        RuleFor(x => x.Currency).NotEmpty().MaximumLength(10);
    }
}

internal sealed class DeletePlatformCardCommandHandler(IPaymentsService service)
    : ICommandHandler<DeletePlatformCardCommand>
{
    public Task<Result> HandleAsync(DeletePlatformCardCommand request, CancellationToken ct) =>
        service.DeletePlatformCardAsync(request.CardId, ct);
}

internal sealed class SetDefaultPlatformCardCommandHandler(IPaymentsService service)
    : ICommandHandler<SetDefaultPlatformCardCommand>
{
    public Task<Result> HandleAsync(SetDefaultPlatformCardCommand request, CancellationToken ct) =>
        service.SetDefaultPlatformCardAsync(request.CardId, ct);
}

internal sealed class GetPlatformTransactionsQueryHandler(IPaymentsService service)
    : IQueryHandler<GetPlatformTransactionsQuery, PaymentTransactionsPageDto>
{
    public Task<Result<PaymentTransactionsPageDto>> HandleAsync(GetPlatformTransactionsQuery request, CancellationToken ct) =>
        service.GetPlatformTransactionsAsync(request.Page, request.PageSize, ct);
}

internal sealed class GetMerchantPaymentConfigQueryHandler(IPaymentsService service)
    : IQueryHandler<GetMerchantPaymentConfigQuery, MerchantPaymentConfigDto>
{
    public Task<Result<MerchantPaymentConfigDto>> HandleAsync(GetMerchantPaymentConfigQuery request, CancellationToken ct) =>
        service.GetMerchantConfigAsync(request.TenantId, ct);
}

internal sealed class UpdateMerchantPaymentConfigCommandHandler(IPaymentsService service)
    : ICommandHandler<UpdateMerchantPaymentConfigCommand, MerchantPaymentConfigDto>
{
    public Task<Result<MerchantPaymentConfigDto>> HandleAsync(UpdateMerchantPaymentConfigCommand request, CancellationToken ct) =>
        service.UpdateMerchantConfigAsync(request, ct);
}

internal sealed class GetMerchantCardsQueryHandler(IPaymentsService service)
    : IQueryHandler<GetMerchantCardsQuery, IReadOnlyList<PaymentCardDto>>
{
    public Task<Result<IReadOnlyList<PaymentCardDto>>> HandleAsync(GetMerchantCardsQuery request, CancellationToken ct) =>
        service.GetMerchantCardsAsync(request.TenantId, ct);
}

internal sealed class CreateMerchantCardCommandHandler(IPaymentsService service)
    : ICommandHandler<CreateMerchantCardCommand, PaymentCardDto>
{
    public Task<Result<PaymentCardDto>> HandleAsync(CreateMerchantCardCommand request, CancellationToken ct) =>
        service.CreateMerchantCardAsync(request, ct);
}

internal sealed class CreateMerchantCardCommandValidator : AbstractValidator<CreateMerchantCardCommand>
{
    public CreateMerchantCardCommandValidator()
    {
        RuleFor(x => x.TenantId).NotEmpty();
        RuleFor(x => x.BankName).NotEmpty().MaximumLength(120);
        RuleFor(x => x.CardHolderName).NotEmpty().MaximumLength(150);
        RuleFor(x => x.CardNumber)
            .NotEmpty()
            .Must(v =>
            {
                var d = PaymentCard.ExtractDigits(v);
                return d.Length is >= 12 and <= 19;
            })
            .WithMessage("Card number must contain between 12 and 19 digits.");
        RuleFor(x => x.Currency).NotEmpty().MaximumLength(10);
    }
}

internal sealed class UpdateMerchantCardCommandHandler(IPaymentsService service)
    : ICommandHandler<UpdateMerchantCardCommand, PaymentCardDto>
{
    public Task<Result<PaymentCardDto>> HandleAsync(UpdateMerchantCardCommand request, CancellationToken ct) =>
        service.UpdateMerchantCardAsync(request, ct);
}

internal sealed class UpdateMerchantCardCommandValidator : AbstractValidator<UpdateMerchantCardCommand>
{
    public UpdateMerchantCardCommandValidator()
    {
        RuleFor(x => x.TenantId).NotEmpty();
        RuleFor(x => x.CardId).NotEmpty();
        RuleFor(x => x.BankName).NotEmpty().MaximumLength(120);
        RuleFor(x => x.CardHolderName).NotEmpty().MaximumLength(150);
        RuleFor(x => x.CardNumber)
            .NotEmpty()
            .Must(v =>
            {
                var d = PaymentCard.ExtractDigits(v);
                return d.Length is >= 12 and <= 19;
            })
            .WithMessage("Card number must contain between 12 and 19 digits.");
        RuleFor(x => x.Currency).NotEmpty().MaximumLength(10);
    }
}

internal sealed class DeleteMerchantCardCommandHandler(IPaymentsService service)
    : ICommandHandler<DeleteMerchantCardCommand>
{
    public Task<Result> HandleAsync(DeleteMerchantCardCommand request, CancellationToken ct) =>
        service.DeleteMerchantCardAsync(request.TenantId, request.CardId, ct);
}

internal sealed class SetDefaultMerchantCardCommandHandler(IPaymentsService service)
    : ICommandHandler<SetDefaultMerchantCardCommand>
{
    public Task<Result> HandleAsync(SetDefaultMerchantCardCommand request, CancellationToken ct) =>
        service.SetDefaultMerchantCardAsync(request.TenantId, request.CardId, ct);
}

internal sealed class GetMerchantTransactionsQueryHandler(IPaymentsService service)
    : IQueryHandler<GetMerchantTransactionsQuery, PaymentTransactionsPageDto>
{
    public Task<Result<PaymentTransactionsPageDto>> HandleAsync(GetMerchantTransactionsQuery request, CancellationToken ct) =>
        service.GetMerchantTransactionsAsync(request.TenantId, request.Page, request.PageSize, ct);
}

internal sealed class MarkMerchantTransactionPaidCommandHandler(IPaymentsService service)
    : ICommandHandler<MarkMerchantTransactionPaidCommand, PaymentTransactionDto>
{
    public Task<Result<PaymentTransactionDto>> HandleAsync(MarkMerchantTransactionPaidCommand request, CancellationToken ct) =>
        service.MarkMerchantTransactionPaidAsync(request.TenantId, request.TransactionId, ct);
}

internal sealed class GetStorefrontPaymentOptionsQueryHandler(IPaymentsService service)
    : IQueryHandler<GetStorefrontPaymentOptionsQuery, StorefrontPaymentOptionsDto>
{
    public Task<Result<StorefrontPaymentOptionsDto>> HandleAsync(GetStorefrontPaymentOptionsQuery request, CancellationToken ct) =>
        service.GetStorefrontOptionsAsync(request.Slug, ct);
}

internal sealed class RecordStorefrontPaymentCommandHandler(IPaymentsService service)
    : ICommandHandler<RecordStorefrontPaymentCommand, PaymentTransactionDto>
{
    public Task<Result<PaymentTransactionDto>> HandleAsync(RecordStorefrontPaymentCommand request, CancellationToken ct) =>
        service.RecordStorefrontPaymentAsync(request, ct);
}

internal sealed class RecordStorefrontPaymentCommandValidator : AbstractValidator<RecordStorefrontPaymentCommand>
{
    public RecordStorefrontPaymentCommandValidator()
    {
        RuleFor(x => x.Slug).NotEmpty();
        RuleFor(x => x.OrderId).NotEmpty();
        RuleFor(x => x.OrderNumber).NotEmpty().MaximumLength(64);
        RuleFor(x => x.GrossAmount).GreaterThan(0m);
        RuleFor(x => x.Currency).NotEmpty().MaximumLength(10);
    }
}
