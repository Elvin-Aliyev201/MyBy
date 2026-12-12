# HPS — Configurable Commerce Platform (.NET 10 Modular Monolith)

This document defines the mandatory architectural rules, coding standards, authentication boundaries, and modular roadmap for the HPS backend in `c:\Users\user\Desktop\MYBY`.

---

## 1. Architecture Rules

- **Architecture Style:** Modular Monolith targeting `net10.0` with Microsoft SQL Server (`Microsoft.EntityFrameworkCore.SqlServer`).
- **Solution Format:** `HPS.slnx` (modern XML solution format) with projects organized into `/BuildingBlocks/`, `/Modules/<ModuleName>/`, and `/Api/`.
- **Clean Architecture Per Module:** Every business module is split into four projects:
  1. `HPS.Modules.<Module>.Domain`: Entities, Value Objects, Enums, Domain Events, and Domain Errors. Depends only on `HPS.BuildingBlocks.Domain`.
  2. `HPS.Modules.<Module>.Application`: Commands, Queries, Handlers, FluentValidation Validators, DTOs, and Abstractions/Interfaces. Depends on `<Module>.Domain` and `HPS.BuildingBlocks.Application`.
  3. `HPS.Modules.<Module>.Infrastructure`: EF Core `DbContext` (module-scoped schema), Repositories, Unit of Work, External Services, and DI registration (`Add<Module>Infrastructure`). Depends on `<Module>.Application` and `HPS.BuildingBlocks.Infrastructure`.
  4. `HPS.Modules.<Module>.Presentation`: ASP.NET Core `ControllerBase` API Controllers using `ISender`. Depends ONLY on `<Module>.Application` and `<FrameworkReference Include="Microsoft.AspNetCore.App" />` (never references `Infrastructure`).
- **Composition Root (`HPS.Api`):** Wires `BuildingBlocks.Application`, `BuildingBlocks.Infrastructure`, module `Infrastructure` + `Presentation` projects, ASP.NET Core Controllers, OpenAPI, JWT Bearer Authentication, and Middlewares (`GlobalExceptionMiddleware`, `CorrelationIdMiddleware`, `RequestLoggingMiddleware`, `TenantResolutionMiddleware`).
- **In-House CQRS + Validation Pipeline:**
  - Use `ISender`, `ICommand`, `ICommand<TResponse>`, `IQuery<TResponse>`, `ICommandHandler<TCommand>`, `ICommandHandler<TCommand, TResponse>`, `IQueryHandler<TQuery, TResponse>`, and `IPipelineBehavior<TRequest, TResponse>`.
  - No MediatR dependency; `Sender` resolves handlers and pipeline behaviors from `IServiceProvider`.
  - `ValidationPipelineBehavior<TRequest, TResponse>` executes all registered `IValidator<TRequest>` instances and short-circuits with `Result` / `Result<T>` validation errors.
- **Persistence Pattern:** Repository (`IRepository<TEntity>`) + Unit of Work (`IUnitOfWork`) backed by EF Core (`EfRepository<TEntity, TContext>`, `EfUnitOfWork<TContext>`) and `AuditableEntityInterceptor`.
- **Zero Vertical Hardcoding:** Business logic and engine code must remain 100% vertical-agnostic. Never branch on specific storefront verticals (e.g., `"electronics"`, `"fashion"`).

---

## 2. Coding Standards

- **Senior C# Style:** Target 15+ year senior engineering quality:
  - Mark concrete implementations `sealed` unless designed for inheritance.
  - Propagate `CancellationToken` through every async boundary.
  - Eliminate magic strings; centralize error codes, claim names, route constants, and schema names.
  - Use `AsNoTracking()` on all read-only EF Core queries.
  - Return `Result` / `Result<T>` for expected domain and application failures instead of throwing exceptions for control flow.
- **ZERO COMMENTS POLICY:** Do NOT write ANY `//`, `/* */`, or `///` comments in ANY `.cs` file. All C# code must be 100% self-documenting through clear naming, cohesive types, and small methods.
- **NO UNIT TESTS (PoC Step 1):** Do NOT create test projects or unit test files in Step 1.
- **Central Package Management:** Manage all NuGet package versions exclusively in `Directory.Packages.props` and shared MSBuild settings in `Directory.Build.props`.

---

## 3. Auth & OAuth Boundary Rules

- **Step 1 Authentication:** Implements JWT Bearer Access Tokens + rotating hashed Refresh Tokens via `/api/v1/auth/*` (`register`, `login`, `refresh`, `logout`, `me`).
- **OAuth Boundaries (Future-Ready):**
  - `AuthProvider` (`Local`, `Google`, `Microsoft`), `ExternalLogin` entity, and `IExternalAuthProvider` abstraction establish clean, non-invasive extension seams for future OAuth/SSO providers without shipping live OAuth flows in Step 1.
  - `ICurrentUserContext` and `ITenantContext` decouple modules from HTTP/JWT claim parsing details.

---

## 4. 5-Step Modular Roadmap

1. **Step 1 — Foundation & Identity:** Solution (`HPS.slnx`), `BuildingBlocks` (`Domain`, `Application`, `Infrastructure`), `HPS.Api` host/middlewares, and `Identity` module (JWT + OAuth boundaries).
2. **Step 2 — Tenancy & Configuration Engine:** Multi-tenant `Tenant` management, `StoreConfigVersion` lifecycle (`DRAFT`, `VALIDATED`, `PUBLISHED`, `ARCHIVED`), declarative JSON Schema, and deterministic Validation Engine (`VAL-*` rules).
3. **Step 3 — Catalog & Dynamic Attributes:** Hierarchical `Category`, `Product`, `ProductAttributeDefinition`, and typed `ProductAttributeValue` storage.
4. **Step 4 — Discovery Engine:** Storefront `LayoutSlot`, custom-named & custom-placed `FilterConfig` and `SearchConfig` execution engine.
5. **Step 5 — Cart & Orders:** Session-based `Cart`/`CartItem` and immutable snapshot `Order`/`OrderItem` checkout pipeline.

---

## 5. Git Branching & Swarm Merge Workflow

- **`main`:** Stable release branch (always builds cleanly with 0 errors and 0 warnings).
- **`development`:** Active integration branch for ongoing PoC development.
- **Feature Branches:** Every new module or feature (Step 2+) must be developed on a dedicated branch created from `development` (e.g., `feature/tenancy-config-engine`, `feature/catalog-attributes`, `feature/discovery-engine`, `feature/cart-orders`).
- **Dedicated Merge Agent (`git-integrator`):** At the end of every Swarm feature cycle, `git-integrator` verifies `dotnet build HPS.slnx --no-incremental` (0 errors, 0 warnings) and zero comments in `src/**/*.cs`, merges the feature branch cleanly into `development` using `git merge --no-ff` (preserving feature history and safely resolving any conflicts), and pushes `development` to `origin`.
- **Commit Convention:** Use Conventional Commits (`feat(scope): ...`, `fix(scope): ...`, `refactor(scope): ...`, `chore: ...`, `docs: ...`).

