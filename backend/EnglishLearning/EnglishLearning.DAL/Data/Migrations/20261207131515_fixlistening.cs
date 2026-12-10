using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace EnglishLearning.DAL.Data.Migrations
{
    /// <inheritdoc />
    public partial class fixlistening : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_listening_exercises_topics_topic_id",
                table: "listening_exercises");

            migrationBuilder.AlterColumn<int>(
                name: "topic_id",
                table: "listening_exercises",
                type: "int",
                nullable: true,
                oldClrType: typeof(int),
                oldType: "int");

            migrationBuilder.AddForeignKey(
                name: "FK_listening_exercises_topics_topic_id",
                table: "listening_exercises",
                column: "topic_id",
                principalTable: "topics",
                principalColumn: "Id");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_listening_exercises_topics_topic_id",
                table: "listening_exercises");

            migrationBuilder.AlterColumn<int>(
                name: "topic_id",
                table: "listening_exercises",
                type: "int",
                nullable: false,
                defaultValue: 0,
                oldClrType: typeof(int),
                oldType: "int",
                oldNullable: true);

            migrationBuilder.AddForeignKey(
                name: "FK_listening_exercises_topics_topic_id",
                table: "listening_exercises",
                column: "topic_id",
                principalTable: "topics",
                principalColumn: "Id",
                onDelete: ReferentialAction.Cascade);
        }
    }
}
