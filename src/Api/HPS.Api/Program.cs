using HPS.Api.Extensions;
using HPS.Api.Middlewares;
using HPS.BuildingBlocks.Application.DependencyInjection;
using HPS.BuildingBlocks.Infrastructure.DependencyInjection;
using HPS.Modules.Identity.Application.DependencyInjection;
using HPS.Modules.Identity.Infrastructure.DependencyInjection;
using HPS.Modules.Identity.Presentation.DependencyInjection;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddBuildingBlocksApplication();
builder.Services.AddBuildingBlocksInfrastructure();
builder.Services.AddIdentityApplication();
builder.Services.AddIdentityInfrastructure(builder.Configuration);
builder.Services.AddJwtAuthentication();
builder.Services.AddProblemDetails();
builder.Services.AddOpenApi();
builder.Services.AddControllers().AddIdentityPresentation();

var app = builder.Build();

app.UseMiddleware<GlobalExceptionMiddleware>();
app.UseMiddleware<CorrelationIdMiddleware>();
app.UseMiddleware<RequestLoggingMiddleware>();

if (app.Environment.IsDevelopment())
{
    app.MapOpenApi();
}

app.UseAuthentication();
app.UseMiddleware<TenantResolutionMiddleware>();
app.UseAuthorization();

app.MapControllers();

app.Run();
