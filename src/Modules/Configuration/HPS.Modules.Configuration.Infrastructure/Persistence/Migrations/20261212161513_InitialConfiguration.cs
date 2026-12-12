using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

#pragma warning disable CA1814

namespace HPS.Modules.Configuration.Infrastructure.Persistence.Migrations
{
    public partial class InitialConfiguration : Migration
    {
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.EnsureSchema(
                name: "config");

            migrationBuilder.CreateTable(
                name: "LayoutSlots",
                schema: "config",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    SlotKey = table.Column<string>(type: "nvarchar(48)", maxLength: 48, nullable: false),
                    DisplayName = table.Column<string>(type: "nvarchar(80)", maxLength: 80, nullable: false),
                    AllowedWidgetTypesJson = table.Column<string>(type: "nvarchar(512)", nullable: false),
                    MaxWidgets = table.Column<int>(type: "int", nullable: false),
                    LayoutOrientation = table.Column<string>(type: "nvarchar(24)", maxLength: 24, nullable: false),
                    ResponsiveBehavior = table.Column<string>(type: "nvarchar(80)", maxLength: 80, nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_LayoutSlots", x => x.Id);
                });

            migrationBuilder.CreateTable(
                name: "Tenants",
                schema: "config",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    OwnerUserId = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    Slug = table.Column<string>(type: "nvarchar(64)", maxLength: 64, nullable: false),
                    NormalizedSlug = table.Column<string>(type: "nvarchar(64)", maxLength: 64, nullable: false),
                    Name = table.Column<string>(type: "nvarchar(120)", maxLength: 120, nullable: false),
                    Status = table.Column<string>(type: "nvarchar(32)", maxLength: 32, nullable: false),
                    ActiveConfigVersionId = table.Column<Guid>(type: "uniqueidentifier", nullable: true),
                    CreatedAtUtc = table.Column<DateTime>(type: "datetime2", nullable: false),
                    UpdatedAtUtc = table.Column<DateTime>(type: "datetime2", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Tenants", x => x.Id);
                });

            migrationBuilder.CreateTable(
                name: "StoreConfigVersions",
                schema: "config",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    TenantId = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    VersionNumber = table.Column<int>(type: "int", nullable: false),
                    Status = table.Column<string>(type: "nvarchar(32)", maxLength: 32, nullable: false),
                    ConfigJson = table.Column<string>(type: "nvarchar(max)", nullable: false),
                    ValidationErrorsJson = table.Column<string>(type: "nvarchar(max)", nullable: true),
                    PublishedAtUtc = table.Column<DateTime>(type: "datetime2", nullable: true),
                    CreatedAtUtc = table.Column<DateTime>(type: "datetime2", nullable: false),
                    UpdatedAtUtc = table.Column<DateTime>(type: "datetime2", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_StoreConfigVersions", x => x.Id);
                    table.ForeignKey(
                        name: "FK_StoreConfigVersions_Tenants_TenantId",
                        column: x => x.TenantId,
                        principalSchema: "config",
                        principalTable: "Tenants",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.InsertData(
                schema: "config",
                table: "LayoutSlots",
                columns: new[] { "Id", "AllowedWidgetTypesJson", "DisplayName", "LayoutOrientation", "MaxWidgets", "ResponsiveBehavior", "SlotKey" },
                values: new object[,]
                {
                    { new Guid("11111111-1111-1111-1111-000000000001"), "[\"search\",\"dropdown\"]", "Header", "horizontal", 2, "Sticky top bar", "header" },
                    { new Guid("11111111-1111-1111-1111-000000000002"), "[\"search\",\"dropdown\",\"pill_select\",\"color_swatch\",\"toggle\"]", "Top Bar", "horizontal", 5, "Horizontal scroll chips", "top_bar" },
                    { new Guid("11111111-1111-1111-1111-000000000003"), "[\"checkbox\",\"radio\",\"dropdown\",\"range_slider\",\"toggle\",\"pill_select\",\"color_swatch\",\"search\"]", "Left Sidebar", "vertical", 12, "Collapsible filter drawer", "left_sidebar" },
                    { new Guid("11111111-1111-1111-1111-000000000004"), "[\"checkbox\",\"radio\",\"dropdown\",\"range_slider\",\"toggle\",\"pill_select\",\"color_swatch\",\"search\"]", "Right Sidebar", "vertical", 12, "Collapsible filter drawer", "right_sidebar" },
                    { new Guid("11111111-1111-1111-1111-000000000005"), "[\"search\",\"pill_select\",\"dropdown\",\"toggle\"]", "Category Header", "horizontal", 3, "Stacked header block", "category_header" },
                    { new Guid("11111111-1111-1111-1111-000000000006"), "[\"dropdown\",\"pill_select\",\"toggle\",\"range_slider\"]", "Above Product Grid", "horizontal", 4, "Compact inline bar", "above_product_grid" }
                });

            migrationBuilder.CreateIndex(
                name: "IX_LayoutSlots_SlotKey",
                schema: "config",
                table: "LayoutSlots",
                column: "SlotKey",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_StoreConfigVersions_TenantId_VersionNumber",
                schema: "config",
                table: "StoreConfigVersions",
                columns: new[] { "TenantId", "VersionNumber" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_Tenants_NormalizedSlug",
                schema: "config",
                table: "Tenants",
                column: "NormalizedSlug",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_Tenants_OwnerUserId",
                schema: "config",
                table: "Tenants",
                column: "OwnerUserId");
        }

        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "LayoutSlots",
                schema: "config");

            migrationBuilder.DropTable(
                name: "StoreConfigVersions",
                schema: "config");

            migrationBuilder.DropTable(
                name: "Tenants",
                schema: "config");
        }
    }
}
