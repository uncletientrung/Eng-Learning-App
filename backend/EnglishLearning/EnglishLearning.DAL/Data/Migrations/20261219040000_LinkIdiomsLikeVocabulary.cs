using System;
using Microsoft.EntityFrameworkCore.Metadata;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace EnglishLearning.DAL.Data.Migrations
{
    /// <summary>
    /// Đưa thành ngữ về cùng thiết kế với từ vựng: idioms nối tới topics bằng khóa ngoại,
    /// tiến độ ôn tập của học viên nằm trong user_idiom_progress.
    /// </summary>
    public partial class LinkIdiomsLikeVocabulary : Migration
    {
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            // Dữ liệu cũ có created_at = 0000-00-00 nên không đọc lên được, và cột tự đổi mỗi lần cập nhật.
            migrationBuilder.Sql("UPDATE idioms SET created_at = CURRENT_TIMESTAMP WHERE created_at < '1971-01-01 00:00:00';");
            migrationBuilder.Sql("ALTER TABLE idioms MODIFY created_at timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP;");

            // Thành ngữ không thuộc chủ đề nào thì không hiển thị ở đâu cả và không thể có khóa ngoại.
            migrationBuilder.Sql("DELETE FROM idioms WHERE topic_id NOT IN (SELECT Id FROM topics);");

            migrationBuilder.CreateIndex(
                name: "IX_idioms_topic_id",
                table: "idioms",
                column: "topic_id");

            migrationBuilder.AddForeignKey(
                name: "FK_idioms_topics_topic_id",
                table: "idioms",
                column: "topic_id",
                principalTable: "topics",
                principalColumn: "Id",
                onDelete: ReferentialAction.Cascade);

            migrationBuilder.CreateTable(
                name: "user_idiom_progress",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("MySql:ValueGenerationStrategy", MySqlValueGenerationStrategy.IdentityColumn),
                    user_id = table.Column<int>(type: "int", nullable: false),
                    idiom_id = table.Column<int>(type: "int", nullable: false),
                    Status = table.Column<sbyte>(type: "tinyint", nullable: false),
                    next_review_at = table.Column<DateTime>(type: "date", nullable: false),
                    last_reviewed_at = table.Column<DateTime>(type: "date", nullable: false),
                    Level = table.Column<sbyte>(type: "tinyint", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_user_idiom_progress", x => x.Id);
                    table.ForeignKey(
                        name: "FK_user_idiom_progress_idioms_idiom_id",
                        column: x => x.idiom_id,
                        principalTable: "idioms",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "FK_user_idiom_progress_user_user_id",
                        column: x => x.user_id,
                        principalTable: "user",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                })
                .Annotation("MySql:CharSet", "utf8mb4");

            migrationBuilder.CreateIndex(
                name: "IX_user_idiom_progress_idiom_id",
                table: "user_idiom_progress",
                column: "idiom_id");

            migrationBuilder.CreateIndex(
                name: "IX_user_idiom_progress_user_id_idiom_id",
                table: "user_idiom_progress",
                columns: new[] { "user_id", "idiom_id" },
                unique: true);
        }

        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(name: "user_idiom_progress");
            migrationBuilder.DropForeignKey(name: "FK_idioms_topics_topic_id", table: "idioms");
            migrationBuilder.DropIndex(name: "IX_idioms_topic_id", table: "idioms");
            migrationBuilder.Sql("ALTER TABLE idioms MODIFY created_at timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP;");
        }
    }
}
