using Microsoft.EntityFrameworkCore;
using EnglishLearning.DAL.Data;
using EnglishLearning.DAL.Entities;
using EnglishLearning.BLL.Interfaces;
using EnglishLearning.BLL.Services;
using EnglishLearning.DAL.Interfaces;
using EnglishLearning.DAL.Repositories;
using EnglishLearning.API.Services;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.IdentityModel.Tokens;
using System.Text;
using System.Security.Claims;
using EnglishLearning.BLL.Interfaces.Auth;
using EnglishLearning.BLL.Services.Auth;
using Microsoft.AspNetCore.Authentication;
DotNetEnv.Env.Load();
var builder = WebApplication.CreateBuilder(args);

if (string.IsNullOrWhiteSpace(builder.Configuration["Speaking:AudioStoragePath"]))
{
    builder.Configuration["Speaking:AudioStoragePath"] = Path.GetFullPath(
        Path.Combine(
            builder.Environment.ContentRootPath,
            "..",
            "..",
            "..",
            "frontend",
            "public",
            "assets",
            "speaking"));
}

builder.Services.AddControllers();
var jwtSigningKey = builder.Configuration["Jwt:SigningKey"];
if (string.IsNullOrWhiteSpace(jwtSigningKey) ||
    Encoding.UTF8.GetByteCount(jwtSigningKey) < 32)
{
    throw new InvalidOperationException(
        "Jwt:SigningKey phải được cấu hình và có tối thiểu 32 byte.");
}

var jwtIssuer = builder.Configuration["Jwt:Issuer"]
    ?? throw new InvalidOperationException("Thiếu cấu hình Jwt:Issuer.");
var jwtAudience = builder.Configuration["Jwt:Audience"]
    ?? throw new InvalidOperationException("Thiếu cấu hình Jwt:Audience.");

var authentication = builder.Services
    .AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
    .AddJwtBearer(options =>
    {
        options.TokenValidationParameters = new TokenValidationParameters
        {
            ValidateIssuer = true,
            ValidIssuer = jwtIssuer,
            ValidateAudience = true,
            ValidAudience = jwtAudience,
            ValidateIssuerSigningKey = true,
            IssuerSigningKey = new SymmetricSecurityKey(
                Encoding.UTF8.GetBytes(jwtSigningKey)),
            ValidateLifetime = true,
            ClockSkew = TimeSpan.FromSeconds(30)
        };
        options.Events = new JwtBearerEvents
        {
            // Token cũ của tài khoản đã bị khóa phải hết hiệu lực ngay.
            OnTokenValidated = async context =>
            {
                var users = context.HttpContext.RequestServices.GetRequiredService<IUserRepository>();
                if (!int.TryParse(context.Principal?.FindFirstValue(ClaimTypes.NameIdentifier), out var userId) ||
                    !await users.IsActiveAsync(userId))
                    context.Fail("Tài khoản đã bị khóa.");
            }
        };
    }).AddCookie("ExternalCookie", options =>
    {
        options.ExpireTimeSpan = TimeSpan.FromMinutes(5);
        options.Cookie.HttpOnly = true;
    });

var googleClientId = builder.Configuration["Authentication:Google:ClientId"];
var googleClientSecret = builder.Configuration["Authentication:Google:ClientSecret"];
if (!string.IsNullOrWhiteSpace(googleClientId) && !string.IsNullOrWhiteSpace(googleClientSecret))
{
    authentication.AddGoogle(options =>
    {
        options.ClientId = googleClientId;
        options.ClientSecret = googleClientSecret;
        options.SignInScheme = "ExternalCookie";
        options.ClaimActions.MapJsonKey("email_verified", "email_verified");
        options.ClaimActions.MapJsonKey("verified_email", "verified_email");
        
    });
}
builder.Services.AddAuthorization(options =>
{
    options.AddPolicy("VocabularyUser", policy => policy
        .RequireAuthenticatedUser()
        .RequireAssertion(context => int.TryParse(
            context.User.FindFirstValue(ClaimTypes.NameIdentifier), out var id) && id > 0));
    options.AddPolicy(PremiumAccessPolicies.Speaking, policy => policy
        .RequireAuthenticatedUser()
        .AddRequirements(new PremiumSkillRequirement(PremiumSkillCodes.Speaking)));
    options.AddPolicy(PremiumAccessPolicies.Writing, policy => policy
        .RequireAuthenticatedUser()
        .AddRequirements(new PremiumSkillRequirement(PremiumSkillCodes.Writing)));
    options.AddPolicy(PremiumAccessPolicies.Translation, policy => policy
        .RequireAuthenticatedUser()
        .AddRequirements(new PremiumSkillRequirement(PremiumSkillCodes.Translation)));
    options.AddPolicy(PremiumAccessPolicies.Reading, policy => policy
        .RequireAuthenticatedUser()
        .AddRequirements(new PremiumSkillRequirement(PremiumSkillCodes.Reading)));
    options.AddPolicy(PremiumAccessPolicies.Listening, policy => policy
        .RequireAuthenticatedUser()
        .AddRequirements(new PremiumSkillRequirement(PremiumSkillCodes.Listening)));
}); // Login ms cho dùng vocab (trang dashboard mà)
builder.Services.AddScoped<IAuthorizationHandler, PremiumSkillAuthorizationHandler>();
builder.Services.AddScoped<IPasswordHasher<User>, PasswordHasher<User>>();
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen();

// Đăng ký Repository
builder.Services.AddScoped<
    IWritingExerciseRepository,
    WritingExerciseRepository>();
builder.Services.AddScoped<IAdminRepository, AdminRepository>();
builder.Services.AddScoped<IAdminTranslationRepository, AdminTranslationRepository>();
builder.Services.AddScoped<IAdminUserRepository, AdminUserRepository>();
builder.Services.AddScoped<IPaymentOrderRepository, PaymentOrderRepository>();
builder.Services.AddScoped<ILearningPackageRepository, LearningPackageRepository>();
builder.Services.AddScoped<IAdminStatisticsRepository, AdminStatisticsRepository>();
builder.Services.AddScoped<IAdminTopicRepository, AdminTopicRepository>();
builder.Services.AddScoped<ITopicRepository, TopicRepository>();
builder.Services.AddScoped<IVocabularyRepository, VocabularyRepository>();
builder.Services.AddScoped<IAdminVocabularyRepository, AdminVocabularyRepository>();
builder.Services.AddScoped<IAdminIdiomRepository, AdminIdiomRepository>();
builder.Services.AddScoped<ISpeakingExerciseRepository, SpeakingExerciseRepository>();
builder.Services.AddScoped<IAdminSpeakingRepository, AdminSpeakingRepository>();
builder.Services.AddScoped<IGrammarRepository, GrammarRepository>();
builder.Services.AddScoped<IReadingTestRepository, ReadingTestRepository>();
builder.Services.AddScoped<IReadingExerciseRepository, ReadingExerciseRepository>();
builder.Services.AddScoped<IReadingQuestionRepository,ReadingQuestionRepository>();
builder.Services.AddScoped<IReadingQuestionOptionRepository, ReadingQuestionOptionRepository>();
builder.Services.AddScoped<IReadingFillBlankRepository, ReadingFillBlankRepository>();
builder.Services.AddScoped<IUserReadingAttemptRepository, UserReadingAttemptRepository>();
builder.Services.AddScoped<IUserRepository, UserRepository>();
builder.Services.AddScoped<IListeningTestRepository,ListeningTestRepository>();
builder.Services.AddScoped<IListeningExerciseRepository,ListeningExerciseRepository>();
builder.Services.AddScoped<IListeningQuestionRepository,ListeningQuestionRepository>();
builder.Services.AddScoped<IListeningQuestionOptionRepository,ListeningQuestionOptionRepository>();
builder.Services.AddScoped<IListeningFillBlankRepository,ListeningFillBlankRepository>();
builder.Services.AddScoped<IUserListeningAttemptRepository,UserListeningAttemptRepository>();
// Đăng ký Service
builder.Services.AddScoped<
    IWritingExerciseService,
    WritingExerciseService>();
builder.Services.AddScoped<IAdminService, AdminService>();
builder.Services.AddScoped<IAdminTranslationService, AdminTranslationService>();
builder.Services.AddScoped<IAdminUserService, AdminUserService>();
builder.Services.AddScoped<IPaymentService, PaymentService>();
builder.Services.AddScoped<IAdminPackageService, AdminPackageService>();
builder.Services.AddScoped<IAdminStatisticsService, AdminStatisticsService>();
builder.Services.AddHttpContextAccessor();
builder.Services.AddSingleton<VnpayPaymentGateway>();
builder.Services.AddSingleton<PaymentSimulator>();
builder.Services.AddSingleton<IVnpayPaymentGateway>(
    services => services.GetRequiredService<VnpayPaymentGateway>());
builder.Services.AddSingleton<IPaymentCheckoutProvider>(
    services => services.GetRequiredService<VnpayPaymentGateway>());
builder.Services.AddScoped<IAdminTopicService, AdminTopicService>();
builder.Services.AddSingleton<TopicImageStorage>();
builder.Services.AddSingleton<WritingImageStorage>();
builder.Services.AddSingleton<VocabularyDictionary>();
builder.Services.AddScoped<IAdminUserPasswordHasher, AdminUserPasswordHasher>();
builder.Services.AddScoped<ITopicService, TopicService>();
builder.Services.AddScoped<IVocabularyService, VocabularyService>();
builder.Services.AddScoped<IAdminVocabularyService, AdminVocabularyService>();
builder.Services.AddScoped<IAdminIdiomService, AdminIdiomService>();
builder.Services.AddScoped<ISpeakingExerciseService, SpeakingExerciseService>();
builder.Services.AddScoped<IAdminSpeakingService, AdminSpeakingService>();
builder.Services.AddScoped<IReadingTestService, ReadingTestService>();
builder.Services.AddScoped<IReadingExerciseService, ReadingExerciseService>();
builder.Services.AddScoped<IWritingGradingService, WritingGradingService>();
builder.Services.AddScoped<IGrammarService, GrammarService>();
builder.Services.AddScoped<iReadingQuestionService, ReadingQuestionService>();
builder.Services.AddScoped<IReadingQuestionOptionService, ReadingQuestionOptionService>();
builder.Services.AddScoped<IReadingFillBlankService, ReadingFillBlankService>();
builder.Services.AddScoped<IUserReadingAttemptService, UserReadingAttemptService>();
builder.Services.AddScoped<IAuthService, AuthService>();
builder.Services.AddScoped<IPasswordHasher<User>, PasswordHasher<User>>();
builder.Services.AddScoped<IListeningTestService, ListeningTestService>();
builder.Services.AddScoped<IListeningExerciseService, ListeningExerciseService>();
builder.Services.AddScoped<IListeningQuestionService, ListeningQuestionService>();
builder.Services.AddScoped<IListeningQuestionOptionService, ListeningQuestionOptionService>();
builder.Services.AddScoped<IListeningFillBlankService, ListeningFillBlankService>();
builder.Services.AddScoped<IUserListeningAttemptService, UserListeningAttemptService>();
builder.Services.AddScoped<IEmailSender, EmailSenderService>();
var geminiTimeoutSeconds = builder.Configuration.GetValue(
    "Gemini:TimeoutSeconds",
    60);
if (geminiTimeoutSeconds <= 0)
{
    throw new InvalidOperationException(
        "Gemini:TimeoutSeconds phải lớn hơn 0.");
}

builder.Services.AddHttpClient<ILlmGradingService, GeminiWritingGradingService>(
    client => client.Timeout = TimeSpan.FromSeconds(geminiTimeoutSeconds));
builder.Services.AddScoped<IWritingGradingRepository, WritingGradingRepository>();

builder.Services.AddScoped<ISpeakingAssessmentService, SpeakingAssessmentService>();
builder.Services.AddScoped<
    ISpeakingAssessmentRepository,
    SpeakingAssessmentRepository>();
builder.Services.AddHttpClient<
    ISpeakingGradingLlmService,
    GeminiSpeakingGradingService>(
    client => client.Timeout = TimeSpan.FromSeconds(geminiTimeoutSeconds));
builder.Services.AddHttpClient<ITranslationGradingService, GeminiTranslationGradingService>(
    client => client.Timeout = TimeSpan.FromSeconds(geminiTimeoutSeconds));
builder.Services.AddSingleton<SpeakingGradingQueue>();
builder.Services.AddHostedService<SpeakingGradingWorker>();
builder.Services.AddHostedService<PaymentOrderExpiryWorker>();



// Đăng ký kết nối MySQL
var connectionString = builder.Configuration
    .GetConnectionString("MySqlConnection")
    ?? throw new InvalidOperationException(
        "Không tìm thấy chuỗi kết nối MySqlConnection.");

builder.Services.AddDbContext<AppDbContext>(options =>
    options.UseMySql(
        connectionString,
        ServerVersion.AutoDetect(connectionString)
    ));

// Cấu hình CORS cho ReactJS
var allowedOrigins = (builder.Configuration["Cors:AllowedOrigins"] ?? "http://localhost:5173")
    .Split(',', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries)
    .Distinct(StringComparer.OrdinalIgnoreCase)
    .ToArray();
if (allowedOrigins.Length == 0)
    throw new InvalidOperationException("Cors:AllowedOrigins phải chứa ít nhất một origin.");

builder.Services.AddCors(options =>
{
    options.AddPolicy("Frontend", policy =>
    {
        policy
            .WithOrigins(allowedOrigins)
            .AllowAnyHeader()
            .AllowAnyMethod()
            .AllowCredentials();
    });
});

// Giới hạn form tư vấn: mỗi IP tối đa 3 lần / 10 phút để tránh spam email.
builder.Services.AddRateLimiter(options =>
{
    options.RejectionStatusCode = StatusCodes.Status429TooManyRequests;
    options.AddPolicy("consultation", context =>
        System.Threading.RateLimiting.RateLimitPartition.GetFixedWindowLimiter(
            context.Connection.RemoteIpAddress?.ToString() ?? "unknown",
            _ => new System.Threading.RateLimiting.FixedWindowRateLimiterOptions
            {
                PermitLimit = 3,
                Window = TimeSpan.FromMinutes(10),
            }));
});

var app = builder.Build();
_ = app.Services.GetRequiredService<VnpayPaymentGateway>();

// Migration và seed dữ liệu
await using (var scope = app.Services.CreateAsyncScope())
{
    var db = scope.ServiceProvider
        .GetRequiredService<AppDbContext>();

    try
    {
        await LegacyDatabaseBaseline.ApplyAsync(db);
        await db.Database.MigrateAsync();
        var speakingService = scope.ServiceProvider
            .GetRequiredService<ISpeakingAssessmentService>();
        var writingRepository = scope.ServiceProvider
            .GetRequiredService<IWritingGradingRepository>();
        var removedSpeaking = await speakingService.DeleteLegacyAbandonedAttemptsAsync();
        var removedWriting = await writingRepository.DeleteLegacyAbandonedAttemptsAsync();
        if (removedSpeaking > 0 || removedWriting > 0)
            app.Logger.LogInformation(
                "Removed {SpeakingCount} abandoned Speaking attempts and {WritingCount} abandoned Writing attempts.",
                removedSpeaking, removedWriting);
        await DbSeeder.SeedAsync(db);
    }
    catch (Exception ex)
    {
        Console.WriteLine(
            "Migration/Seeding failed: \n" + ex);
        throw;
    }
}

if (app.Environment.IsDevelopment())
{
    app.UseSwagger();
    app.UseSwaggerUI();
}

app.UseCors("Frontend");

/*app.UseHttpsRedirection();*/

app.UseAuthentication();
app.UseAuthorization();
app.UseRateLimiter();

app.MapControllers();

app.Run();
