using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace EnglishLearning.DAL.Migrations
{
    /// <inheritdoc />
    public partial class AddWritingDrafts : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "user_writing_drafts",
                columns: table => new
                {
                    user_id = table.Column<int>(type: "int", nullable: false),
                    exercise_id = table.Column<int>(type: "int", nullable: false),
                    user_response = table.Column<string>(type: "text", nullable: false)
                        .Annotation("MySql:CharSet", "utf8mb4"),
                    started_at = table.Column<DateTime>(
                        type: "timestamp",
                        nullable: false,
                        defaultValueSql: "CURRENT_TIMESTAMP"),
                    updated_at = table.Column<DateTime>(
                        type: "timestamp",
                        nullable: false,
                        defaultValueSql: "CURRENT_TIMESTAMP")
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_user_writing_drafts", x => new { x.user_id, x.exercise_id });
                    table.ForeignKey(
                        name: "FK_user_writing_drafts_user_user_id",
                        column: x => x.user_id,
                        principalTable: "user",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_user_writing_drafts_writing_exercises_exercise_id",
                        column: x => x.exercise_id,
                        principalTable: "writing_exercises",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                })
                .Annotation("MySql:CharSet", "utf8mb4");

            migrationBuilder.CreateIndex(
                name: "IX_user_writing_drafts_exercise_id",
                table: "user_writing_drafts",
                column: "exercise_id");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "user_writing_drafts");
        }
    }
}
