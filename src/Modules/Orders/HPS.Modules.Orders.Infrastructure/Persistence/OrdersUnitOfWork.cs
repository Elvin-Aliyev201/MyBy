using HPS.BuildingBlocks.Infrastructure.Persistence;
using HPS.Modules.Orders.Application.Abstractions;

namespace HPS.Modules.Orders.Infrastructure.Persistence;

internal sealed class OrdersUnitOfWork(OrdersDbContext dbContext)
    : EfUnitOfWork<OrdersDbContext>(dbContext), IOrdersUnitOfWork;
