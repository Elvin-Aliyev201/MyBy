using HPS.Api.Extensions;
using HPS.Api.Middlewares;
using HPS.BuildingBlocks.Application.DependencyInjection;
using HPS.BuildingBlocks.Infrastructure.DependencyInjection;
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
using Scalar.AspNetCore;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddBuildingBlocksApplication();
builder.Services.AddBuildingBlocksInfrastructure();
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
builder.Services.AddJwtAuthentication();
builder.Services.AddProblemDetails();
builder.Services.AddOpenApi();
builder.Services.AddControllers()
    .AddIdentityPresentation()
    .AddConfigurationPresentation()
    .AddCatalogPresentation()
    .AddDiscoveryPresentation()
    .AddOrdersPresentation();

var app = builder.Build();

app.UseMiddleware<GlobalExceptionMiddleware>();
app.UseMiddleware<CorrelationIdMiddleware>();
app.UseMiddleware<RequestLoggingMiddleware>();

if (app.Environment.IsDevelopment())
{
    app.MapOpenApi();
    app.MapScalarApiReference();
}

app.UseAuthentication();
app.UseMiddleware<TenantResolutionMiddleware>();
app.UseAuthorization();

app.MapControllers();

app.Run();
