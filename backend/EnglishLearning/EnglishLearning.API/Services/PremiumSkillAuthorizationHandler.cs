using System.Security.Claims;
using EnglishLearning.BLL.Interfaces;
using EnglishLearning.BLL.Services;
using EnglishLearning.DAL.Data;
using Microsoft.AspNetCore.Authorization;
using Microsoft.EntityFrameworkCore;

namespace EnglishLearning.API.Services;

public static class PremiumAccessPolicies
{
    public const string Speaking = "PremiumSpeaking";
    public const string Writing = "PremiumWriting";
    public const string Reading = "PremiumReadingListening";
    public const string Listening = "PremiumListening";
}

public sealed record PremiumSkillRequirement(string SkillCode) : IAuthorizationRequirement;

public sealed class PremiumSkillAuthorizationHandler(AppDbContext db, IPaymentService paymentService)
    : AuthorizationHandler<PremiumSkillRequirement>
{
    protected override async Task HandleRequirementAsync(
        AuthorizationHandlerContext context,
        PremiumSkillRequirement requirement)
    {
        if (context.User.IsInRole("ADMIN"))
        {
            context.Succeed(requirement);
            return;
        }

        if (!int.TryParse(context.User.FindFirstValue(ClaimTypes.NameIdentifier), out var userId) ||
            userId <= 0)
            return;

        var subscription = await db.Users
            .AsNoTracking()
            .Where(user => user.Id == userId)
            .Select(user => new
            {
                user.PremiumPlanCode,
                user.PremiumExpiresAtUtc
            })
            .SingleOrDefaultAsync();

        if (subscription is not null &&
            subscription.PremiumExpiresAtUtc is { } expiresAtUtc &&
            expiresAtUtc > DateTime.UtcNow &&
            await paymentService.HasSkillAccessAsync(
                subscription.PremiumPlanCode,
                requirement.SkillCode,
                CancellationToken.None))
        {
            context.Succeed(requirement);
        }
    }
}
