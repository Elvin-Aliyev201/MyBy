using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace HPS.Modules.Orders.Infrastructure.Persistence.Migrations
{
    /// <inheritdoc />
    public partial class AddOrderHardeningAndVariants : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(
                name: "IX_StoreCustomers_TenantId_SessionToken",
                schema: "orders",
                table: "StoreCustomers");

            migrationBuilder.DropIndex(
                name: "IX_CartItems_CartId_ProductId",
                schema: "orders",
                table: "CartItems");

            migrationBuilder.AddColumn<DateTime>(
                name: "SessionTokenExpiresAtUtc",
                schema: "orders",
                table: "StoreCustomers",
                type: "datetime2",
                nullable: false,
                defaultValue: new DateTime(1, 1, 1, 0, 0, 0, 0, DateTimeKind.Unspecified));

            migrationBuilder.AddColumn<Guid>(
                name: "StoreCustomerId",
                schema: "orders",
                table: "Orders",
                type: "uniqueidentifier",
                nullable: true);

            migrationBuilder.AddColumn<Guid>(
                name: "VariantId",
                schema: "orders",
                table: "OrderItems",
                type: "uniqueidentifier",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "VariantNameSnapshot",
                schema: "orders",
                table: "OrderItems",
                type: "nvarchar(150)",
                maxLength: 150,
                nullable: true);

            migrationBuilder.AddColumn<byte[]>(
                name: "RowVersion",
                schema: "orders",
                table: "Carts",
                type: "rowversion",
                rowVersion: true,
                nullable: false,
                defaultValue: new byte[0]);

            migrationBuilder.AddColumn<Guid>(
                name: "VariantId",
                schema: "orders",
                table: "CartItems",
                type: "uniqueidentifier",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "VariantNameSnapshot",
                schema: "orders",
                table: "CartItems",
                type: "nvarchar(150)",
                maxLength: 150,
                nullable: true);

            migrationBuilder.CreateIndex(
                name: "IX_StoreCustomers_TenantId_SessionToken",
                schema: "orders",
                table: "StoreCustomers",
                columns: new[] { "TenantId", "SessionToken" },
                unique: true,
                filter: "[SessionToken] <> ''");

            migrationBuilder.CreateIndex(
                name: "IX_Orders_TenantId_StoreCustomerId",
                schema: "orders",
                table: "Orders",
                columns: new[] { "TenantId", "StoreCustomerId" });

            migrationBuilder.CreateIndex(
                name: "IX_CartItems_CartId_ProductId_VariantId",
                schema: "orders",
                table: "CartItems",
                columns: new[] { "CartId", "ProductId", "VariantId" },
                unique: true,
                filter: "[VariantId] IS NOT NULL");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(
                name: "IX_StoreCustomers_TenantId_SessionToken",
                schema: "orders",
                table: "StoreCustomers");

            migrationBuilder.DropIndex(
                name: "IX_Orders_TenantId_StoreCustomerId",
                schema: "orders",
                table: "Orders");

            migrationBuilder.DropIndex(
                name: "IX_CartItems_CartId_ProductId_VariantId",
                schema: "orders",
                table: "CartItems");

            migrationBuilder.DropColumn(
                name: "SessionTokenExpiresAtUtc",
                schema: "orders",
                table: "StoreCustomers");

            migrationBuilder.DropColumn(
                name: "StoreCustomerId",
                schema: "orders",
                table: "Orders");

            migrationBuilder.DropColumn(
                name: "VariantId",
                schema: "orders",
                table: "OrderItems");

            migrationBuilder.DropColumn(
                name: "VariantNameSnapshot",
                schema: "orders",
                table: "OrderItems");

            migrationBuilder.DropColumn(
                name: "RowVersion",
                schema: "orders",
                table: "Carts");

            migrationBuilder.DropColumn(
                name: "VariantId",
                schema: "orders",
                table: "CartItems");

            migrationBuilder.DropColumn(
                name: "VariantNameSnapshot",
                schema: "orders",
                table: "CartItems");

            migrationBuilder.CreateIndex(
                name: "IX_StoreCustomers_TenantId_SessionToken",
                schema: "orders",
                table: "StoreCustomers",
                columns: new[] { "TenantId", "SessionToken" });

            migrationBuilder.CreateIndex(
                name: "IX_CartItems_CartId_ProductId",
                schema: "orders",
                table: "CartItems",
                columns: new[] { "CartId", "ProductId" },
                unique: true);
        }
    }
}
