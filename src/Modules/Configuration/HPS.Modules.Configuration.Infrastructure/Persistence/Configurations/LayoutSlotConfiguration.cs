using HPS.Modules.Configuration.Domain.Entities;
using HPS.Modules.Configuration.Infrastructure.Constants;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace HPS.Modules.Configuration.Infrastructure.Persistence.Configurations;

internal sealed class LayoutSlotConfiguration : IEntityTypeConfiguration<LayoutSlot>
{
    public void Configure(EntityTypeBuilder<LayoutSlot> builder)
    {
        builder.ToTable(ConfigurationSchemas.LayoutSlotsTable);

        builder.HasKey(s => s.Id);
        builder.Property(s => s.Id).ValueGeneratedNever();

        builder.Property(s => s.SlotKey)
            .IsRequired()
            .HasMaxLength(48);

        builder.HasIndex(s => s.SlotKey)
            .IsUnique();

        builder.Property(s => s.DisplayName)
            .IsRequired()
            .HasMaxLength(80);

        builder.Property(s => s.AllowedWidgetTypesJson)
            .IsRequired()
            .HasColumnType("nvarchar(512)");

        builder.Property(s => s.MaxWidgets)
            .IsRequired();

        builder.Property(s => s.LayoutOrientation)
            .IsRequired()
            .HasMaxLength(24);

        builder.Property(s => s.ResponsiveBehavior)
            .IsRequired()
            .HasMaxLength(80);

        builder.Ignore(s => s.DomainEvents);

        builder.HasData(
            new
            {
                Id = Guid.Parse("11111111-1111-1111-1111-000000000001"),
                SlotKey = "header",
                DisplayName = "Header",
                AllowedWidgetTypesJson = "[\"search\",\"dropdown\"]",
                MaxWidgets = 2,
                LayoutOrientation = "horizontal",
                ResponsiveBehavior = "Sticky top bar"
            },
            new
            {
                Id = Guid.Parse("11111111-1111-1111-1111-000000000002"),
                SlotKey = "top_bar",
                DisplayName = "Top Bar",
                AllowedWidgetTypesJson = "[\"search\",\"dropdown\",\"pill_select\",\"color_swatch\",\"toggle\"]",
                MaxWidgets = 5,
                LayoutOrientation = "horizontal",
                ResponsiveBehavior = "Horizontal scroll chips"
            },
            new
            {
                Id = Guid.Parse("11111111-1111-1111-1111-000000000003"),
                SlotKey = "left_sidebar",
                DisplayName = "Left Sidebar",
                AllowedWidgetTypesJson = "[\"checkbox\",\"radio\",\"dropdown\",\"range_slider\",\"toggle\",\"pill_select\",\"color_swatch\",\"search\"]",
                MaxWidgets = 12,
                LayoutOrientation = "vertical",
                ResponsiveBehavior = "Collapsible filter drawer"
            },
            new
            {
                Id = Guid.Parse("11111111-1111-1111-1111-000000000004"),
                SlotKey = "right_sidebar",
                DisplayName = "Right Sidebar",
                AllowedWidgetTypesJson = "[\"checkbox\",\"radio\",\"dropdown\",\"range_slider\",\"toggle\",\"pill_select\",\"color_swatch\",\"search\"]",
                MaxWidgets = 12,
                LayoutOrientation = "vertical",
                ResponsiveBehavior = "Collapsible filter drawer"
            },
            new
            {
                Id = Guid.Parse("11111111-1111-1111-1111-000000000005"),
                SlotKey = "category_header",
                DisplayName = "Category Header",
                AllowedWidgetTypesJson = "[\"search\",\"pill_select\",\"dropdown\",\"toggle\"]",
                MaxWidgets = 3,
                LayoutOrientation = "horizontal",
                ResponsiveBehavior = "Stacked header block"
            },
            new
            {
                Id = Guid.Parse("11111111-1111-1111-1111-000000000006"),
                SlotKey = "above_product_grid",
                DisplayName = "Above Product Grid",
                AllowedWidgetTypesJson = "[\"dropdown\",\"pill_select\",\"toggle\",\"range_slider\"]",
                MaxWidgets = 4,
                LayoutOrientation = "horizontal",
                ResponsiveBehavior = "Compact inline bar"
            });
    }
}
