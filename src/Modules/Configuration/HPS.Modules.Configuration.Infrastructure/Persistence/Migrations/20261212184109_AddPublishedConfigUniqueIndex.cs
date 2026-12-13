using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace HPS.Modules.Configuration.Infrastructure.Persistence.Migrations
{
    public partial class AddPublishedConfigUniqueIndex : Migration
    {
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateIndex(
                name: "UX_StoreConfigVersions_TenantId_Published",
                schema: "config",
                table: "StoreConfigVersions",
                column: "TenantId",
                unique: true,
                filter: "[Status] = 'Published'");
        }

        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(
                name: "UX_StoreConfigVersions_TenantId_Published",
                schema: "config",
                table: "StoreConfigVersions");
        }
    }
}
