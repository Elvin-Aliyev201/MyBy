using HPS.BuildingBlocks.Application.Abstractions;
using HPS.BuildingBlocks.Infrastructure.DependencyInjection;
using HPS.BuildingBlocks.Infrastructure.Persistence;
using HPS.Modules.Identity.Application.Abstractions;
using HPS.Modules.Identity.Infrastructure.Constants;
using HPS.Modules.Identity.Infrastructure.Context;
using HPS.Modules.Identity.Infrastructure.Persistence;
using HPS.Modules.Identity.Infrastructure.Persistence.Repositories;
using HPS.Modules.Identity.Infrastructure.Security;
using HPS.Modules.Identity.Infrastructure.Services;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;

namespace HPS.Modules.Identity.Infrastructure.DependencyInjection;

public static class IdentityInfrastructureExtensions
{
    private const string DefaultConnectionName = "DefaultConnection";

    public static IServiceCollection AddIdentityInfrastructure(
        this IServiceCollection services,
        IConfiguration configuration)
    {
        ArgumentNullException.ThrowIfNull(configuration);

        services.AddBuildingBlocksInfrastructure();
        services.AddHttpContextAccessor();

        services.AddOptions<JwtOptions>()
            .BindConfiguration(JwtOptions.SectionName)
            .ValidateDataAnnotations()
            .ValidateOnStart();

        var connectionString = configuration.GetConnectionString(DefaultConnectionName)
            ?? throw new InvalidOperationException($"Connection string '{DefaultConnectionName}' is not configured.");

        services.AddDbContext<IdentityDbContext>((sp, options) =>
        {
            var auditableInterceptor = sp.GetRequiredService<AuditableEntityInterceptor>();
            options.UseSqlServer(
                    connectionString,
                    sql => sql.MigrationsHistoryTable(IdentitySchemas.MigrationsHistoryTable, IdentitySchemas.Schema))
                .AddInterceptors(auditableInterceptor);
        });

        services.AddScoped<IUserRepository, UserRepository>();
        services.AddScoped<IRefreshTokenRepository, RefreshTokenRepository>();
        services.AddScoped<IIdentityUnitOfWork, IdentityUnitOfWork>();

        services.AddSingleton<IPasswordHasher, PasswordHasher>();
        services.AddSingleton<IJwtTokenGenerator, JwtTokenGenerator>();

        services.AddScoped<ICurrentUserContext, HttpCurrentUserContext>();
        services.AddScoped<IUserDirectoryService, UserDirectoryService>();

        return services;
    }
}
