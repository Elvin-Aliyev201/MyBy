using System;
using HPS.Modules.Configuration.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.EntityFrameworkCore.Metadata;
using Microsoft.EntityFrameworkCore.Migrations;
using Microsoft.EntityFrameworkCore.Storage.ValueConversion;

#nullable disable

namespace HPS.Modules.Configuration.Infrastructure.Persistence.Migrations
{
    [DbContext(typeof(ConfigurationDbContext))]
    [Migration("20261212184109_AddPublishedConfigUniqueIndex")]
    partial class AddPublishedConfigUniqueIndex
    {
        protected override void BuildTargetModel(ModelBuilder modelBuilder)
        {
#pragma warning disable 612, 618
            modelBuilder
                .HasDefaultSchema("config")
                .HasAnnotation("ProductVersion", "10.0.16")
                .HasAnnotation("Relational:MaxIdentifierLength", 128);

            SqlServerModelBuilderExtensions.UseIdentityColumns(modelBuilder);

            modelBuilder.Entity("HPS.Modules.Configuration.Domain.Entities.LayoutSlot", b =>
                {
                    b.Property<Guid>("Id")
                        .HasColumnType("uniqueidentifier");

                    b.Property<string>("AllowedWidgetTypesJson")
                        .IsRequired()
                        .HasColumnType("nvarchar(512)");

                    b.Property<string>("DisplayName")
                        .IsRequired()
                        .HasMaxLength(80)
                        .HasColumnType("nvarchar(80)");

                    b.Property<string>("LayoutOrientation")
                        .IsRequired()
                        .HasMaxLength(24)
                        .HasColumnType("nvarchar(24)");

                    b.Property<int>("MaxWidgets")
                        .HasColumnType("int");

                    b.Property<string>("ResponsiveBehavior")
                        .IsRequired()
                        .HasMaxLength(80)
                        .HasColumnType("nvarchar(80)");

                    b.Property<string>("SlotKey")
                        .IsRequired()
                        .HasMaxLength(48)
                        .HasColumnType("nvarchar(48)");

                    b.HasKey("Id");

                    b.HasIndex("SlotKey")
                        .IsUnique();

                    b.ToTable("LayoutSlots", "config");

                    b.HasData(
                        new
                        {
                            Id = new Guid("11111111-1111-1111-1111-000000000001"),
                            AllowedWidgetTypesJson = "[\"search\",\"dropdown\"]",
                            DisplayName = "Header",
                            LayoutOrientation = "horizontal",
                            MaxWidgets = 2,
                            ResponsiveBehavior = "Sticky top bar",
                            SlotKey = "header"
                        },
                        new
                        {
                            Id = new Guid("11111111-1111-1111-1111-000000000002"),
                            AllowedWidgetTypesJson = "[\"search\",\"dropdown\",\"pill_select\",\"color_swatch\",\"toggle\"]",
                            DisplayName = "Top Bar",
                            LayoutOrientation = "horizontal",
                            MaxWidgets = 5,
                            ResponsiveBehavior = "Horizontal scroll chips",
                            SlotKey = "top_bar"
                        },
                        new
                        {
                            Id = new Guid("11111111-1111-1111-1111-000000000003"),
                            AllowedWidgetTypesJson = "[\"checkbox\",\"radio\",\"dropdown\",\"range_slider\",\"toggle\",\"pill_select\",\"color_swatch\",\"search\"]",
                            DisplayName = "Left Sidebar",
                            LayoutOrientation = "vertical",
                            MaxWidgets = 12,
                            ResponsiveBehavior = "Collapsible filter drawer",
                            SlotKey = "left_sidebar"
                        },
                        new
                        {
                            Id = new Guid("11111111-1111-1111-1111-000000000004"),
                            AllowedWidgetTypesJson = "[\"checkbox\",\"radio\",\"dropdown\",\"range_slider\",\"toggle\",\"pill_select\",\"color_swatch\",\"search\"]",
                            DisplayName = "Right Sidebar",
                            LayoutOrientation = "vertical",
                            MaxWidgets = 12,
                            ResponsiveBehavior = "Collapsible filter drawer",
                            SlotKey = "right_sidebar"
                        },
                        new
                        {
                            Id = new Guid("11111111-1111-1111-1111-000000000005"),
                            AllowedWidgetTypesJson = "[\"search\",\"pill_select\",\"dropdown\",\"toggle\"]",
                            DisplayName = "Category Header",
                            LayoutOrientation = "horizontal",
                            MaxWidgets = 3,
                            ResponsiveBehavior = "Stacked header block",
                            SlotKey = "category_header"
                        },
                        new
                        {
                            Id = new Guid("11111111-1111-1111-1111-000000000006"),
                            AllowedWidgetTypesJson = "[\"dropdown\",\"pill_select\",\"toggle\",\"range_slider\"]",
                            DisplayName = "Above Product Grid",
                            LayoutOrientation = "horizontal",
                            MaxWidgets = 4,
                            ResponsiveBehavior = "Compact inline bar",
                            SlotKey = "above_product_grid"
                        });
                });

            modelBuilder.Entity("HPS.Modules.Configuration.Domain.Entities.StoreConfigVersion", b =>
                {
                    b.Property<Guid>("Id")
                        .HasColumnType("uniqueidentifier");

                    b.Property<string>("ConfigJson")
                        .IsRequired()
                        .HasColumnType("nvarchar(max)");

                    b.Property<DateTime>("CreatedAtUtc")
                        .HasColumnType("datetime2");

                    b.Property<DateTime?>("PublishedAtUtc")
                        .HasColumnType("datetime2");

                    b.Property<string>("Status")
                        .IsRequired()
                        .HasMaxLength(32)
                        .HasColumnType("nvarchar(32)");

                    b.Property<Guid>("TenantId")
                        .HasColumnType("uniqueidentifier");

                    b.Property<DateTime?>("UpdatedAtUtc")
                        .HasColumnType("datetime2");

                    b.Property<string>("ValidationErrorsJson")
                        .HasColumnType("nvarchar(max)");

                    b.Property<int>("VersionNumber")
                        .HasColumnType("int");

                    b.HasKey("Id");

                    b.HasIndex("TenantId")
                        .IsUnique()
                        .HasDatabaseName("UX_StoreConfigVersions_TenantId_Published")
                        .HasFilter("[Status] = 'Published'");

                    b.HasIndex("TenantId", "VersionNumber")
                        .IsUnique();

                    b.ToTable("StoreConfigVersions", "config");
                });

            modelBuilder.Entity("HPS.Modules.Configuration.Domain.Entities.Tenant", b =>
                {
                    b.Property<Guid>("Id")
                        .HasColumnType("uniqueidentifier");

                    b.Property<Guid?>("ActiveConfigVersionId")
                        .HasColumnType("uniqueidentifier");

                    b.Property<DateTime>("CreatedAtUtc")
                        .HasColumnType("datetime2");

                    b.Property<string>("Name")
                        .IsRequired()
                        .HasMaxLength(120)
                        .HasColumnType("nvarchar(120)");

                    b.Property<string>("NormalizedSlug")
                        .IsRequired()
                        .HasMaxLength(64)
                        .HasColumnType("nvarchar(64)");

                    b.Property<Guid>("OwnerUserId")
                        .HasColumnType("uniqueidentifier");

                    b.Property<string>("Slug")
                        .IsRequired()
                        .HasMaxLength(64)
                        .HasColumnType("nvarchar(64)");

                    b.Property<string>("Status")
                        .IsRequired()
                        .HasMaxLength(32)
                        .HasColumnType("nvarchar(32)");

                    b.Property<DateTime?>("UpdatedAtUtc")
                        .HasColumnType("datetime2");

                    b.HasKey("Id");

                    b.HasIndex("NormalizedSlug")
                        .IsUnique();

                    b.HasIndex("OwnerUserId");

                    b.ToTable("Tenants", "config");
                });

            modelBuilder.Entity("HPS.Modules.Configuration.Domain.Entities.StoreConfigVersion", b =>
                {
                    b.HasOne("HPS.Modules.Configuration.Domain.Entities.Tenant", null)
                        .WithMany()
                        .HasForeignKey("TenantId")
                        .OnDelete(DeleteBehavior.Cascade)
                        .IsRequired();
                });
#pragma warning restore 612, 618
        }
    }
}
