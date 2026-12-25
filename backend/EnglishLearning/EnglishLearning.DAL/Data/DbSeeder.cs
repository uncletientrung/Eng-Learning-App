
using Microsoft.EntityFrameworkCore;
using EnglishLearning.DAL.Data.Seeders;

namespace EnglishLearning.DAL.Data;

public static class DbSeeder
{
    public static async Task SeedAsync(
        AppDbContext context,
        CancellationToken cancellationToken = default)
    {
        /* 
        * AppDbContext: db, DbSeeder: điều phối, Seeder: Dữ liệu
        * Program.cs -> AppDbContext -> Migration -> DbSeeder -> Seeder
        * Database đã được migrate trước khi gọi hàm này.
        */
        await context.Database.ExecuteSqlRawAsync(
            "ALTER TABLE `words` ADD COLUMN IF NOT EXISTS `is_active` TINYINT(1) NOT NULL DEFAULT 1",
            cancellationToken);

        await using var transaction = await context.Database.BeginTransactionAsync(cancellationToken);

        // Users survive catalog edits, so even deleting every vocabulary set must not
        // restore the sample catalog on the next startup. Seed it only on first setup.
        var initializeVocabulary = !await context.Users.AnyAsync(cancellationToken)
            && !await context.Topics.IgnoreQueryFilters().AnyAsync(t => t.ModuleType == "VOCABULARY", cancellationToken);

        // Thành ngữ cũng chỉ nạp dữ liệu mẫu lần đầu, để mục admin đã sửa hoặc đổi tên không bị tạo lại.
        var initializeIdioms = !await context.Topics.IgnoreQueryFilters().AnyAsync(t => t.ModuleType == "IDIOM", cancellationToken);

        // Các seeder tính cả dữ liệu đã xóa, để mục admin đã xóa không bị tạo lại khi khởi động.
        await GrammarSeeder.SeedAsync(context, cancellationToken);
        await UserSeeder.SeedAsync(context, cancellationToken);
        await PaymentOrderSeeder.SeedAsync(context, cancellationToken);
        await DemoLearnerSeeder.SeedAsync(context, cancellationToken);
        var topicIds = await TopicSeeder.SeedAsync(context, cancellationToken, initializeVocabulary, initializeIdioms);
        if (initializeIdioms)
            await IdiomSeeder.SeedAsync(context, topicIds, cancellationToken);
        await TranslationExerciseSeeder.SeedAsync(context, cancellationToken);
        await ListeningTestSeeder.SeedAsync(context);
        await ReadingTestSeeder.SeedAsync(context, cancellationToken);
        await ReadingTaskSeeder.SeedAsync(context, cancellationToken);
        if (initializeVocabulary)
            await WordSeeder.SeedAsync(context, topicIds, cancellationToken);
        await SpeakingExerciseSeeder.SeedAsync(context, topicIds, cancellationToken);
        await WritingTaskSeeder.SeedAsync(context, topicIds, cancellationToken);

        await transaction.CommitAsync(cancellationToken);
    }
}

