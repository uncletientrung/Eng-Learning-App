using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace EnglishLearning.DAL.Migrations
{
    /// <inheritdoc />
    public partial class ConsolidateWritingAttempts : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AlterColumn<decimal>(
                name: "overall_score",
                table: "user_writing_attempts",
                type: "decimal(3,1)",
                nullable: true,
                oldClrType: typeof(decimal),
                oldType: "decimal(3,1)");

            migrationBuilder.AlterColumn<string>(
                name: "llm_raw_response",
                table: "user_writing_attempts",
                type: "longtext",
                nullable: true,
                oldClrType: typeof(string),
                oldType: "longtext")
                .Annotation("MySql:CharSet", "utf8mb4")
                .OldAnnotation("MySql:CharSet", "utf8mb4");

            migrationBuilder.AddColumn<string>(
                name: "Status",
                table: "user_writing_attempts",
                type: "varchar(30)",
                maxLength: 30,
                nullable: false,
                defaultValue: "SUBMITTED")
                .Annotation("MySql:CharSet", "utf8mb4");

            migrationBuilder.Sql("""
                INSERT INTO `user_writing_attempts`
                    (`user_id`, `exercise_id`, `Status`, `user_response`,
                     `overall_score`, `llm_raw_response`, `started_at`, `completed_at`)
                SELECT `user_id`, `exercise_id`, 'IN_PROGRESS', `user_response`,
                       NULL, NULL, `started_at`, NULL
                FROM `user_writing_drafts`;
                """);

            migrationBuilder.DropTable(
                name: "user_writing_drafts");

            migrationBuilder.AddColumn<int>(
                name: "active_exercise_id",
                table: "user_writing_attempts",
                type: "int",
                nullable: true,
                computedColumnSql: "(CASE WHEN `Status` = 'IN_PROGRESS' THEN `exercise_id` ELSE NULL END)",
                stored: true);

            migrationBuilder.CreateIndex(
                name: "IX_writing_one_active_attempt",
                table: "user_writing_attempts",
                columns: new[] { "user_id", "active_exercise_id" },
                unique: true);

            migrationBuilder.DropIndex(
                name: "IX_user_writing_attempts_user_id",
                table: "user_writing_attempts");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateIndex(
                name: "IX_user_writing_attempts_user_id",
                table: "user_writing_attempts",
                column: "user_id");

            migrationBuilder.DropIndex(
                name: "IX_writing_one_active_attempt",
                table: "user_writing_attempts");

            migrationBuilder.DropColumn(
                name: "active_exercise_id",
                table: "user_writing_attempts");

            migrationBuilder.CreateTable(
                name: "user_writing_drafts",
                columns: table => new
                {
                    user_id = table.Column<int>(type: "int", nullable: false),
                    exercise_id = table.Column<int>(type: "int", nullable: false),
                    started_at = table.Column<DateTime>(
                        type: "timestamp",
                        nullable: false,
                        defaultValueSql: "CURRENT_TIMESTAMP"),
                    updated_at = table.Column<DateTime>(
                        type: "timestamp",
                        nullable: false,
                        defaultValueSql: "CURRENT_TIMESTAMP"),
                    user_response = table.Column<string>(type: "text", nullable: false)
                        .Annotation("MySql:CharSet", "utf8mb4")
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

            migrationBuilder.Sql("""
                INSERT INTO `user_writing_drafts`
                    (`user_id`, `exercise_id`, `user_response`, `started_at`, `updated_at`)
                SELECT `user_id`, `exercise_id`, `user_response`, `started_at`, UTC_TIMESTAMP()
                FROM `user_writing_attempts`
                WHERE `Status` = 'IN_PROGRESS';

                DELETE FROM `user_writing_attempts`
                WHERE `Status` <> 'SUBMITTED';
                """);

            migrationBuilder.DropColumn(
                name: "Status",
                table: "user_writing_attempts");

            migrationBuilder.Sql("""
                UPDATE `user_writing_attempts`
                SET `overall_score` = COALESCE(`overall_score`, 0),
                    `llm_raw_response` = COALESCE(`llm_raw_response`, '');
                """);

            migrationBuilder.AlterColumn<decimal>(
                name: "overall_score",
                table: "user_writing_attempts",
                type: "decimal(3,1)",
                nullable: false,
                oldClrType: typeof(decimal),
                oldType: "decimal(3,1)",
                oldNullable: true);

            migrationBuilder.AlterColumn<string>(
                name: "llm_raw_response",
                table: "user_writing_attempts",
                type: "longtext",
                nullable: false,
                oldClrType: typeof(string),
                oldType: "longtext",
                oldNullable: true)
                .Annotation("MySql:CharSet", "utf8mb4")
                .OldAnnotation("MySql:CharSet", "utf8mb4");
        }
    }
}
