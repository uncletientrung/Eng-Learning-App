using Microsoft.EntityFrameworkCore;
using System.Data;

namespace EnglishLearning.DAL.Data;
using EnglishLearning.DAL.Entities;
using Microsoft.EntityFrameworkCore.ChangeTracking;
using Microsoft.EntityFrameworkCore.Diagnostics;
using System.Linq.Expressions;
using System.Text.Json;

public class AppDbContext : DbContext
{
    public AppDbContext(DbContextOptions<AppDbContext> options)
        : base(options)
    {
    }

    // Các DbSet<Entity> của bạn đặt ở đây
    public DbSet<GrammarCategory> GrammarCategories => Set<GrammarCategory>();
    public DbSet<GrammarSection> GrammarSections => Set<GrammarSection>();
    public DbSet<Idiom> Idioms => Set<Idiom>();
    public DbSet<ListeningTest> ListeningTests => Set<ListeningTest>();
    public DbSet<ListeningExercise> ListeningExercises => Set<ListeningExercise>();
    public DbSet<ListeningFillBlankAnswer> ListeningFillBlankAnswers => Set<ListeningFillBlankAnswer>();
    public DbSet<ListeningQuestion> ListeningQuestions => Set<ListeningQuestion>();
    public DbSet<ListeningQuestionOption> ListeningQuestionOptions => Set<ListeningQuestionOption>();
    public DbSet<ReadingExercise> ReadingExercises => Set<ReadingExercise>();
    public DbSet<ReadingFillBlankAnswer> ReadingFillBlankAnswers => Set<ReadingFillBlankAnswer>();
    public DbSet<ReadingTest> ReadingTests => Set<ReadingTest>();
    public DbSet<ReadingQuestion> ReadingQuestions => Set<ReadingQuestion>();
    public DbSet<ReadingQuestionOption> ReadingQuestionOptions => Set<ReadingQuestionOption>();
    public DbSet<SpeakingCriterionScore> SpeakingCriterionScores => Set<SpeakingCriterionScore>();
    public DbSet<SpeakingExercise> SpeakingExercises => Set<SpeakingExercise>();
    public DbSet<SpeakingQuestion> SpeakingQuestions => Set<SpeakingQuestion>();
    public DbSet<Topic> Topics => Set<Topic>();
    public DbSet<TranslationExercise> TranslationExercises => Set<TranslationExercise>();
    public DbSet<TranslationExerciseContent> TranslationExerciseContents => Set<TranslationExerciseContent>();
    public DbSet<User> Users => Set<User>();
    public DbSet<PaymentOrder> PaymentOrders => Set<PaymentOrder>();
    public DbSet<LearningPackage> LearningPackages => Set<LearningPackage>();
    public DbSet<UserListeningAnswer> UserListeningAnswers => Set<UserListeningAnswer>();
    public DbSet<UserListeningAttempt> UserListeningAttempts => Set<UserListeningAttempt>();
    public DbSet<UserReadingAnswer> UserReadingAnswers => Set<UserReadingAnswer>();
    public DbSet<UserReadingAttempt> UserReadingAttempts => Set<UserReadingAttempt>();
    public DbSet<UserSpeakingAnswer> UserSpeakingAnswers => Set<UserSpeakingAnswer>();
    public DbSet<UserSpeakingAttempt> UserSpeakingAttempts => Set<UserSpeakingAttempt>();
    public DbSet<UserTranslationAttempt> UserTranslationAttempts => Set<UserTranslationAttempt>();
    public DbSet<UserTranslationContentProgress> UserTranslationContentProgresses => Set<UserTranslationContentProgress>();
    public DbSet<UserWordProgress> UserWordProgresses => Set<UserWordProgress>();
    public DbSet<UserIdiomProgress> UserIdiomProgresses => Set<UserIdiomProgress>();
    public DbSet<UserWritingAttempt> UserWritingAttempts => Set<UserWritingAttempt>();
    public DbSet<UserWritingCriterionScore> UserWritingCriterionScores => Set<UserWritingCriterionScore>();
    public DbSet<Word> Words => Set<Word>();
    public DbSet<WritingExercise> WritingExercises => Set<WritingExercise>();



    // Truy vấn lịch sử bài nộp chủ động dùng IgnoreQueryFilters() nên không cần cảnh báo này.
    protected override void OnConfiguring(DbContextOptionsBuilder optionsBuilder) =>
        optionsBuilder.ConfigureWarnings(warnings => warnings.Ignore(
            CoreEventId.PossibleIncorrectRequiredNavigationWithQueryFilterInteractionWarning));

    public override int SaveChanges(bool acceptAllChangesOnSuccess)
    {
        KeepTimestamps();
        return base.SaveChanges(acceptAllChangesOnSuccess);
    }

    public override Task<int> SaveChangesAsync(
        bool acceptAllChangesOnSuccess, CancellationToken cancellationToken = default)
    {
        KeepTimestamps();
        return base.SaveChangesAsync(acceptAllChangesOnSuccess, cancellationToken);
    }

    // Các cột timestamp (created_at, started_at...) trong MySQL có ON UPDATE CURRENT_TIMESTAMP, nên sửa
    // bất kỳ cột nào khác cũng làm đổi giờ. Luôn ghi lại giá trị đang có để giờ không bị đổi.
    private void KeepTimestamps()
    {
        foreach (var entry in ChangeTracker.Entries().Where(e => e.State == EntityState.Modified))
        {
            foreach (var property in entry.Properties)
            {
                if (property.Metadata.GetColumnType() == "timestamp" && !property.Metadata.IsNullable)
                    property.IsModified = true;
            }
        }
    }

    public void SoftDelete(ISoftDeletable entity)
    {
        entity.DeletedAt = DateTime.UtcNow;
        Entry(entity).State = EntityState.Modified;
    }

    public void SoftDelete(IEnumerable<ISoftDeletable> entities)
    {
        foreach (var entity in entities) SoftDelete(entity);
    }

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);

        modelBuilder.Entity<User>()
            .Property(u => u.CurrentStreak)
            .HasDefaultValue(0);

        modelBuilder.Entity<User>()
            .Property(user => user.PremiumPlanCode)
            .HasMaxLength(64);

        modelBuilder.Entity<LearningPackage>()
            .HasIndex(package => package.Code)
            .IsUnique();

        modelBuilder.Entity<LearningPackage>()
            .Property(package => package.DisplayBadge)
            .HasDefaultValue(LearningPackageBadges.Standard);

        modelBuilder.Entity<LearningPackage>()
            .ToTable(table =>
            {
                table.HasCheckConstraint(
                    "CK_learning_packages_PackageType",
                    "`PackageType` IN ('SINGLE_SKILL', 'MULTI_SKILL')");
                table.HasCheckConstraint(
                    "CK_learning_packages_DisplayBadge",
                    "`DisplayBadge` IN ('STANDARD', 'POPULAR', 'BEST_VALUE')");
            });

        modelBuilder.Entity<PaymentOrder>()
            .HasIndex(order => order.TransferContent)
            .IsUnique();

        modelBuilder.Entity<PaymentOrder>()
            .HasIndex(order => order.ProviderTransactionReference)
            .IsUnique();

        modelBuilder.Entity<PaymentOrder>()
            .Property(order => order.PaymentProvider)
            .HasDefaultValue(PaymentOrder.ManualProvider);

        modelBuilder.Entity<PaymentOrder>()
            .ToTable(table => table.HasCheckConstraint(
                "CK_payment_orders_PaymentProvider",
                "`PaymentProvider` IN ('MANUAL', 'VNPAY')"));

        modelBuilder.Entity<PaymentOrder>()
            .HasIndex(order => new { order.Status, order.CreatedAtUtc });

        modelBuilder.Entity<PaymentOrder>()
            .HasOne(order => order.User)
            .WithMany()
            .HasForeignKey(order => order.UserId)
            .OnDelete(DeleteBehavior.Restrict);

        modelBuilder.Entity<PaymentOrder>()
            .HasOne(order => order.ReviewedByUser)
            .WithMany()
            .HasForeignKey(order => order.ReviewedByUserId)
            .OnDelete(DeleteBehavior.SetNull);

        modelBuilder.Entity<Topic>()
            .Property(t => t.IsActive)
            .HasDefaultValue(true);

        modelBuilder.Entity<Idiom>()
            .Property(idiom => idiom.IsActive)
            .HasDefaultValue(true);

        modelBuilder.Entity<GrammarCategory>().Property(category => category.IsActive).HasDefaultValue(true);
        modelBuilder.Entity<GrammarSection>().Property(section => section.IsActive).HasDefaultValue(true);

        modelBuilder.Entity<TranslationExercise>()
            .Property(exercise => exercise.Status)
            .HasDefaultValue("PUBLISHED");

        modelBuilder.Entity<TranslationExerciseContent>()
            .Property(content => content.Status)
            .HasDefaultValue("PUBLISHED");


        modelBuilder.Entity<Word>()
            .Property(w => w.IsActive)
            .HasDefaultValue(true);

        // Writing
        modelBuilder.Entity<WritingExercise>() // Cấu hình entity WritingExercise
            .HasOne(e => e.Topic) // Mỗi bài tập viết liên kết với một Topic
            .WithMany() // Một Topic có thể liên kết với nhiều bài tập viết
            .HasForeignKey(e => e.TopicId) // Cột TopicId là khóa ngoại.
            .OnDelete(DeleteBehavior.Restrict); // Ngăn xóa Topic nếu vẫn còn bài tập viết tham chiếu đến nó.

        modelBuilder.Entity<WritingExercise>()
            .Property(e => e.Status)
            .HasDefaultValue("PUBLISHED");

        modelBuilder.Entity<UserWritingAttempt>()
            .HasOne(a => a.User)
            .WithMany()
            .HasForeignKey(a => a.UserId)
            .OnDelete(DeleteBehavior.Restrict);

        modelBuilder.Entity<UserWritingAttempt>()
            .HasOne(a => a.Exercise)
            .WithMany()
            .HasForeignKey(a => a.ExerciseId)
            .OnDelete(DeleteBehavior.Restrict);

        modelBuilder.Entity<UserWritingAttempt>()
            .Property(attempt => attempt.Status)
            .HasDefaultValue("SUBMITTED");

        modelBuilder.Entity<UserWritingAttempt>()
            .Property<int?>("ActiveExerciseId")
            .HasColumnName("active_exercise_id")
            .HasComputedColumnSql(
                "(CASE WHEN `Status` = 'IN_PROGRESS' THEN `exercise_id` ELSE NULL END)",
                stored: true);

        modelBuilder.Entity<UserWritingAttempt>()
            .HasIndex("UserId", "ActiveExerciseId")
            .IsUnique()
            .HasDatabaseName("IX_writing_one_active_attempt");

        modelBuilder.Entity<UserListeningAttempt>()
            .Property(attempt => attempt.Status)
            .HasDefaultValue("SUBMITTED");

        modelBuilder.Entity<UserListeningAttempt>()
            .Property<int?>("ActiveTestId")
            .HasColumnName("active_test_id")
            .HasComputedColumnSql(
                "(CASE WHEN `Status` = 'IN_PROGRESS' THEN `listeningtest_id` ELSE NULL END)",
                stored: true);

        // Mỗi người chỉ có một bài đang làm dở cho mỗi cách làm của một đề.
        modelBuilder.Entity<UserListeningAttempt>()
            .HasIndex("UserId", "ActiveTestId", "Mode")
            .IsUnique()
            .HasDatabaseName("IX_listening_one_active_attempt");
        modelBuilder.Entity<UserListeningAttempt>().HasIndex(attempt => attempt.UserId);

        modelBuilder.Entity<UserReadingAttempt>()
            .Property(attempt => attempt.Status)
            .HasDefaultValue("SUBMITTED");

        modelBuilder.Entity<UserReadingAttempt>()
            .Property<int?>("ActiveTestId")
            .HasColumnName("active_test_id")
            .HasComputedColumnSql(
                "(CASE WHEN `Status` = 'IN_PROGRESS' THEN `readingtest_id` ELSE NULL END)",
                stored: true);

        // Mỗi người chỉ có một bài đang làm dở cho mỗi cách làm của một đề.
        modelBuilder.Entity<UserReadingAttempt>()
            .HasIndex("UserId", "ActiveTestId", "Mode")
            .IsUnique()
            .HasDatabaseName("IX_reading_one_active_attempt");
        modelBuilder.Entity<UserReadingAttempt>().HasIndex(attempt => attempt.UserId);

        modelBuilder.Entity<UserTranslationAttempt>()
            .HasOne(attempt => attempt.Content)
            .WithMany()
            .HasForeignKey(attempt => attempt.ContentId)
            .OnDelete(DeleteBehavior.SetNull);

        modelBuilder.Entity<UserTranslationContentProgress>()
            .HasIndex(progress => new { progress.UserId, progress.ContentId })
            .IsUnique();

        modelBuilder.Entity<UserTranslationContentProgress>()
            .HasIndex(progress => progress.ExerciseId);

        modelBuilder.Entity<UserTranslationContentProgress>()
            .HasIndex(progress => new { progress.UserId, progress.IsCompleted, progress.ExerciseId });

        modelBuilder.Entity<UserIdiomProgress>()
            .HasIndex(progress => new { progress.UserId, progress.IdiomId })
            .IsUnique();

        modelBuilder.Entity<UserTranslationContentProgress>()
            .HasOne(progress => progress.User)
            .WithMany()
            .HasForeignKey(progress => progress.UserId)
            .OnDelete(DeleteBehavior.Cascade);

        modelBuilder.Entity<UserTranslationContentProgress>()
            .HasOne(progress => progress.Content)
            .WithMany()
            .HasForeignKey(progress => progress.ContentId)
            .OnDelete(DeleteBehavior.Cascade);

        modelBuilder.Entity<UserTranslationContentProgress>()
            .HasOne(progress => progress.Exercise)
            .WithMany()
            .HasForeignKey(progress => progress.ExerciseId)
            .OnDelete(DeleteBehavior.Cascade);

        modelBuilder.Entity<UserWritingCriterionScore>()
            .HasOne(s => s.Attempt)
            .WithMany(a => a.CriterionScores)
            .HasForeignKey(s => s.AttemptId)
            .OnDelete(DeleteBehavior.Cascade); // Khi xóa bản ghi cha, tự động xóa các bản ghi con liên quan.

        modelBuilder.Entity<UserWritingCriterionScore>()
            .HasIndex(s => new { s.AttemptId, s.CriterionCode })
            .IsUnique();


        // ==================== SPEAKING ====================
        // SpeakingExercise -> Topic
        modelBuilder.Entity<SpeakingExercise>()
            .HasOne(e => e.Topic)
            .WithMany()
            .HasForeignKey(e => e.TopicId)
            .OnDelete(DeleteBehavior.Restrict);

        // SpeakingQuestion -> SpeakingExercise // chỉ định collection
        modelBuilder.Entity<SpeakingQuestion>()
            .HasOne(q => q.Exercise)
            .WithMany(e => e.Questions)
            .HasForeignKey(q => q.ExerciseId)
            .HasPrincipalKey(e => e.Id);

        // UserSpeakingAttempt -> User
        modelBuilder.Entity<UserSpeakingAttempt>()
            .HasOne(a => a.User)
            .WithMany()
            .HasForeignKey(a => a.UserId);

        // UserSpeakingAttempt -> SpeakingExercise
        modelBuilder.Entity<UserSpeakingAttempt>()
            .HasOne(a => a.Exercise)
            .WithMany()
            .HasForeignKey(a => a.ExerciseId)
            .OnDelete(DeleteBehavior.Restrict);

        modelBuilder.Entity<SpeakingExercise>()
            .Property(e => e.IsActive)
            .HasDefaultValue(true);

        modelBuilder.Entity<ListeningTest>()
            .Property(t => t.IsActive)
            .HasDefaultValue(true);

        modelBuilder.Entity<ReadingTest>()
            .Property(t => t.IsActive)
            .HasDefaultValue(true);

        // UserSpeakingAnswer -> UserSpeakingAttempt
        modelBuilder.Entity<UserSpeakingAnswer>()
            .HasOne(a => a.Attempt)
            .WithMany(a => a.UserSpeakingAnswers)
            .HasForeignKey(a => a.AttemptId);

        // UserSpeakingAnswer -> SpeakingQuestion
        modelBuilder.Entity<UserSpeakingAnswer>()
            .HasOne(a => a.Question)
            .WithMany()
            .HasForeignKey(a => a.QuestionId)
            .OnDelete(DeleteBehavior.Restrict);

        modelBuilder.Entity<SpeakingCriterionScore>()
            .HasOne(s => s.Attempt)
            .WithMany(a => a.CriterionScores)
            .HasForeignKey(s => s.AttemptId)
            .OnDelete(DeleteBehavior.Cascade);

        modelBuilder.Entity<SpeakingCriterionScore>()
            .HasIndex(s => new { s.AttemptId, s.CriterionCode })
            .IsUnique();

        // Mỗi câu hỏi chỉ có một câu trả lời trong một lần làm bài
        modelBuilder.Entity<UserSpeakingAnswer>()
            .HasIndex(a => new { a.AttemptId, a.QuestionId })
            .IsUnique();
        
        

        // SpeakingQuestion: lưu danh sách cues dưới dạng JSON
        var cuesProperty = modelBuilder.Entity<SpeakingQuestion>() // Chuyển đổi qua lại giữa List<string> trong C# và chuỗi JSON trong DB.
            .Property(q => q.Cues)
            .HasColumnName("cues")
            .HasColumnType("json")
            .HasConversion(
                cues => cues == null
                    ? null
                    : JsonSerializer.Serialize(cues, (JsonSerializerOptions?)null),
                json => json == null
                    ? null
                    : JsonSerializer.Deserialize<List<string>>(
                        json,
                        (JsonSerializerOptions?)null) ?? new List<string>()
            );

        cuesProperty.Metadata.SetValueComparer( // Hướng dẫn EF Core so sánh, tính hash và tạo bản sao của danh sách để theo dõi thay đổi.
            new ValueComparer<List<string>?>(
                (a, b) => a == null
                    ? b == null
                    : b != null && a.SequenceEqual(b),
                a => a == null
                    ? 0
                    : a.Aggregate(
                        0,
                        (hash, item) => HashCode.Combine(hash, item.GetHashCode())),
                a => a == null
                    ? null
                    : a.ToList()
            )
            
            
        );

        foreach (var entityType in modelBuilder.Model.GetEntityTypes()
                     .Where(type => typeof(ISoftDeletable).IsAssignableFrom(type.ClrType)))
        {
            var entity = Expression.Parameter(entityType.ClrType, "entity");
            entityType.SetQueryFilter(Expression.Lambda(
                Expression.Equal(
                    Expression.Property(entity, nameof(ISoftDeletable.DeletedAt)),
                    Expression.Constant(null, typeof(DateTime?))),
                entity));
        }
    }
}
