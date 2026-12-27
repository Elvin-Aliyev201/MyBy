using System.IO.Compression;
using System.Net;
using System.Security.Claims;
using System.Threading.RateLimiting;
using HPS.Api.Extensions;
using HPS.Api.Health;
using HPS.Api.Middlewares;
using HPS.Api.Services;
using HPS.BuildingBlocks.Application.Caching;
using HPS.BuildingBlocks.Application.DependencyInjection;
using HPS.BuildingBlocks.Infrastructure.DependencyInjection;
using HPS.Modules.Ai.Application.DependencyInjection;
using HPS.Modules.Ai.Infrastructure.DependencyInjection;
using HPS.Modules.Ai.Presentation.DependencyInjection;
using HPS.Modules.Analytics.Application.DependencyInjection;
using HPS.Modules.Analytics.Infrastructure.DependencyInjection;
using HPS.Modules.Analytics.Presentation.DependencyInjection;
using HPS.Modules.Catalog.Application.DependencyInjection;
using HPS.Modules.Catalog.Infrastructure.DependencyInjection;
using HPS.Modules.Catalog.Presentation.DependencyInjection;
using HPS.Modules.Configuration.Application.DependencyInjection;
using HPS.Modules.Configuration.Infrastructure.DependencyInjection;
using HPS.Modules.Configuration.Presentation.DependencyInjection;
using HPS.Modules.Discovery.Application.DependencyInjection;
using HPS.Modules.Discovery.Infrastructure.DependencyInjection;
using HPS.Modules.Discovery.Presentation.DependencyInjection;
using HPS.Modules.Identity.Application.DependencyInjection;
using HPS.Modules.Identity.Infrastructure.DependencyInjection;
using HPS.Modules.Identity.Presentation.DependencyInjection;
using HPS.Modules.Orders.Application.DependencyInjection;
using HPS.Modules.Orders.Infrastructure.DependencyInjection;
using HPS.Modules.Orders.Presentation.DependencyInjection;
using HPS.Modules.Payments.Application.DependencyInjection;
using HPS.Modules.Payments.Infrastructure.DependencyInjection;
using HPS.Modules.Payments.Presentation.DependencyInjection;
using HPS.Modules.PlatformAdmin.Application.DependencyInjection;
using HPS.Modules.PlatformAdmin.Infrastructure.DependencyInjection;
using HPS.Modules.PlatformAdmin.Presentation.DependencyInjection;
using Microsoft.AspNetCore.Diagnostics.HealthChecks;
using Microsoft.AspNetCore.HttpOverrides;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.ResponseCompression;
using Microsoft.Extensions.FileProviders;
using Scalar.AspNetCore;

const string DefaultCorsPolicy = "DefaultCors";
const string ApiRateLimitPolicy = "api";
const string SensitiveRateLimitPolicy = "sensitive";
const string HealthEndpointPath = "/health";
const string HealthLiveEndpointPath = "/health/live";
const string HealthReadyEndpointPath = "/health/ready";
const string HealthCacheEndpointPath = "/health/cache";
const string ReadyHealthTag = "ready";
const string UploadsRequestPath = "/uploads";
const string DefaultRetryAfterSeconds = "60";
const string SubjectClaimType = "sub";

DotEnvLoader.Load();

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddBuildingBlocksApplication();
builder.Services.AddBuildingBlocksInfrastructure(builder.Configuration);
builder.Services.AddIdentityApplication();
builder.Services.AddIdentityInfrastructure(builder.Configuration);
builder.Services.AddConfigurationApplication();
builder.Services.AddConfigurationInfrastructure(builder.Configuration);
builder.Services.AddCatalogApplication();
builder.Services.AddCatalogInfrastructure(builder.Configuration);
builder.Services.AddDiscoveryApplication();
builder.Services.AddDiscoveryInfrastructure();
builder.Services.AddOrdersApplication();
builder.Services.AddOrdersInfrastructure(builder.Configuration);
builder.Services.AddPaymentsApplication();
builder.Services.AddPaymentsInfrastructure(builder.Configuration);
builder.Services.AddAnalyticsApplication();
builder.Services.AddAnalyticsInfrastructure();
builder.Services.AddAiApplication();
builder.Services.AddAiInfrastructure(builder.Configuration);
builder.Services.AddPlatformAdminApplication();
builder.Services.AddPlatformAdminInfrastructure(builder.Configuration);
builder.Services.AddJwtAuthentication();
builder.Services.AddProblemDetails();
builder.Services.AddResponseCompression(options =>
{
    options.EnableForHttps = true;
    options.Providers.Add<BrotliCompressionProvider>();
    options.Providers.Add<GzipCompressionProvider>();
});
builder.Services.Configure<BrotliCompressionProviderOptions>(options =>
{
    options.Level = CompressionLevel.Fastest;
});
builder.Services.Configure<GzipCompressionProviderOptions>(options =>
{
    options.Level = CompressionLevel.Fastest;
});
builder.Services.AddHealthChecks()
    .AddCheck<SqlServerHealthCheck>("sqlserver", tags: [ReadyHealthTag])
    .AddCheck<CacheHealthCheck>("cache", tags: [ReadyHealthTag]);
builder.Services.AddSingleton<LocalMediaStorageService>();
builder.Services.AddSingleton<PilotTelemetryService>();

var allowedOrigins = builder.Configuration.GetSection("Cors:AllowedOrigins").Get<string[]>() ?? [];
builder.Services.AddCors(options =>
{
    options.AddPolicy(DefaultCorsPolicy, policy =>
    {
        if (allowedOrigins.Length > 0)
        {
            policy.WithOrigins(allowedOrigins)
                .AllowAnyHeader()
                .AllowAnyMethod()
                .AllowCredentials();
        }
    });
});

builder.Services.AddRateLimiter(options =>
{
    options.RejectionStatusCode = StatusCodes.Status429TooManyRequests;

    options.OnRejected = async (context, cancellationToken) =>
    {
        context.HttpContext.Response.StatusCode = StatusCodes.Status429TooManyRequests;
        if (context.Lease.TryGetMetadata(MetadataName.RetryAfter, out var retryAfter))
        {
            context.HttpContext.Response.Headers.RetryAfter =
                Math.Max(1, (int)Math.Ceiling(retryAfter.TotalSeconds)).ToString();
        }
        else
        {
            context.HttpContext.Response.Headers.RetryAfter = DefaultRetryAfterSeconds;
        }

        await context.HttpContext.Response.WriteAsJsonAsync(
            new ProblemDetails
            {
                Status = StatusCodes.Status429TooManyRequests,
                Title = "Too Many Requests",
                Detail = "Rate limit exceeded. Please try again later.",
                Instance = context.HttpContext.Request.Path
            },
            options: null,
            contentType: "application/problem+json",
            cancellationToken: cancellationToken);
    };

    options.GlobalLimiter = PartitionedRateLimiter.Create<HttpContext, string>(httpContext =>
        RateLimitPartition.GetFixedWindowLimiter(
            partitionKey: ResolveRateLimitPartitionKey(httpContext),
            factory: _ => new FixedWindowRateLimiterOptions
            {
                PermitLimit = 300,
                Window = TimeSpan.FromMinutes(1),
                QueueLimit = 0
            }));

    options.AddPolicy(ApiRateLimitPolicy, httpContext =>
        RateLimitPartition.GetFixedWindowLimiter(
            partitionKey: ResolveRateLimitPartitionKey(httpContext),
            factory: _ => new FixedWindowRateLimiterOptions
            {
                PermitLimit = 300,
                Window = TimeSpan.FromMinutes(1),
                QueueLimit = 0
            }));

    options.AddPolicy(SensitiveRateLimitPolicy, httpContext =>
        RateLimitPartition.GetFixedWindowLimiter(
            partitionKey: ResolveRateLimitPartitionKey(httpContext),
            factory: _ => new FixedWindowRateLimiterOptions
            {
                PermitLimit = 60,
                Window = TimeSpan.FromMinutes(1),
                QueueLimit = 0
            }));
});

builder.Services.AddHpsOpenApi();
builder.Services.AddControllers()
    .AddIdentityPresentation()
    .AddConfigurationPresentation()
    .AddCatalogPresentation()
    .AddDiscoveryPresentation()
    .AddOrdersPresentation()
    .AddPaymentsPresentation()
    .AddAnalyticsPresentation()
    .AddAiPresentation()
    .AddPlatformAdminPresentation();

var app = builder.Build();

var uploadsRoot = LocalMediaStorageService.ResolveUploadsRoot(app.Environment);
Directory.CreateDirectory(uploadsRoot);

var forwardedHeadersOptions = new ForwardedHeadersOptions
{
    ForwardedHeaders = ForwardedHeaders.XForwardedFor | ForwardedHeaders.XForwardedProto,
    ForwardLimit = 1
};
var configuredProxies = builder.Configuration.GetSection("ForwardedHeaders:KnownProxies").Get<string[]>();
if (configuredProxies is not null)
{
    foreach (var proxyIp in configuredProxies)
    {
        if (IPAddress.TryParse(proxyIp, out var ipAddress))
        {
            forwardedHeadersOptions.KnownProxies.Add(ipAddress);
        }
    }
}

app.UseMiddleware<GlobalExceptionMiddleware>();
app.UseForwardedHeaders(forwardedHeadersOptions);
if (!app.Environment.IsDevelopment())
{
    app.UseHsts();
}
app.UseMiddleware<SecurityHeadersMiddleware>();
app.UseResponseCompression();
app.UseMiddleware<CorrelationIdMiddleware>();
app.UseMiddleware<RequestLoggingMiddleware>();
app.UseStaticFiles(new StaticFileOptions
{
    FileProvider = new PhysicalFileProvider(uploadsRoot),
    RequestPath = UploadsRequestPath
});

app.UseCors(DefaultCorsPolicy);
app.UseAuthentication();
app.UseRateLimiter();
app.UseAuthorization();
app.UseMiddleware<IdempotencyMiddleware>();

if (app.Environment.IsDevelopment())
{
    app.MapOpenApi();
    app.UseSwaggerUI(options =>
    {
        options.SwaggerEndpoint("/openapi/v1.json", "HPS API v1");
        options.RoutePrefix = "swagger";
    });
    app.MapScalarApiReference();
}

app.MapControllers();
app.MapHealthChecks(HealthEndpointPath).AllowAnonymous();
app.MapHealthChecks(HealthLiveEndpointPath, new HealthCheckOptions { Predicate = _ => false }).AllowAnonymous();
app.MapHealthChecks(HealthReadyEndpointPath, new HealthCheckOptions
{
    Predicate = check => check.Tags.Contains(ReadyHealthTag)
}).AllowAnonymous();
app.MapGet(HealthCacheEndpointPath, (ICacheService cache) => Results.Ok(new { provider = cache.ProviderName })).AllowAnonymous();

app.Run();

static string ResolveRateLimitPartitionKey(HttpContext httpContext)
{
    if (httpContext.User.Identity?.IsAuthenticated == true)
    {
        var userId = httpContext.User.FindFirstValue(SubjectClaimType)
            ?? httpContext.User.FindFirstValue(ClaimTypes.NameIdentifier);
        if (!string.IsNullOrWhiteSpace(userId))
        {
            return $"user:{userId}";
        }
    }

    return $"ip:{httpContext.Connection.RemoteIpAddress?.ToString() ?? "unknown"}";
}
