using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace EnglishLearning.DAL.Data.Migrations
{
    /// <inheritdoc />
    public partial class removelevelexercise : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "Level",
                table: "reading_exercises");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "Level",
                table: "reading_exercises",
                type: "varchar(2)",
                maxLength: 2,
                nullable: false,
                defaultValue: "")
                .Annotation("MySql:CharSet", "utf8mb4");

            migrationBuilder.UpdateData(
                table: "reading_exercises",
                keyColumn: "Id",
                keyValue: 1,
                column: "Level",
                value: "");

            migrationBuilder.UpdateData(
                table: "reading_exercises",
                keyColumn: "Id",
                keyValue: 2,
                column: "Level",
                value: "");

            migrationBuilder.UpdateData(
                table: "reading_exercises",
                keyColumn: "Id",
                keyValue: 3,
                column: "Level",
                value: "");
        }
    }
}
