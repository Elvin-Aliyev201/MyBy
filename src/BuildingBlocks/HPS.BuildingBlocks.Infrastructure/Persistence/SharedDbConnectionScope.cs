using System.Data;
using System.Data.Common;
using HPS.BuildingBlocks.Application.Data;
using Microsoft.Data.SqlClient;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;

namespace HPS.BuildingBlocks.Infrastructure.Persistence;

public sealed class SharedDbConnectionScope : ISharedTransactionCoordinator, IAsyncDisposable, IDisposable
{
    private const string DefaultConnectionName = "DefaultConnection";

    private readonly string _connectionString;
    private readonly List<DbContext> _enlistedContexts = [];
    private SqlConnection? _connection;
    private DbTransaction? _currentTransaction;

    public SharedDbConnectionScope(IConfiguration configuration)
    {
        ArgumentNullException.ThrowIfNull(configuration);
        _connectionString = configuration.GetConnectionString(DefaultConnectionName)
            ?? throw new InvalidOperationException($"Connection string '{DefaultConnectionName}' is not configured.");
    }

    public DbConnection Connection => _connection ??= new SqlConnection(_connectionString);

    public void Enlist(DbContext context)
    {
        ArgumentNullException.ThrowIfNull(context);

        if (!_enlistedContexts.Contains(context))
        {
            _enlistedContexts.Add(context);
        }

        if (_currentTransaction is not null && context.Database.CurrentTransaction is null)
        {
            context.Database.UseTransaction(_currentTransaction);
        }
    }

    public async Task<ISharedTransaction> BeginTransactionAsync(CancellationToken cancellationToken = default)
    {
        if (_currentTransaction is not null)
        {
            throw new InvalidOperationException("A shared database transaction is already active in this scope.");
        }

        var conn = Connection;
        if (conn.State != ConnectionState.Open)
        {
            await conn.OpenAsync(cancellationToken);
        }

        _currentTransaction = await conn.BeginTransactionAsync(cancellationToken);

        foreach (var context in _enlistedContexts)
        {
            if (context.Database.CurrentTransaction is null)
            {
                await context.Database.UseTransactionAsync(_currentTransaction, cancellationToken);
            }
        }

        return new SharedTransactionHandle(this, _currentTransaction);
    }

    private async Task DetachAndClearTransactionAsync()
    {
        if (_currentTransaction is null)
        {
            return;
        }

        foreach (var context in _enlistedContexts)
        {
            try
            {
                if (context.Database.CurrentTransaction is not null)
                {
                    await context.Database.UseTransactionAsync(null);
                }
            }
            catch (ObjectDisposedException)
            {
            }
        }

        if (_currentTransaction is not null)
        {
            await _currentTransaction.DisposeAsync();
            _currentTransaction = null;
        }
    }

    public async ValueTask DisposeAsync()
    {
        await DetachAndClearTransactionAsync();
        _enlistedContexts.Clear();

        if (_connection is not null)
        {
            await _connection.DisposeAsync();
            _connection = null;
        }
    }

    public void Dispose()
    {
        _enlistedContexts.Clear();
        _currentTransaction?.Dispose();
        _currentTransaction = null;
        _connection?.Dispose();
        _connection = null;
    }

    private sealed class SharedTransactionHandle(
        SharedDbConnectionScope owner,
        DbTransaction transaction) : ISharedTransaction
    {
        private bool _completed;
        private bool _disposed;

        public async Task CommitAsync(CancellationToken cancellationToken = default)
        {
            ObjectDisposedException.ThrowIf(_disposed, this);

            if (_completed)
            {
                return;
            }

            await transaction.CommitAsync(cancellationToken);
            _completed = true;
            await owner.DetachAndClearTransactionAsync();
        }

        public async Task RollbackAsync(CancellationToken cancellationToken = default)
        {
            if (_disposed || _completed)
            {
                return;
            }

            try
            {
                await transaction.RollbackAsync(cancellationToken);
            }
            finally
            {
                _completed = true;
                await owner.DetachAndClearTransactionAsync();
            }
        }

        public async ValueTask DisposeAsync()
        {
            if (_disposed)
            {
                return;
            }

            try
            {
                if (!_completed)
                {
                    await transaction.RollbackAsync();
                    _completed = true;
                }
            }
            finally
            {
                _disposed = true;
                await owner.DetachAndClearTransactionAsync();
            }
        }
    }
}
