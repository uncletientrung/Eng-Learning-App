using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace EnglishLearning.DAL.Data.Migrations
{
    /// <summary>
    /// Note-Completion-Part-4 hiển thị và chấm điểm y như Note-Completion nên gộp làm một dạng.
    /// </summary>
    public partial class MergeNoteCompletionTypes : Migration
    {
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.Sql(
                "UPDATE listening_questions SET question_type = 'Note-Completion' WHERE question_type = 'Note-Completion-Part-4';");
        }

        protected override void Down(MigrationBuilder migrationBuilder)
        {
            // Sau khi gộp không còn biết câu nào từng thuộc dạng Part 4.
        }
    }
}
