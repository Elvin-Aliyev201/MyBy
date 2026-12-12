using System.Collections.Concurrent;
using HPS.BuildingBlocks.Domain.Results;
using Microsoft.Extensions.DependencyInjection;

namespace HPS.BuildingBlocks.Application.Messaging;

internal sealed class Sender(IServiceProvider serviceProvider) : ISender
{
    private static readonly ConcurrentDictionary<Type, CommandHandlerBase> CommandHandlers = new();
    private static readonly ConcurrentDictionary<Type, object> CommandWithResponseHandlers = new();
    private static readonly ConcurrentDictionary<Type, object> QueryHandlers = new();

    public Task<Result> SendAsync(ICommand command, CancellationToken cancellationToken = default)
    {
        ArgumentNullException.ThrowIfNull(command);

        var wrapper = CommandHandlers.GetOrAdd(
            command.GetType(),
            static commandType => (CommandHandlerBase)Activator.CreateInstance(
                typeof(CommandHandlerWrapper<>).MakeGenericType(commandType))!);

        return wrapper.HandleAsync(command, serviceProvider, cancellationToken);
    }

    public Task<Result<TResponse>> SendAsync<TResponse>(
        ICommand<TResponse> command,
        CancellationToken cancellationToken = default)
    {
        ArgumentNullException.ThrowIfNull(command);

        var wrapper = (CommandHandlerBase<TResponse>)CommandWithResponseHandlers.GetOrAdd(
            command.GetType(),
            static commandType => Activator.CreateInstance(
                typeof(CommandHandlerWrapper<,>).MakeGenericType(commandType, typeof(TResponse)))!);

        return wrapper.HandleAsync(command, serviceProvider, cancellationToken);
    }

    public Task<Result<TResponse>> SendAsync<TResponse>(
        IQuery<TResponse> query,
        CancellationToken cancellationToken = default)
    {
        ArgumentNullException.ThrowIfNull(query);

        var wrapper = (QueryHandlerBase<TResponse>)QueryHandlers.GetOrAdd(
            query.GetType(),
            static queryType => Activator.CreateInstance(
                typeof(QueryHandlerWrapper<,>).MakeGenericType(queryType, typeof(TResponse)))!);

        return wrapper.HandleAsync(query, serviceProvider, cancellationToken);
    }

    private static Task<TResult> ExecutePipelineAsync<TRequest, TResult>(
        TRequest request,
        IServiceProvider sp,
        Func<Task<TResult>> handlerCallback,
        CancellationToken cancellationToken)
        where TRequest : notnull
    {
        var behaviors = sp.GetServices<IPipelineBehavior<TRequest, TResult>>().Reverse();
        RequestHandlerDelegate<TResult> next = () => handlerCallback();

        foreach (var behavior in behaviors)
        {
            var currentNext = next;
            next = () => behavior.HandleAsync(request, currentNext, cancellationToken);
        }

        return next();
    }

    private abstract class CommandHandlerBase
    {
        public abstract Task<Result> HandleAsync(
            ICommand command,
            IServiceProvider sp,
            CancellationToken cancellationToken);
    }

    private sealed class CommandHandlerWrapper<TCommand> : CommandHandlerBase
        where TCommand : ICommand
    {
        public override Task<Result> HandleAsync(
            ICommand command,
            IServiceProvider sp,
            CancellationToken cancellationToken)
        {
            var typedCommand = (TCommand)command;
            var handler = sp.GetRequiredService<ICommandHandler<TCommand>>();

            return ExecutePipelineAsync(
                typedCommand,
                sp,
                () => handler.HandleAsync(typedCommand, cancellationToken),
                cancellationToken);
        }
    }

    private abstract class CommandHandlerBase<TResponse>
    {
        public abstract Task<Result<TResponse>> HandleAsync(
            ICommand<TResponse> command,
            IServiceProvider sp,
            CancellationToken cancellationToken);
    }

    private sealed class CommandHandlerWrapper<TCommand, TResponse> : CommandHandlerBase<TResponse>
        where TCommand : ICommand<TResponse>
    {
        public override Task<Result<TResponse>> HandleAsync(
            ICommand<TResponse> command,
            IServiceProvider sp,
            CancellationToken cancellationToken)
        {
            var typedCommand = (TCommand)command;
            var handler = sp.GetRequiredService<ICommandHandler<TCommand, TResponse>>();

            return ExecutePipelineAsync(
                typedCommand,
                sp,
                () => handler.HandleAsync(typedCommand, cancellationToken),
                cancellationToken);
        }
    }

    private abstract class QueryHandlerBase<TResponse>
    {
        public abstract Task<Result<TResponse>> HandleAsync(
            IQuery<TResponse> query,
            IServiceProvider sp,
            CancellationToken cancellationToken);
    }

    private sealed class QueryHandlerWrapper<TQuery, TResponse> : QueryHandlerBase<TResponse>
        where TQuery : IQuery<TResponse>
    {
        public override Task<Result<TResponse>> HandleAsync(
            IQuery<TResponse> query,
            IServiceProvider sp,
            CancellationToken cancellationToken)
        {
            var typedQuery = (TQuery)query;
            var handler = sp.GetRequiredService<IQueryHandler<TQuery, TResponse>>();

            return ExecutePipelineAsync(
                typedQuery,
                sp,
                () => handler.HandleAsync(typedQuery, cancellationToken),
                cancellationToken);
        }
    }
}
