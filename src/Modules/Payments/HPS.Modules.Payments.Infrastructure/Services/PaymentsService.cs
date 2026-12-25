using HPS.BuildingBlocks.Application.Abstractions;
using HPS.BuildingBlocks.Application.Security;
using HPS.BuildingBlocks.Domain.Results;
using HPS.Modules.Payments.Application.Abstractions;
using HPS.Modules.Payments.Application.Contracts;
using HPS.Modules.Payments.Domain.Entities;
using HPS.Modules.Payments.Domain.Enums;
using HPS.Modules.Payments.Domain.Errors;
using HPS.Modules.Payments.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;

namespace HPS.Modules.Payments.Infrastructure.Services;

internal sealed class PaymentsService(
    PaymentsDbContext dbContext,
    ITenantLookupService tenantLookupService,
    ITenantAccessService tenantAccessService,
    ICurrentUserContext currentUserContext,
    IDateTimeProvider dateTimeProvider,
    IPaymentSecretProtector secretProtector) : IPaymentsService
{
    public async Task<Result<PlatformPaymentConfigDto>> GetPlatformConfigAsync(CancellationToken cancellationToken = default)
    {
        var config = await dbContext.PlatformConfigs
            .AsNoTracking()
            .FirstOrDefaultAsync(cancellationToken);

        return Result.Success(ToPlatformConfigDto(config));
    }

    public async Task<Result<PlatformPaymentConfigDto>> UpdatePlatformConfigAsync(
        UpdatePlatformPaymentConfigCommand command,
        CancellationToken cancellationToken = default)
    {
        if (!Enum.TryParse<PaymentGatewayProvider>(command.Provider.Trim(), true, out var provider))
        {
            provider = PaymentGatewayProvider.CardTransfer;
        }

        var config = await dbContext.PlatformConfigs.FirstOrDefaultAsync(cancellationToken);
        if (config is null)
        {
            config = PlatformPaymentConfig.CreateDefault();
            await dbContext.PlatformConfigs.AddAsync(config, cancellationToken);
        }

        config.Update(
            provider,
            command.CommissionPercent,
            command.MerchantId,
            ProtectIfProvided(command.ApiKey),
            ProtectIfProvided(command.SecretKey),
            ProtectIfProvided(command.WebhookSecret),
            command.IsSandboxMode,
            command.DefaultInstructions);

        await dbContext.SaveChangesAsync(cancellationToken);
        return Result.Success(ToPlatformConfigDto(config));
    }

    public async Task<Result<IReadOnlyList<PaymentCardDto>>> GetPlatformCardsAsync(CancellationToken cancellationToken = default)
    {
        var cards = await dbContext.Cards
            .AsNoTracking()
            .Where(c => c.OwnerScope == PaymentOwnerScope.Platform)
            .OrderByDescending(c => c.IsDefault)
            .ThenByDescending(c => c.CreatedAtUtc)
            .Select(c => ToCardDto(c))
            .ToListAsync(cancellationToken);

        return Result.Success<IReadOnlyList<PaymentCardDto>>(cards);
    }

    public async Task<Result<PaymentCardDto>> CreatePlatformCardAsync(
        CreatePlatformCardCommand command,
        CancellationToken cancellationToken = default)
    {
        var existing = await dbContext.Cards
            .Where(c => c.OwnerScope == PaymentOwnerScope.Platform)
            .ToListAsync(cancellationToken);

        var makeDefault = command.IsDefault || existing.Count == 0;
        if (makeDefault)
        {
            foreach (var item in existing)
            {
                item.SetDefault(false);
            }
        }

        var card = PaymentCard.Create(
            PaymentOwnerScope.Platform,
            null,
            command.BankName,
            command.CardHolderName,
            command.CardNumber,
            command.Iban,
            command.Currency,
            makeDefault,
            command.IsActive);

        await dbContext.Cards.AddAsync(card, cancellationToken);
        await dbContext.SaveChangesAsync(cancellationToken);
        return Result.Success(ToCardDto(card));
    }

    public async Task<Result<PaymentCardDto>> UpdatePlatformCardAsync(
        UpdatePlatformCardCommand command,
        CancellationToken cancellationToken = default)
    {
        var card = await dbContext.Cards
            .FirstOrDefaultAsync(c => c.Id == command.CardId && c.OwnerScope == PaymentOwnerScope.Platform, cancellationToken);

        if (card is null)
        {
            return Result.Failure<PaymentCardDto>(PaymentsErrors.CardNotFound);
        }

        card.Update(command.BankName, command.CardHolderName, command.CardNumber, command.Iban, command.Currency, command.IsActive);
        await dbContext.SaveChangesAsync(cancellationToken);
        return Result.Success(ToCardDto(card));
    }

    public async Task<Result> DeletePlatformCardAsync(Guid cardId, CancellationToken cancellationToken = default)
    {
        var card = await dbContext.Cards
            .FirstOrDefaultAsync(c => c.Id == cardId && c.OwnerScope == PaymentOwnerScope.Platform, cancellationToken);

        if (card is null)
        {
            return PaymentsErrors.CardNotFound;
        }

        dbContext.Cards.Remove(card);
        await dbContext.SaveChangesAsync(cancellationToken);
        return Result.Success();
    }

    public async Task<Result> SetDefaultPlatformCardAsync(Guid cardId, CancellationToken cancellationToken = default)
    {
        var cards = await dbContext.Cards
            .Where(c => c.OwnerScope == PaymentOwnerScope.Platform)
            .ToListAsync(cancellationToken);

        var target = cards.FirstOrDefault(c => c.Id == cardId);
        if (target is null)
        {
            return PaymentsErrors.CardNotFound;
        }

        foreach (var item in cards)
        {
            item.SetDefault(item.Id == cardId);
        }

        await dbContext.SaveChangesAsync(cancellationToken);
        return Result.Success();
    }

    public async Task<Result<PaymentTransactionsPageDto>> GetPlatformTransactionsAsync(
        int page,
        int pageSize,
        CancellationToken cancellationToken = default)
    {
        return await QueryTransactionsAsync(null, page, pageSize, cancellationToken);
    }

    public async Task<Result<MerchantPaymentConfigDto>> GetMerchantConfigAsync(
        Guid tenantId,
        CancellationToken cancellationToken = default)
    {
        var access = await EnsureTenantAccessAsync(tenantId, cancellationToken);
        if (access.IsFailure)
        {
            return Result.Failure<MerchantPaymentConfigDto>(access.Error);
        }

        var config = await dbContext.MerchantConfigs
            .AsNoTracking()
            .FirstOrDefaultAsync(c => c.TenantId == tenantId, cancellationToken);

        return Result.Success(ToMerchantConfigDto(tenantId, config));
    }

    public async Task<Result<MerchantPaymentConfigDto>> UpdateMerchantConfigAsync(
        UpdateMerchantPaymentConfigCommand command,
        CancellationToken cancellationToken = default)
    {
        var access = await EnsureTenantAccessAsync(command.TenantId, cancellationToken);
        if (access.IsFailure)
        {
            return Result.Failure<MerchantPaymentConfigDto>(access.Error);
        }

        var config = await dbContext.MerchantConfigs
            .FirstOrDefaultAsync(c => c.TenantId == command.TenantId, cancellationToken);

        if (config is null)
        {
            config = MerchantPaymentConfig.CreateDefault(command.TenantId);
            await dbContext.MerchantConfigs.AddAsync(config, cancellationToken);
        }

        config.Update(
            command.CashOnDeliveryEnabled,
            command.ManualTransferEnabled,
            command.OnlineCardEnabled,
            command.CustomMerchantId,
            ProtectIfProvided(command.CustomApiKey),
            command.PaymentInstructions);

        await dbContext.SaveChangesAsync(cancellationToken);
        return Result.Success(ToMerchantConfigDto(command.TenantId, config));
    }

    public async Task<Result<IReadOnlyList<PaymentCardDto>>> GetMerchantCardsAsync(
        Guid tenantId,
        CancellationToken cancellationToken = default)
    {
        var access = await EnsureTenantAccessAsync(tenantId, cancellationToken);
        if (access.IsFailure)
        {
            return Result.Failure<IReadOnlyList<PaymentCardDto>>(access.Error);
        }

        var cards = await dbContext.Cards
            .AsNoTracking()
            .Where(c => c.OwnerScope == PaymentOwnerScope.Tenant && c.TenantId == tenantId)
            .OrderByDescending(c => c.IsDefault)
            .ThenByDescending(c => c.CreatedAtUtc)
            .Select(c => ToCardDto(c))
            .ToListAsync(cancellationToken);

        return Result.Success<IReadOnlyList<PaymentCardDto>>(cards);
    }

    public async Task<Result<PaymentCardDto>> CreateMerchantCardAsync(
        CreateMerchantCardCommand command,
        CancellationToken cancellationToken = default)
    {
        var access = await EnsureTenantAccessAsync(command.TenantId, cancellationToken);
        if (access.IsFailure)
        {
            return Result.Failure<PaymentCardDto>(access.Error);
        }

        var existing = await dbContext.Cards
            .Where(c => c.OwnerScope == PaymentOwnerScope.Tenant && c.TenantId == command.TenantId)
            .ToListAsync(cancellationToken);

        var makeDefault = command.IsDefault || existing.Count == 0;
        if (makeDefault)
        {
            foreach (var item in existing)
            {
                item.SetDefault(false);
            }
        }

        var card = PaymentCard.Create(
            PaymentOwnerScope.Tenant,
            command.TenantId,
            command.BankName,
            command.CardHolderName,
            command.CardNumber,
            command.Iban,
            command.Currency,
            makeDefault,
            command.IsActive);

        await dbContext.Cards.AddAsync(card, cancellationToken);
        await dbContext.SaveChangesAsync(cancellationToken);
        return Result.Success(ToCardDto(card));
    }

    public async Task<Result<PaymentCardDto>> UpdateMerchantCardAsync(
        UpdateMerchantCardCommand command,
        CancellationToken cancellationToken = default)
    {
        var access = await EnsureTenantAccessAsync(command.TenantId, cancellationToken);
        if (access.IsFailure)
        {
            return Result.Failure<PaymentCardDto>(access.Error);
        }

        var card = await dbContext.Cards
            .FirstOrDefaultAsync(
                c => c.Id == command.CardId && c.OwnerScope == PaymentOwnerScope.Tenant && c.TenantId == command.TenantId,
                cancellationToken);

        if (card is null)
        {
            return Result.Failure<PaymentCardDto>(PaymentsErrors.CardNotFound);
        }

        card.Update(command.BankName, command.CardHolderName, command.CardNumber, command.Iban, command.Currency, command.IsActive);
        await dbContext.SaveChangesAsync(cancellationToken);
        return Result.Success(ToCardDto(card));
    }

    public async Task<Result> DeleteMerchantCardAsync(
        Guid tenantId,
        Guid cardId,
        CancellationToken cancellationToken = default)
    {
        var access = await EnsureTenantAccessAsync(tenantId, cancellationToken);
        if (access.IsFailure)
        {
            return access;
        }

        var card = await dbContext.Cards
            .FirstOrDefaultAsync(
                c => c.Id == cardId && c.OwnerScope == PaymentOwnerScope.Tenant && c.TenantId == tenantId,
                cancellationToken);

        if (card is null)
        {
            return PaymentsErrors.CardNotFound;
        }

        dbContext.Cards.Remove(card);
        await dbContext.SaveChangesAsync(cancellationToken);
        return Result.Success();
    }

    public async Task<Result> SetDefaultMerchantCardAsync(
        Guid tenantId,
        Guid cardId,
        CancellationToken cancellationToken = default)
    {
        var access = await EnsureTenantAccessAsync(tenantId, cancellationToken);
        if (access.IsFailure)
        {
            return access;
        }

        var cards = await dbContext.Cards
            .Where(c => c.OwnerScope == PaymentOwnerScope.Tenant && c.TenantId == tenantId)
            .ToListAsync(cancellationToken);

        if (!cards.Any(c => c.Id == cardId))
        {
            return PaymentsErrors.CardNotFound;
        }

        foreach (var item in cards)
        {
            item.SetDefault(item.Id == cardId);
        }

        await dbContext.SaveChangesAsync(cancellationToken);
        return Result.Success();
    }

    public async Task<Result<PaymentTransactionsPageDto>> GetMerchantTransactionsAsync(
        Guid tenantId,
        int page,
        int pageSize,
        CancellationToken cancellationToken = default)
    {
        var access = await EnsureTenantAccessAsync(tenantId, cancellationToken);
        if (access.IsFailure)
        {
            return Result.Failure<PaymentTransactionsPageDto>(access.Error);
        }

        return await QueryTransactionsAsync(tenantId, page, pageSize, cancellationToken);
    }

    public async Task<Result<PaymentTransactionDto>> MarkMerchantTransactionPaidAsync(
        Guid tenantId,
        Guid transactionId,
        CancellationToken cancellationToken = default)
    {
        var access = await EnsureTenantAccessAsync(tenantId, cancellationToken);
        if (access.IsFailure)
        {
            return Result.Failure<PaymentTransactionDto>(access.Error);
        }

        var tx = await dbContext.Transactions
            .FirstOrDefaultAsync(t => t.Id == transactionId && t.TenantId == tenantId, cancellationToken);

        if (tx is null)
        {
            return Result.Failure<PaymentTransactionDto>(PaymentsErrors.TransactionNotFound);
        }

        tx.MarkPaid(dateTimeProvider.UtcNow);
        await dbContext.SaveChangesAsync(cancellationToken);
        return Result.Success(ToTransactionDto(tx));
    }

    public async Task<Result<StorefrontPaymentOptionsDto>> GetStorefrontOptionsAsync(
        string slug,
        CancellationToken cancellationToken = default)
    {
        var tenant = await tenantLookupService.GetBySlugAsync(slug, cancellationToken);
        if (tenant is null || !tenant.IsActive)
        {
            return Result.Failure<StorefrontPaymentOptionsDto>(PaymentsErrors.StoreNotFound);
        }

        var platformConfig = await dbContext.PlatformConfigs
            .AsNoTracking()
            .FirstOrDefaultAsync(cancellationToken);

        var merchantConfig = await dbContext.MerchantConfigs
            .AsNoTracking()
            .FirstOrDefaultAsync(c => c.TenantId == tenant.Id, cancellationToken);

        var tenantCards = await dbContext.Cards
            .AsNoTracking()
            .Where(c => c.OwnerScope == PaymentOwnerScope.Tenant && c.TenantId == tenant.Id && c.IsActive)
            .OrderByDescending(c => c.IsDefault)
            .ThenByDescending(c => c.CreatedAtUtc)
            .Select(c => new StorefrontPaymentCardDto(c.Id, c.BankName, c.CardHolderName, c.CardNumber, c.Iban, c.Currency))
            .ToListAsync(cancellationToken);

        var cards = tenantCards;
        if (cards.Count == 0)
        {
            cards = await dbContext.Cards
                .AsNoTracking()
                .Where(c => c.OwnerScope == PaymentOwnerScope.Platform && c.IsActive)
                .OrderByDescending(c => c.IsDefault)
                .ThenByDescending(c => c.CreatedAtUtc)
                .Select(c => new StorefrontPaymentCardDto(c.Id, c.BankName, c.CardHolderName, c.CardNumber, c.Iban, c.Currency))
                .ToListAsync(cancellationToken);
        }

        return Result.Success(new StorefrontPaymentOptionsDto(
            merchantConfig?.CashOnDeliveryEnabled ?? true,
            merchantConfig?.ManualTransferEnabled ?? true,
            merchantConfig?.OnlineCardEnabled ?? true,
            (platformConfig?.Provider ?? PaymentGatewayProvider.CardTransfer).ToString(),
            merchantConfig?.PaymentInstructions ?? platformConfig?.DefaultInstructions,
            cards));
    }

    public async Task<Result<PaymentTransactionDto>> RecordStorefrontPaymentAsync(
        RecordStorefrontPaymentCommand command,
        CancellationToken cancellationToken = default)
    {
        if (command.GrossAmount <= 0m)
        {
            return Result.Failure<PaymentTransactionDto>(PaymentsErrors.InvalidAmount);
        }

        if (string.IsNullOrWhiteSpace(command.OrderNumber))
        {
            return Result.Failure<PaymentTransactionDto>(PaymentsErrors.InvalidOrderNumber);
        }

        var tenant = await tenantLookupService.GetBySlugAsync(command.Slug, cancellationToken);
        if (tenant is null || !tenant.IsActive)
        {
            return Result.Failure<PaymentTransactionDto>(PaymentsErrors.StoreNotFound);
        }

        var existing = await dbContext.Transactions
            .AsNoTracking()
            .FirstOrDefaultAsync(t => t.OrderId == command.OrderId, cancellationToken);

        if (existing is not null)
        {
            return Result.Success(ToTransactionDto(existing));
        }

        var platformConfig = await dbContext.PlatformConfigs
            .AsNoTracking()
            .FirstOrDefaultAsync(cancellationToken);

        var provider = platformConfig?.Provider ?? PaymentGatewayProvider.CardTransfer;
        var commissionPercent = platformConfig?.CommissionPercent ?? 0m;
        var platformFee = Math.Round(command.GrossAmount * (commissionPercent / 100m), 2);
        var merchantNet = Math.Max(0m, command.GrossAmount - platformFee);

        PaymentCard? card = null;
        if (command.CardId.HasValue)
        {
            card = await dbContext.Cards
                .AsNoTracking()
                .FirstOrDefaultAsync(
                    c => c.Id == command.CardId.Value &&
                         c.IsActive &&
                         (c.TenantId == tenant.Id || c.OwnerScope == PaymentOwnerScope.Platform),
                    cancellationToken);

            if (card is null)
            {
                return Result.Failure<PaymentTransactionDto>(PaymentsErrors.CardNotFound);
            }
        }

        card ??= await dbContext.Cards
            .AsNoTracking()
            .Where(c => c.OwnerScope == PaymentOwnerScope.Tenant && c.TenantId == tenant.Id && c.IsActive)
            .OrderByDescending(c => c.IsDefault)
            .FirstOrDefaultAsync(cancellationToken);

        card ??= await dbContext.Cards
            .AsNoTracking()
            .Where(c => c.OwnerScope == PaymentOwnerScope.Platform && c.IsActive)
            .OrderByDescending(c => c.IsDefault)
            .FirstOrDefaultAsync(cancellationToken);

        var transaction = PaymentTransaction.Create(
            tenant.Id,
            command.OrderId,
            command.OrderNumber,
            provider,
            command.PaymentMethod,
            command.GrossAmount,
            platformFee,
            merchantNet,
            command.Currency,
            card?.Id,
            card?.BankName,
            card?.CardNumber,
            card?.CardHolderName,
            PaymentTransactionStatus.Pending,
            null);

        await dbContext.Transactions.AddAsync(transaction, cancellationToken);
        await dbContext.SaveChangesAsync(cancellationToken);
        return Result.Success(ToTransactionDto(transaction));
    }

    private async Task<Result<PaymentTransactionsPageDto>> QueryTransactionsAsync(
        Guid? tenantId,
        int page,
        int pageSize,
        CancellationToken cancellationToken)
    {
        var safePage = Math.Max(1, page);
        var safePageSize = Math.Clamp(pageSize <= 0 ? 20 : pageSize, 1, 100);

        var query = dbContext.Transactions.AsNoTracking();
        if (tenantId.HasValue)
        {
            query = query.Where(t => t.TenantId == tenantId.Value);
        }

        var groupedStats = await query
            .GroupBy(t => t.Status)
            .Select(g => new
            {
                Status = g.Key,
                Count = g.Count(),
                GrossAmount = g.Sum(x => x.GrossAmount),
                PlatformFeeAmount = g.Sum(x => x.PlatformFeeAmount),
                MerchantNetAmount = g.Sum(x => x.MerchantNetAmount)
            })
            .ToListAsync(cancellationToken);

        var totalCount = groupedStats.Sum(x => x.Count);
        var paidCount = groupedStats.FirstOrDefault(x => x.Status == PaymentTransactionStatus.Paid)?.Count ?? 0;
        var pendingCount = groupedStats.FirstOrDefault(x => x.Status == PaymentTransactionStatus.Pending)?.Count ?? 0;
        var currency = totalCount > 0
            ? await query.Select(t => t.Currency).FirstOrDefaultAsync(cancellationToken) ?? "AZN"
            : "AZN";

        var summary = new PaymentSummaryDto(
            Math.Round(groupedStats.Sum(x => x.GrossAmount), 2),
            Math.Round(groupedStats.Sum(x => x.PlatformFeeAmount), 2),
            Math.Round(groupedStats.Sum(x => x.MerchantNetAmount), 2),
            totalCount,
            paidCount,
            pendingCount,
            currency);

        var items = await query
            .OrderByDescending(t => t.CreatedAtUtc)
            .Skip((safePage - 1) * safePageSize)
            .Take(safePageSize)
            .Select(t => ToTransactionDto(t))
            .ToListAsync(cancellationToken);

        return Result.Success(new PaymentTransactionsPageDto(items, totalCount, safePage, safePageSize, summary));
    }

    private async Task<Result> EnsureTenantAccessAsync(Guid tenantId, CancellationToken cancellationToken)
    {
        if (currentUserContext.IsSuperAdmin)
        {
            return Result.Success();
        }

        if (!currentUserContext.UserId.HasValue)
        {
            return PaymentsErrors.AccessDenied;
        }

        var decision = await tenantAccessService.CheckAccessAsync(
            tenantId,
            currentUserContext.UserId.Value,
            TenantPermissions.PaymentsManage,
            cancellationToken);

        if (!decision.TenantExists)
        {
            return PaymentsErrors.TenantNotFound;
        }

        return decision.HasAccess ? Result.Success() : PaymentsErrors.AccessDenied;
    }

    private string? ProtectIfProvided(string? value)
    {
        if (string.IsNullOrWhiteSpace(value) || value.Contains('•'))
        {
            return null;
        }

        return secretProtector.Protect(value);
    }

    private PlatformPaymentConfigDto ToPlatformConfigDto(PlatformPaymentConfig? config) =>
        new(
            (config?.Provider ?? PaymentGatewayProvider.CardTransfer).ToString(),
            config?.CommissionPercent ?? 0m,
            config?.MerchantId,
            !string.IsNullOrWhiteSpace(config?.ApiKey),
            !string.IsNullOrWhiteSpace(config?.SecretKey),
            !string.IsNullOrWhiteSpace(config?.WebhookSecret),
            config?.IsSandboxMode ?? true,
            config?.DefaultInstructions,
            config?.UpdatedAtUtc ?? config?.CreatedAtUtc,
            secretProtector.Mask(config?.ApiKey),
            secretProtector.Mask(config?.SecretKey),
            secretProtector.Mask(config?.WebhookSecret));

    private MerchantPaymentConfigDto ToMerchantConfigDto(Guid tenantId, MerchantPaymentConfig? config) =>
        new(
            tenantId,
            config?.CashOnDeliveryEnabled ?? true,
            config?.ManualTransferEnabled ?? true,
            config?.OnlineCardEnabled ?? true,
            config?.CustomMerchantId,
            !string.IsNullOrWhiteSpace(config?.CustomApiKey),
            config?.PaymentInstructions,
            config?.UpdatedAtUtc ?? config?.CreatedAtUtc,
            secretProtector.Mask(config?.CustomApiKey));

    private static PaymentCardDto ToCardDto(PaymentCard card) =>
        new(
            card.Id,
            card.OwnerScope.ToString(),
            card.TenantId,
            card.BankName,
            card.CardHolderName,
            card.CardNumber,
            card.Last4,
            card.Iban,
            card.Currency,
            card.IsDefault,
            card.IsActive,
            card.CreatedAtUtc);

    private static PaymentTransactionDto ToTransactionDto(PaymentTransaction tx) =>
        new(
            tx.Id,
            tx.TenantId,
            tx.OrderId,
            tx.OrderNumber,
            tx.Provider.ToString(),
            tx.PaymentMethod,
            tx.GrossAmount,
            tx.PlatformFeeAmount,
            tx.MerchantNetAmount,
            tx.Currency,
            tx.DestinationCardId,
            tx.DestinationBankName,
            tx.DestinationCardNumber,
            tx.DestinationCardHolder,
            tx.Status.ToString(),
            tx.PaidAtUtc,
            tx.CreatedAtUtc);
}
