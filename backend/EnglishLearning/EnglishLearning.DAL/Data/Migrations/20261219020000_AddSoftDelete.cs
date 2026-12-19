using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace EnglishLearning.DAL.Data.Migrations
{
    /// <inheritdoc />
    public partial class AddSoftDelete : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<DateTime>(
                name: "deleted_at",
                table: "grammar_categories",
                type: "datetime(6)",
                nullable: true);

            migrationBuilder.AddColumn<DateTime>(
                name: "deleted_at",
                table: "grammar_sections",
                type: "datetime(6)",
                nullable: true);

            migrationBuilder.AddColumn<DateTime>(
                name: "deleted_at",
                table: "idioms",
                type: "datetime(6)",
                nullable: true);

            migrationBuilder.AddColumn<DateTime>(
                name: "deleted_at",
                table: "listening_exercises",
                type: "datetime(6)",
                nullable: true);

            migrationBuilder.AddColumn<DateTime>(
                name: "deleted_at",
                table: "listening_questions",
                type: "datetime(6)",
                nullable: true);

            migrationBuilder.AddColumn<DateTime>(
                name: "deleted_at",
                table: "Listening_Test",
                type: "datetime(6)",
                nullable: true);

            migrationBuilder.AddColumn<DateTime>(
                name: "deleted_at",
                table: "reading_exercises",
                type: "datetime(6)",
                nullable: true);

            migrationBuilder.AddColumn<DateTime>(
                name: "deleted_at",
                table: "reading_questions",
                type: "datetime(6)",
                nullable: true);

            migrationBuilder.AddColumn<DateTime>(
                name: "deleted_at",
                table: "Reading_Test",
                type: "datetime(6)",
                nullable: true);

            migrationBuilder.AddColumn<DateTime>(
                name: "deleted_at",
                table: "speaking_exercises",
                type: "datetime(6)",
                nullable: true);

            migrationBuilder.AddColumn<DateTime>(
                name: "deleted_at",
                table: "topics",
                type: "datetime(6)",
                nullable: true);

            migrationBuilder.AddColumn<DateTime>(
                name: "deleted_at",
                table: "translation_exercises",
                type: "datetime(6)",
                nullable: true);

            migrationBuilder.AddColumn<DateTime>(
                name: "deleted_at",
                table: "words",
                type: "datetime(6)",
                nullable: true);

            migrationBuilder.AddColumn<DateTime>(
                name: "deleted_at",
                table: "writing_exercises",
                type: "datetime(6)",
                nullable: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "deleted_at",
                table: "grammar_categories");

            migrationBuilder.DropColumn(
                name: "deleted_at",
                table: "grammar_sections");

            migrationBuilder.DropColumn(
                name: "deleted_at",
                table: "idioms");

            migrationBuilder.DropColumn(
                name: "deleted_at",
                table: "listening_exercises");

            migrationBuilder.DropColumn(
                name: "deleted_at",
                table: "listening_questions");

            migrationBuilder.DropColumn(
                name: "deleted_at",
                table: "Listening_Test");

            migrationBuilder.DropColumn(
                name: "deleted_at",
                table: "reading_exercises");

            migrationBuilder.DropColumn(
                name: "deleted_at",
                table: "reading_questions");

            migrationBuilder.DropColumn(
                name: "deleted_at",
                table: "Reading_Test");

            migrationBuilder.DropColumn(
                name: "deleted_at",
                table: "speaking_exercises");

            migrationBuilder.DropColumn(
                name: "deleted_at",
                table: "topics");

            migrationBuilder.DropColumn(
                name: "deleted_at",
                table: "translation_exercises");

            migrationBuilder.DropColumn(
                name: "deleted_at",
                table: "words");

            migrationBuilder.DropColumn(
                name: "deleted_at",
                table: "writing_exercises");
        }
    }
}
