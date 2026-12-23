using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace HPS.Modules.Configuration.Infrastructure.Persistence.Migrations
{
    public partial class AddTenantBrandingUrls : Migration
    {
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "FaviconUrl",
                schema: "config",
                table: "Tenants",
                type: "nvarchar(512)",
                maxLength: 512,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "LogoUrl",
                schema: "config",
                table: "Tenants",
                type: "nvarchar(512)",
                maxLength: 512,
                nullable: true);
        }

        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "FaviconUrl",
                schema: "config",
                table: "Tenants");

            migrationBuilder.DropColumn(
                name: "LogoUrl",
                schema: "config",
                table: "Tenants");
        }
    }
}
