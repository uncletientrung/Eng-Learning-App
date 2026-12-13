using Microsoft.EntityFrameworkCore;
using System.Data;

namespace EnglishLearning.DAL.Data;
using EnglishLearning.DAL.Entities;
using Microsoft.EntityFrameworkCore.ChangeTracking;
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
    public DbSet<UserWritingAttempt> UserWritingAttempts => Set<UserWritingAttempt>();
    public DbSet<UserWritingCriterionScore> UserWritingCriterionScores => Set<UserWritingCriterionScore>();
    public DbSet<Word> Words => Set<Word>();
    public DbSet<WritingExercise> WritingExercises => Set<WritingExercise>();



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
        modelBuilder.Entity<ReadingTest>().HasData(
            new ReadingTest 
            { 
                Id = 1, 
                Title = "Cambridge 20 - Test 1", 
                Level = "Hard", 
                CreatedAt = new DateTime(2026, 10, 31) // Gắn cứng ngày tạo
            }
        );

    modelBuilder.Entity<ReadingExercise>().HasData(
        new ReadingExercise 
        { 
            Id = 1, 
            ReadingTestId = 1,
            CreatedAt = new DateTime(2026, 11, 2), // Thêm dòng này (Năm, Tháng, Ngày)

            //[cite: 2]
            Content = """<h2><strong>The kākāpō</strong></h2><p>The kākāpō is a nocturnal, flightless parrot that is critically endangered and one of New Zealand’s unique treasures</p><p>The kākāpō, also known as the owl parrot, is a large, forest-dwelling bird, with a pale owl-like face. Up to 64 cm in length, it has predominantly yellow-green feathers, forward-facing eyes, a large grey beak, large blue feet, and relatively short wings and tail. It is the world’s only flightless parrot, and is also possibly one of the world’s longest-living birds, with a reported lifespan of up to 100 years.</p><p>Kākāpō are solitary birds and tend to occupy the same home range for many years. They forage on the ground and climb high into trees. They often leap from trees and flap their wings, but at best manage a controlled descent to the ground. They are entirely vegetarian, with their diet including the leaves, roots and bark of trees as well as bulbs, and fern fronds.</p><p>Kākāpō breed in summer and autumn, but only in years when food is plentiful. Males play no part in incubation or chick-rearing – females alone incubate eggs and feed the chicks. The 1–4 eggs are laid in soil, which is repeatedly turned over before and during incubation. The female kākāpō has to spend long periods away from the nest searching for food, which leaves the unattended eggs and chicks particularly vulnerable to predators.</p><p>Before humans arrived, kākāpō were common throughout New Zealand’s forests. However, this all changed with the arrival of the first Polynesian settlers about 700 years ago. For the early settlers, the flightless kākāpō was easy prey. They ate its meat and used its feathers to make soft cloaks. With them came the Polynesian dog and rat, which also preyed on kākāpō. By the time European colonisers arrived in the early 1800s, kākāpō had become confined to the central North Island and forested parts of the South Island. The fall in kākāpō numbers was accelerated by European colonisation. A great deal of habitat was lost through forest clearance, and introduced species such as deer depleted the remaining forests of food. Other predators such as cats, stoats and two more species of rat were also introduced. The kākāpō were in serious trouble.</p><p>In 1894, the New Zealand government launched its first attempt to save the kākāpō. Conservationist Richard Henry led an effort to relocate several hundred of the birds to predator-free Resolution Island in Fiordland. Unfortunately, the island didn’t remain predator free – stoats arrived within six years, eventually destroying the kākāpō population. By the mid-1900s, the kākāpō was practically a lost species. Only a few clung to life in the most isolated parts of New Zealand.</p><p>From 1949 to 1973, the newly formed New Zealand Wildlife Service made over 60 expeditions to find kākāpō, focusing mainly on Fiordland. Six were caught, but there were no females amongst them and all but one died within a few months of captivity. In 1974, a new initiative was launched, and by 1977, 18 more kākāpō were found in Fiordland. However, there were still no females. In 1977, a large population of males was spotted in Rakiura – a large island free from stoats, ferrets and weasels. There were about 200 individuals, and in 1980 it was confirmed females were also present. These birds have been the foundation of all subsequent work in managing the species.</p><p>Unfortunately, predation by feral cats on Rakiura Island led to a rapid decline in kākāpō numbers. As a result, during 1980-97, the surviving population was evacuated to three island sanctuaries: Codfish Island, Maud Island and Little Barrier Island. However, breeding success was hard to achieve. Rats were found to be a major predator of kākāpō chicks and an insufficient number of chicks survived to offset adult mortality. By 1995, although at least 12 chicks had been produced on the islands, only three had survived. The kākāpō population had dropped to 51 birds. The critical situation prompted an urgent review of kākāpō management in New Zealand.</p><p>In 1996, a new Recovery Plan was launched, together with a specialist advisory group called the Kākāpō Scientific and Technical Advisory Committee and a higher amount of funding. Renewed steps were taken to control predators on the three islands. Cats were eradicated from Little Barrier Island in 1980, and possums were eradicated from Codfish Island by 1986. However, the population did not start to increase until rats were removed from all three islands, and the birds were more intensively managed. This involved moving the birds between islands, supplementary feeding of adults and rescuing and hand-raising any failing chicks.</p><p>After the first five years of the Recovery Plan, the population was on target. By 2000, five new females had been produced, and the total population had grown to 62 birds. For the first time, there was cautious optimism for the future of kākāpō and by June 2020, a total of 210 birds was recorded.</p><p>Today, kākāpō management continues to be guided by the kākāpō Recovery Plan. Its key goals are: minimise the loss of genetic diversity in the kākāpō population, restore or maintain sufficient habitat to accommodate the expected increase in the kākāpō population, and ensure stakeholders continue to be fully engaged in the preservation of the species.</p>""", 
        },
        new ReadingExercise 
        { 
            Id = 2, 
            ReadingTestId = 1,
            CreatedAt = new DateTime(2026, 11, 2), // Thêm dòng này (Năm, Tháng, Ngày)

            //[cite: 3]
            Content = """<h2 class="text-2xl font-bold text-[#1a1a12]">Bài chưa có nội dung</h2>""", 
        },
        new ReadingExercise 
        { 
            Id = 3, 
            ReadingTestId = 1,
            CreatedAt = new DateTime(2026, 11, 2) ,// Thêm dòng này (Năm, Tháng, Ngày)

            //[cite: 4]
            Content = """<h2><b>How stress affects our judgement</b></h2><p>Some of the most important decisions of our lives occur while we’re feeling stressed and anxious. From medical decisions to financial and professional ones, we are all sometimes required to weigh up information under stressful conditions. But do we become better or worse at processing and using information under such circumstances?</p><p>My colleague and I, both neuroscientists, wanted to investigate how the mind operates under stress, so we visited some local fire stations. Firefighters’ workdays vary quite a bit. Some are pretty relaxed; they’ll spend their time washing the truck, cleaning equipment, cooking meals and reading. Other days can be hectic, with numerous life-threatening incidents to attend to; they’ll enter burning homes to rescue trapped residents, and assist with medical emergencies. These ups and downs presented the perfect setting for an experiment on how people’s ability to use information changes when they feel under pressure.</p><p>We found that perceived threat acted as a trigger for a stress reaction that made the task of processing information easier for the firefighters - but only as long as it conveyed bad news.</p><p>This is how we arrived at these results. We asked the firefighters to estimate their likelihood of experiencing 40 different adverse events in their life, such as being involved in an accident or becoming a victim of card fraud. We then gave them either good news (that their likelihood of experiencing these events was lower than they’d thought) or bad news (that it was higher) and asked them to provide new estimates.</p><p>People are normally quite optimistic - they will ignore bad news and embrace the good. This is what happened when the firefighters were relaxed; but when they were under stress, a different pattern emerged. Under these conditions, they became hyper-vigilant to bad news, even when it had nothing to do with their job (such as learning that the likelihood of card fraud was higher than they’d thought), and altered their beliefs in response. In contrast, stress didn’t change how they responded to good news (such as learning that the likelihood of card fraud was lower than they’d thought).</p><p>Back in our lab, we observed the same pattern in students who were told they had to give a surprise public speech, which would be judged by a panel, recorded and posted online. Sure enough, their cortisol levels spiked, their heart rates went up and they suddenly became better at processing unrelated, yet alarming, information about rates of disease and violence.</p><p>When we experience stressful events, a physiological change is triggered that causes us to take in warnings and focus on what might go wrong. Brain imaging reveals that this ’switch’ is related to a sudden boost in a neural signal important for learning, specifically in response to unexpected warning signs, such as faces expressing fear.</p><p>Such neural engineering could have helped prehistoric humans to survive. When our ancestors found themselves surrounded by hungry animals, they would have benefited from an increased ability to learn about hazards. In a safe environment, however, it would have been wasteful to be on high alert constantly. So, a neural switch that automatically increases or decreases our ability to process warnings in response to changes in our environment could have been useful. In fact, people with clinical depression and anxiety seem unable to switch away from a state in which they absorb all the negative messages around them.</p><p>It is also important to realise that stress travels rapidly from one person to the next. If a co-worker is stressed, we are more likely to tense up and feel stressed ourselves. We don’t even need to be in the same room with someone for their emotions to influence our behaviour. Studies show that if we observe positive feeds on social media, such as images of a pink sunset, we are more likely to post uplifting messages ourselves. If we observe negative posts, such as complaints about a long queue at the coffee shop, we will in turn create more negative posts.</p><p>In some ways, many of us now live as if we are in danger, constantly ready to tackle demanding emails and text messages, and respond to news alerts and comments on social media. Repeatedly checking your phone, according to a survey conducted by the American Psychological Association, is related to stress. In other words, a pre-programmed physiological reaction, which evolution has equipped us with to help us avoid famished predators, is now being triggered by an online post. Social media posting, according to one study, raises your pulse, makes you sweat, and enlarges your pupils more than most daily activities.</p><p>The fact that stress increases the likelihood that we will focus more on alarming messages, together with the fact that it spreads extremely rapidly, can create collective fear that is not always justified. After a stressful public event, such as a natural disaster or major financial crash, there is often a wave of alarming information in traditional and social media, which individuals become very aware of. But that has the effect of exaggerating existing danger. And so, a reliable pattern emerges - stress is triggered, spreading from one person to the next, which temporarily enhances the likelihood that people will take in negative reports, which increases stress further. As a result, trips are cancelled, even if the disaster took place across the globe; stocks are sold, even when holding on is the best thing to do.</p><p>The good news, however, is that positive emotions, such as hope, are contagious too, and are powerful in inducing people to act to find solutions. Being aware of the close relationship between people’s emotional state and how they process information can help us frame our messages more effectively and become conscientious agents of change.</p>""", 
        }
    );
    }
}
