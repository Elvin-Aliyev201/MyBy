using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace HPS.Modules.Configuration.Infrastructure.Persistence.Migrations
{
    /// <inheritdoc />
    public partial class AddTranslationEntries : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "TranslationEntries",
                schema: "config",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    SourceHash = table.Column<string>(type: "nvarchar(64)", maxLength: 64, nullable: false),
                    SourceText = table.Column<string>(type: "nvarchar(2000)", maxLength: 2000, nullable: false),
                    TargetLanguage = table.Column<string>(type: "nvarchar(8)", maxLength: 8, nullable: false),
                    TranslatedText = table.Column<string>(type: "nvarchar(2000)", maxLength: 2000, nullable: false),
                    Provider = table.Column<string>(type: "nvarchar(32)", maxLength: 32, nullable: false),
                    CreatedAtUtc = table.Column<DateTime>(type: "datetime2", nullable: false),
                    UpdatedAtUtc = table.Column<DateTime>(type: "datetime2", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_TranslationEntries", x => x.Id);
                });

            migrationBuilder.CreateIndex(
                name: "IX_TranslationEntries_SourceHash_TargetLanguage",
                schema: "config",
                table: "TranslationEntries",
                columns: new[] { "SourceHash", "TargetLanguage" },
                unique: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "TranslationEntries",
                schema: "config");
        }
    }
}
