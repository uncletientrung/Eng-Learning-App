using EnglishLearning.DAL.Data;
using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.EntityFrameworkCore.Migrations;

namespace EnglishLearning.DAL.Migrations;

[DbContext(typeof(AppDbContext))]
[Migration("20261205000000_UniqueSpeakingDraft")]
public partial class UniqueSpeakingDraft : Migration
{
    protected override void Up(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.Sql("""
            UPDATE `user_speaking_attempts` AS attempt
            JOIN (
                SELECT `user_id`, `exercise_id`, MAX(`Id`) AS `keep_id`
                FROM `user_speaking_attempts`
                WHERE `Status` = 'IN_PROGRESS'
                GROUP BY `user_id`, `exercise_id`
                HAVING COUNT(*) > 1
            ) AS duplicates
                ON attempt.`user_id` = duplicates.`user_id`
                AND attempt.`exercise_id` = duplicates.`exercise_id`
            SET attempt.`Status` = 'ABANDONED',
                attempt.`completed_at` = UTC_TIMESTAMP()
            WHERE attempt.`Status` = 'IN_PROGRESS'
                AND attempt.`Id` <> duplicates.`keep_id`;
            """);

        migrationBuilder.Sql("""
            ALTER TABLE `user_speaking_attempts`
                ADD COLUMN `active_exercise_id` int GENERATED ALWAYS AS
                    (CASE WHEN `Status` = 'IN_PROGRESS' THEN `exercise_id` ELSE NULL END) STORED,
                ADD UNIQUE INDEX `IX_speaking_one_active_attempt`
                    (`user_id`, `active_exercise_id`);
            """);
    }

    protected override void Down(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.Sql("""
            ALTER TABLE `user_speaking_attempts`
                DROP INDEX `IX_speaking_one_active_attempt`,
                DROP COLUMN `active_exercise_id`;
            """);
    }
}
