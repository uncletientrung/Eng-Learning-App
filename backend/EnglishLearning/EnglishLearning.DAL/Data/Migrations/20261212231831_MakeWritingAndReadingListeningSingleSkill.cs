using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace EnglishLearning.DAL.Data.Migrations
{
    /// <inheritdoc />
    public partial class MakeWritingAndReadingListeningSingleSkill : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropCheckConstraint(
                name: "CK_learning_packages_PackageType",
                table: "learning_packages");

            migrationBuilder.AddCheckConstraint(
                name: "CK_learning_packages_PackageType",
                table: "learning_packages",
                sql: "`PackageType` IN ('SINGLE_SKILL', 'MULTI_SKILL')");

            migrationBuilder.Sql(
                "UPDATE `learning_packages` SET `PackageType` = 'SINGLE_SKILL' WHERE `Code` IN ('WRITING_1M', 'READING_LISTENING_1M')");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.Sql(
                "UPDATE `learning_packages` SET `PackageType` = 'MULTI_SKILL' WHERE `Code` IN ('WRITING_1M', 'READING_LISTENING_1M')");

            migrationBuilder.DropCheckConstraint(
                name: "CK_learning_packages_PackageType",
                table: "learning_packages");

            migrationBuilder.AddCheckConstraint(
                name: "CK_learning_packages_PackageType",
                table: "learning_packages",
                sql: "`PackageType` IN ('SINGLE_SKILL', 'MULTI_SKILL') AND ((`PackageType` = 'SINGLE_SKILL' AND JSON_LENGTH(`IncludedSkillsJson`) = 1) OR (`PackageType` = 'MULTI_SKILL' AND JSON_LENGTH(`IncludedSkillsJson`) > 1))");
        }
    }
}
