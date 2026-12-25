using System.Security.Claims;
using EnglishLearning.BLL.Interfaces;
using EnglishLearning.BLL.Services;
using Microsoft.AspNetCore.Authorization;

namespace EnglishLearning.API.Services;

public static class PremiumAccessPolicies
{
    public const string Speaking = "PremiumSpeaking";
    public const string Writing = "PremiumWriting";
    public const string Translation = "PremiumTranslation";
    public const string Reading = "PremiumReadingListening";
    public const string Listening = "PremiumListening";
}

public sealed record PremiumSkillRequirement(string SkillCode) : IAuthorizationRequirement;

public sealed class PremiumSkillAuthorizationHandler(IPaymentService paymentService)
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

        if (await paymentService.HasSkillAccessAsync(userId, requirement.SkillCode, CancellationToken.None))
            context.Succeed(requirement);
    }
}
