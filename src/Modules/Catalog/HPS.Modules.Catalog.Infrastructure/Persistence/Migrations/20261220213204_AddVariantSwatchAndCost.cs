using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace HPS.Modules.Catalog.Infrastructure.Persistence.Migrations
{
    /// <inheritdoc />
    public partial class AddVariantSwatchAndCost : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<decimal>(
                name: "CostPrice",
                schema: "catalog",
                table: "ProductVariants",
                type: "decimal(18,2)",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "ImageUrl",
                schema: "catalog",
                table: "ProductVariants",
                type: "nvarchar(1024)",
                maxLength: 1024,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "SwatchHex",
                schema: "catalog",
                table: "ProductVariants",
                type: "nvarchar(16)",
                maxLength: 16,
                nullable: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "CostPrice",
                schema: "catalog",
                table: "ProductVariants");

            migrationBuilder.DropColumn(
                name: "ImageUrl",
                schema: "catalog",
                table: "ProductVariants");

            migrationBuilder.DropColumn(
                name: "SwatchHex",
                schema: "catalog",
                table: "ProductVariants");
        }
    }
}
