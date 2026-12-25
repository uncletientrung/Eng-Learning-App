using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace EnglishLearning.DAL.Data.Migrations
{
    /// <summary>
    /// Database tạo từ englearning.sql cũ có user_translation_attempts khác với entity hiện tại:
    /// exercise_id, Score và llm_feedback đều bắt buộc, nên không lưu được bài dịch.
    /// Database tạo từ migration đã đúng sẵn và không bị thay đổi gì.
    /// </summary>
    public partial class RelaxTranslationAttemptColumns : Migration
    {
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.Sql("ALTER TABLE user_translation_attempts MODIFY Score tinyint NULL, MODIFY llm_feedback longtext NULL;");

            // Giữ lại exercise_id (nếu có) để không mất dữ liệu của các bài nộp cũ.
            migrationBuilder.Sql(@"
SET @relax_exercise_id = IF(
    EXISTS (SELECT 1 FROM information_schema.COLUMNS
            WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'user_translation_attempts' AND COLUMN_NAME = 'exercise_id'),
    'ALTER TABLE user_translation_attempts MODIFY exercise_id int NULL',
    'DO 0');
PREPARE relax_statement FROM @relax_exercise_id;
EXECUTE relax_statement;
DEALLOCATE PREPARE relax_statement;");
        }

        protected override void Down(MigrationBuilder migrationBuilder)
        {
            // Không quay lại ràng buộc cũ vì các bài dịch mới không có exercise_id.
        }
    }
}
