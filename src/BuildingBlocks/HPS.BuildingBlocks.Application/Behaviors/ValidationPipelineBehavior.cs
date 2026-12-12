using System.Linq.Expressions;
using System.Reflection;
using FluentValidation;
using HPS.BuildingBlocks.Application.Messaging;
using HPS.BuildingBlocks.Domain.Results;

namespace HPS.BuildingBlocks.Application.Behaviors;

public sealed class ValidationPipelineBehavior<TRequest, TResponse>(
    IEnumerable<IValidator<TRequest>> validators)
    : IPipelineBehavior<TRequest, TResponse>
    where TRequest : notnull
{
    private static readonly Func<IReadOnlyList<Error>, TResponse> FailureFactory = CreateFailureFactory();

    public async Task<TResponse> HandleAsync(
        TRequest request,
        RequestHandlerDelegate<TResponse> next,
        CancellationToken cancellationToken)
    {
        var context = new ValidationContext<TRequest>(request);
        List<Error>? errors = null;

        foreach (var validator in validators)
        {
            var validationResult = await validator.ValidateAsync(context, cancellationToken);
            foreach (var failure in validationResult.Errors)
            {
                if (failure is null)
                {
                    continue;
                }

                errors ??= [];
                var error = Error.Validation(
                    string.IsNullOrWhiteSpace(failure.ErrorCode) ? failure.PropertyName : failure.ErrorCode,
                    failure.ErrorMessage);

                if (!errors.Contains(error))
                {
                    errors.Add(error);
                }
            }
        }

        if (errors is null || errors.Count == 0)
        {
            return await next();
        }

        return FailureFactory(errors);
    }

    private static Func<IReadOnlyList<Error>, TResponse> CreateFailureFactory()
    {
        var responseType = typeof(TResponse);

        if (responseType == typeof(Result))
        {
            return static errors => (TResponse)(object)Result.Failure(errors);
        }

        if (responseType.IsGenericType && responseType.GetGenericTypeDefinition() == typeof(Result<>))
        {
            var valueType = responseType.GetGenericArguments()[0];
            var failureMethod = typeof(Result)
                .GetMethods(BindingFlags.Public | BindingFlags.Static)
                .Single(m =>
                    m.Name == nameof(Result.Failure) &&
                    m.IsGenericMethodDefinition &&
                    m.GetParameters() is [{ ParameterType: var paramType }] &&
                    paramType == typeof(IReadOnlyList<Error>))
                .MakeGenericMethod(valueType);

            var errorsParam = Expression.Parameter(typeof(IReadOnlyList<Error>), "errors");
            var call = Expression.Call(failureMethod, errorsParam);
            return Expression.Lambda<Func<IReadOnlyList<Error>, TResponse>>(call, errorsParam).Compile();
        }

        return static _ => throw new InvalidOperationException(
            $"Unsupported pipeline response type '{typeof(TResponse).FullName}' for validation.");
    }
}
