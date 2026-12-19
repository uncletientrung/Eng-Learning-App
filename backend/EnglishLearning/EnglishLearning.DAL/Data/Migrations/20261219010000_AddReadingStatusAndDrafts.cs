using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace EnglishLearning.DAL.Data.Migrations
{
    /// <inheritdoc />
    public partial class AddReadingStatusAndDrafts : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<bool>(
                name: "is_active",
                table: "Reading_Test",
                type: "tinyint(1)",
                nullable: false,
                defaultValue: true);

            // Đề mẫu này chưa có câu hỏi nên học viên không làm được. Gán lại created_at vì cột này tự đổi khi cập nhật.
            migrationBuilder.Sql("""
                UPDATE `Reading_Test` t
                SET t.`is_active` = 0, t.`created_at` = t.`created_at`
                WHERE t.`Id` = 1 AND t.`Reading_Test_title` = 'Cambridge 20 - Test 1'
                  AND NOT EXISTS (
                      SELECT 1 FROM `reading_questions` q
                      JOIN `reading_exercises` e ON e.`Id` = q.`exercise_id`
                      WHERE e.`ReadingTest_id` = t.`Id`);
                """);

            migrationBuilder.AddColumn<string>(
                name: "Status",
                table: "user_reading_attempts",
                type: "varchar(30)",
                maxLength: 30,
                nullable: false,
                defaultValue: "SUBMITTED");

            migrationBuilder.AddColumn<string>(
                name: "mode",
                table: "user_reading_attempts",
                type: "varchar(20)",
                maxLength: 20,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "progress",
                table: "user_reading_attempts",
                type: "text",
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "active_test_id",
                table: "user_reading_attempts",
                type: "int",
                nullable: true,
                computedColumnSql: "(CASE WHEN `Status` = 'IN_PROGRESS' THEN `readingtest_id` ELSE NULL END)",
                stored: true);

            migrationBuilder.CreateIndex(
                name: "IX_reading_one_active_attempt",
                table: "user_reading_attempts",
                columns: new[] { "user_id", "active_test_id", "mode" },
                unique: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(
                name: "IX_reading_one_active_attempt",
                table: "user_reading_attempts");

            migrationBuilder.DropColumn(
                name: "active_test_id",
                table: "user_reading_attempts");

            migrationBuilder.DropColumn(
                name: "progress",
                table: "user_reading_attempts");

            migrationBuilder.DropColumn(
                name: "mode",
                table: "user_reading_attempts");

            migrationBuilder.DropColumn(
                name: "Status",
                table: "user_reading_attempts");

            migrationBuilder.DropColumn(
                name: "is_active",
                table: "Reading_Test");
        }
    }
}
