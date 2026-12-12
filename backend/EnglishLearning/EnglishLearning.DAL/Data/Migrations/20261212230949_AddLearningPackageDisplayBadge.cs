using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace EnglishLearning.DAL.Data.Migrations
{
    /// <inheritdoc />
    public partial class AddLearningPackageDisplayBadge : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "DisplayBadge",
                table: "learning_packages",
                type: "varchar(20)",
                maxLength: 20,
                nullable: false,
                defaultValue: "STANDARD")
                .Annotation("MySql:CharSet", "utf8mb4");

            migrationBuilder.AddCheckConstraint(
                name: "CK_learning_packages_DisplayBadge",
                table: "learning_packages",
                sql: "`DisplayBadge` IN ('STANDARD', 'POPULAR', 'BEST_VALUE')");

            migrationBuilder.Sql(
                "UPDATE `learning_packages` SET `DisplayBadge` = 'POPULAR' WHERE `Code` = 'ALL_SKILLS_3M'");
            migrationBuilder.Sql(
                "UPDATE `learning_packages` SET `DisplayBadge` = 'BEST_VALUE' WHERE `Code` = 'ALL_SKILLS_6M'");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropCheckConstraint(
                name: "CK_learning_packages_DisplayBadge",
                table: "learning_packages");

            migrationBuilder.DropColumn(
                name: "DisplayBadge",
                table: "learning_packages");
        }
    }
}
