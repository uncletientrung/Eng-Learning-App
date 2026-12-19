using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace EnglishLearning.DAL.Data.Migrations
{
    /// <summary>
    /// Thêm nghĩa tiếng Việt vào tên 6 nhóm ngữ pháp lớn, giống các chủ đề con.
    /// Chỉ đổi khi tên còn nguyên bản, không ghi đè tên admin đã tự sửa.
    /// </summary>
    public partial class AddGrammarCategoryTranslations : Migration
    {
        private static readonly (int Id, string Old, string New)[] Names =
        [
            (1, "Parts of Speech", "Parts of Speech (Từ loại)"),
            (2, "Tenses", "Tenses (Các thì)"),
            (3, "Sentence Structures", "Sentence Structures (Cấu trúc câu)"),
            (4, "Question Forms", "Question Forms (Các dạng câu hỏi)"),
            (5, "Common Structures", "Common Structures (Cấu trúc thông dụng)"),
            (6, "Advanced Structures", "Advanced Structures (Cấu trúc nâng cao)"),
        ];

        protected override void Up(MigrationBuilder migrationBuilder)
        {
            foreach (var (id, oldName, newName) in Names) Rename(migrationBuilder, id, oldName, newName);
        }

        protected override void Down(MigrationBuilder migrationBuilder)
        {
            foreach (var (id, oldName, newName) in Names) Rename(migrationBuilder, id, newName, oldName);
        }

        // created_at tự đổi mỗi lần cập nhật nên phải gán lại giá trị cũ.
        private static void Rename(MigrationBuilder migrationBuilder, int id, string from, string to) =>
            migrationBuilder.Sql($"UPDATE grammar_categories SET Name = '{to}', created_at = created_at WHERE Id = {id} AND Name = '{from}';");
    }
}
