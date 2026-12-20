using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace HPS.Modules.Ai.Infrastructure.Persistence.Migrations
{
    public partial class AddAiModule : Migration
    {
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.EnsureSchema(
                name: "ai");

            migrationBuilder.CreateTable(
                name: "AiBuildSessions",
                schema: "ai",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    TenantId = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    CreatedByUserId = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    Title = table.Column<string>(type: "nvarchar(200)", maxLength: 200, nullable: false),
                    Status = table.Column<string>(type: "nvarchar(32)", maxLength: 32, nullable: false),
                    LatestPlanJson = table.Column<string>(type: "nvarchar(max)", nullable: true),
                    LatestCatalogBlueprintJson = table.Column<string>(type: "nvarchar(max)", nullable: true),
                    LatestDiffSummaryJson = table.Column<string>(type: "nvarchar(max)", nullable: true),
                    AppliedConfigVersionId = table.Column<Guid>(type: "uniqueidentifier", nullable: true),
                    CreatedAtUtc = table.Column<DateTime>(type: "datetime2", nullable: false),
                    UpdatedAtUtc = table.Column<DateTime>(type: "datetime2", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_AiBuildSessions", x => x.Id);
                });

            migrationBuilder.CreateTable(
                name: "AiBuildMessages",
                schema: "ai",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    SessionId = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    Role = table.Column<string>(type: "nvarchar(32)", maxLength: 32, nullable: false),
                    Content = table.Column<string>(type: "nvarchar(max)", nullable: false),
                    Status = table.Column<string>(type: "nvarchar(32)", maxLength: 32, nullable: true),
                    ValidationErrorsJson = table.Column<string>(type: "nvarchar(max)", nullable: true),
                    TokensUsed = table.Column<int>(type: "int", nullable: true),
                    LatencyMs = table.Column<int>(type: "int", nullable: true),
                    CreatedAtUtc = table.Column<DateTime>(type: "datetime2", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_AiBuildMessages", x => x.Id);
                    table.ForeignKey(
                        name: "FK_AiBuildMessages_AiBuildSessions_SessionId",
                        column: x => x.SessionId,
                        principalSchema: "ai",
                        principalTable: "AiBuildSessions",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "AiExecutionRuns",
                schema: "ai",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    SessionId = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    TenantId = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    Mode = table.Column<string>(type: "nvarchar(32)", maxLength: 32, nullable: false),
                    Status = table.Column<string>(type: "nvarchar(32)", maxLength: 32, nullable: false),
                    RepairAttempts = table.Column<int>(type: "int", nullable: false),
                    AppliedConfigVersionId = table.Column<Guid>(type: "uniqueidentifier", nullable: true),
                    CreatedCategoriesCount = table.Column<int>(type: "int", nullable: false),
                    CreatedBrandsCount = table.Column<int>(type: "int", nullable: false),
                    CreatedProductsCount = table.Column<int>(type: "int", nullable: false),
                    CreatedAtUtc = table.Column<DateTime>(type: "datetime2", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_AiExecutionRuns", x => x.Id);
                    table.ForeignKey(
                        name: "FK_AiExecutionRuns_AiBuildSessions_SessionId",
                        column: x => x.SessionId,
                        principalSchema: "ai",
                        principalTable: "AiBuildSessions",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateIndex(
                name: "IX_AiBuildMessages_SessionId_CreatedAtUtc",
                schema: "ai",
                table: "AiBuildMessages",
                columns: new[] { "SessionId", "CreatedAtUtc" });

            migrationBuilder.CreateIndex(
                name: "IX_AiBuildSessions_TenantId_CreatedAtUtc",
                schema: "ai",
                table: "AiBuildSessions",
                columns: new[] { "TenantId", "CreatedAtUtc" });

            migrationBuilder.CreateIndex(
                name: "IX_AiExecutionRuns_SessionId_CreatedAtUtc",
                schema: "ai",
                table: "AiExecutionRuns",
                columns: new[] { "SessionId", "CreatedAtUtc" });

            migrationBuilder.CreateIndex(
                name: "IX_AiExecutionRuns_TenantId_CreatedAtUtc",
                schema: "ai",
                table: "AiExecutionRuns",
                columns: new[] { "TenantId", "CreatedAtUtc" });
        }

        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "AiBuildMessages",
                schema: "ai");

            migrationBuilder.DropTable(
                name: "AiExecutionRuns",
                schema: "ai");

            migrationBuilder.DropTable(
                name: "AiBuildSessions",
                schema: "ai");
        }
    }
}
