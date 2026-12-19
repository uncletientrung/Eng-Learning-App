using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace EnglishLearning.DAL.Data.Migrations
{
    /// <inheritdoc />
    public partial class AddListeningAttemptStatus : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "Status",
                table: "user_listening_attempts",
                type: "varchar(30)",
                maxLength: 30,
                nullable: false,
                defaultValue: "SUBMITTED");

            migrationBuilder.AddColumn<string>(
                name: "mode",
                table: "user_listening_attempts",
                type: "varchar(20)",
                maxLength: 20,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "progress",
                table: "user_listening_attempts",
                type: "text",
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "active_test_id",
                table: "user_listening_attempts",
                type: "int",
                nullable: true,
                computedColumnSql: "(CASE WHEN `Status` = 'IN_PROGRESS' THEN `listeningtest_id` ELSE NULL END)",
                stored: true);

            migrationBuilder.CreateIndex(
                name: "IX_listening_one_active_attempt",
                table: "user_listening_attempts",
                columns: new[] { "user_id", "active_test_id", "mode" },
                unique: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(
                name: "IX_listening_one_active_attempt",
                table: "user_listening_attempts");

            migrationBuilder.DropColumn(
                name: "active_test_id",
                table: "user_listening_attempts");

            migrationBuilder.DropColumn(
                name: "progress",
                table: "user_listening_attempts");

            migrationBuilder.DropColumn(
                name: "mode",
                table: "user_listening_attempts");

            migrationBuilder.DropColumn(
                name: "Status",
                table: "user_listening_attempts");
        }
    }
}
