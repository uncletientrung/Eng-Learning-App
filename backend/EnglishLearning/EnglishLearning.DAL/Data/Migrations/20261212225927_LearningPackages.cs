using System;
using Microsoft.EntityFrameworkCore.Metadata;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace EnglishLearning.DAL.Data.Migrations
{
    /// <inheritdoc />
    public partial class LearningPackages : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "learning_packages",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("MySql:ValueGenerationStrategy", MySqlValueGenerationStrategy.IdentityColumn),
                    Code = table.Column<string>(type: "varchar(64)", maxLength: 64, nullable: false)
                        .Annotation("MySql:CharSet", "utf8mb4"),
                    Name = table.Column<string>(type: "varchar(255)", maxLength: 255, nullable: false)
                        .Annotation("MySql:CharSet", "utf8mb4"),
                    Description = table.Column<string>(type: "varchar(1000)", maxLength: 1000, nullable: false)
                        .Annotation("MySql:CharSet", "utf8mb4"),
                    PackageType = table.Column<string>(type: "varchar(32)", maxLength: 32, nullable: false)
                        .Annotation("MySql:CharSet", "utf8mb4"),
                    Amount = table.Column<decimal>(type: "decimal(18,0)", nullable: false),
                    DurationDays = table.Column<int>(type: "int", nullable: false),
                    IncludedSkillsJson = table.Column<string>(type: "json", nullable: false)
                        .Annotation("MySql:CharSet", "utf8mb4"),
                    FeaturesJson = table.Column<string>(type: "json", nullable: false)
                        .Annotation("MySql:CharSet", "utf8mb4"),
                    IsActive = table.Column<bool>(type: "tinyint(1)", nullable: false),
                    DisplayOrder = table.Column<int>(type: "int", nullable: false),
                    CreatedAtUtc = table.Column<DateTime>(type: "datetime(6)", nullable: false),
                    UpdatedAtUtc = table.Column<DateTime>(type: "datetime(6)", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_learning_packages", x => x.Id);
                    table.CheckConstraint(
                        "CK_learning_packages_PackageType",
                        "`PackageType` IN ('SINGLE_SKILL', 'MULTI_SKILL') AND ((`PackageType` = 'SINGLE_SKILL' AND JSON_LENGTH(`IncludedSkillsJson`) = 1) OR (`PackageType` = 'MULTI_SKILL' AND JSON_LENGTH(`IncludedSkillsJson`) > 1))");
                })
                .Annotation("MySql:CharSet", "utf8mb4");

            migrationBuilder.CreateIndex(
                name: "IX_learning_packages_Code",
                table: "learning_packages",
                column: "Code",
                unique: true);

            var seededAtUtc = new DateTime(2026, 12, 13, 0, 0, 0, DateTimeKind.Utc);
            migrationBuilder.InsertData(
                table: "learning_packages",
                columns:
                [
                    "Code",
                    "Name",
                    "Description",
                    "PackageType",
                    "Amount",
                    "DurationDays",
                    "IncludedSkillsJson",
                    "FeaturesJson",
                    "IsActive",
                    "DisplayOrder",
                    "CreatedAtUtc",
                    "UpdatedAtUtc"
                ],
                values: new object[,]
                {
                    {
                        "SPEAKING_1M", "SPEAKING · 1 THÁNG",
                        "Luyện Speaking trong 30 ngày với câu hỏi Part 1–3, ghi âm và nhận xét phát âm.",
                        "SINGLE_SKILL", 149000m, 30, "[\"SPEAKING\"]",
                        "[\"Luyện câu hỏi Speaking Part 1, Part 2 và Part 3 theo từng đề.\",\"Ghi âm, nghe lại câu trả lời và xem nhận xét phát âm.\"]",
                        true, 1, seededAtUtc, seededAtUtc
                    },
                    {
                        "WRITING_1M", "WRITING · 1 THÁNG",
                        "Luyện Writing và Translation trong 30 ngày với bài thực hành, đánh giá và nhận xét.",
                        "MULTI_SKILL", 149000m, 30, "[\"WRITING\",\"TRANSLATION\"]",
                        "[\"Luyện dịch Việt–Anh theo chủ đề.\",\"Thực hành Writing Task 1 và Task 2.\",\"Nhận đánh giá bài viết theo bốn tiêu chí IELTS.\"]",
                        true, 2, seededAtUtc, seededAtUtc
                    },
                    {
                        "READING_LISTENING_1M", "READING + LISTENING · 1 THÁNG",
                        "Rèn cả Reading và Listening trong 30 ngày với thư viện bài tập và đề nghe.",
                        "MULTI_SKILL", 199000m, 30, "[\"READING\",\"LISTENING\"]",
                        "[\"Luyện đọc hiểu với thư viện Reading.\",\"Thực hành Listening với các đề nghe có audio.\"]",
                        true, 3, seededAtUtc, seededAtUtc
                    },
                    {
                        "ALL_SKILLS_1M", "ĐỦ 4 KỸ NĂNG · 1 THÁNG",
                        "Truy cập Speaking, Writing, Reading và Listening trong 30 ngày.",
                        "MULTI_SKILL", 299000m, 30, "[\"SPEAKING\",\"WRITING\",\"TRANSLATION\",\"READING\",\"LISTENING\"]",
                        "[\"Luyện Speaking, Writing, Reading và Listening.\",\"Gói Writing bao gồm quyền luyện Translation.\"]",
                        true, 4, seededAtUtc, seededAtUtc
                    },
                    {
                        "ALL_SKILLS_3M", "ĐỦ 4 KỸ NĂNG · 3 THÁNG",
                        "Truy cập Speaking, Writing, Reading và Listening trong 90 ngày.",
                        "MULTI_SKILL", 699000m, 90, "[\"SPEAKING\",\"WRITING\",\"TRANSLATION\",\"READING\",\"LISTENING\"]",
                        "[\"Luyện Speaking, Writing, Reading và Listening.\",\"Gói Writing bao gồm quyền luyện Translation.\"]",
                        true, 5, seededAtUtc, seededAtUtc
                    },
                    {
                        "ALL_SKILLS_6M", "ĐỦ 4 KỸ NĂNG · 6 THÁNG",
                        "Truy cập Speaking, Writing, Reading và Listening trong 180 ngày.",
                        "MULTI_SKILL", 1111111m, 180, "[\"SPEAKING\",\"WRITING\",\"TRANSLATION\",\"READING\",\"LISTENING\"]",
                        "[\"Luyện Speaking, Writing, Reading và Listening.\",\"Gói Writing bao gồm quyền luyện Translation.\"]",
                        true, 6, seededAtUtc, seededAtUtc
                    }
                });
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "learning_packages");
        }
    }
}
