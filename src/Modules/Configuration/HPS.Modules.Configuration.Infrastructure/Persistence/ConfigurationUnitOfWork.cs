using HPS.BuildingBlocks.Infrastructure.Persistence;
using HPS.Modules.Configuration.Application.Abstractions;

namespace HPS.Modules.Configuration.Infrastructure.Persistence;

internal sealed class ConfigurationUnitOfWork(ConfigurationDbContext dbContext)
    : EfUnitOfWork<ConfigurationDbContext>(dbContext), IConfigurationUnitOfWork;
