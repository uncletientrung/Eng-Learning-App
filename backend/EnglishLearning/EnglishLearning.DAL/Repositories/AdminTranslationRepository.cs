using EnglishLearning.DAL.Data;
using EnglishLearning.DAL.Entities;
using EnglishLearning.DAL.Interfaces;
using EnglishLearning.DAL.ReadModels;
using Microsoft.EntityFrameworkCore;

namespace EnglishLearning.DAL.Repositories;

public sealed class AdminTranslationRepository(AppDbContext context) : IAdminTranslationRepository
{
    public async Task<List<AdminTranslationParentDto>> GetParentsAsync(CancellationToken cancellationToken)
    {
        var parents = await context.TranslationExercises
            .AsNoTracking()
            .Where(exercise => exercise.ParentId == null)
            .Include(exercise => exercise.Children)
            .OrderBy(exercise => exercise.DisplayOrder)
            .ThenBy(exercise => exercise.Id)
            .ToListAsync(cancellationToken);

        var childIds = parents.SelectMany(parent => parent.Children).Select(child => child.Id).ToList();
        var contentCounts = await context.TranslationExerciseContents
            .AsNoTracking()
            .Where(content => content.ParentId.HasValue && childIds.Contains(content.ParentId.Value))
            .GroupBy(content => content.ParentId!.Value)
            .Select(group => new { ExerciseId = group.Key, Count = group.Count() })
            .ToDictionaryAsync(item => item.ExerciseId, item => item.Count, cancellationToken);
        var submissionCounts = await context.UserTranslationAttempts
            .AsNoTracking()
            .Where(attempt => attempt.Content != null && attempt.Content.ParentId.HasValue &&
                childIds.Contains(attempt.Content.ParentId.Value))
            .GroupBy(attempt => attempt.Content!.ParentId!.Value)
            .Select(group => new { ExerciseId = group.Key, Count = group.Count() })
            .ToDictionaryAsync(item => item.ExerciseId, item => item.Count, cancellationToken);

        return parents.Select(parent => new AdminTranslationParentDto
        {
            Id = parent.Id,
            Title = parent.Title,
            Level = parent.Level,
            DisplayOrder = parent.DisplayOrder,
            Status = parent.Status,
            SubmissionCount = parent.Children.Sum(child => submissionCounts.GetValueOrDefault(child.Id)),
            Exercises = parent.Children
                .OrderBy(child => child.DisplayOrder)
                .ThenBy(child => child.Id)
                .Select(child => new AdminTranslationExerciseSummaryDto
                {
                    Id = child.Id,
                    ParentId = child.ParentId!.Value,
                    Title = child.Title,
                    Level = child.Level,
                    DisplayOrder = child.DisplayOrder,
                    Status = child.Status,
                    ContentCount = contentCounts.GetValueOrDefault(child.Id),
                    SubmissionCount = submissionCounts.GetValueOrDefault(child.Id)
                })
                .ToList()
        }).ToList();
    }

    public async Task<AdminTranslationExerciseDto?> GetExerciseAsync(int id, CancellationToken cancellationToken)
    {
        var exercise = await context.TranslationExercises
            .AsNoTracking()
            .Include(item => item.Contents)
            .SingleOrDefaultAsync(item => item.Id == id && item.ParentId != null, cancellationToken);
        if (exercise is null)
            return null;

        return new AdminTranslationExerciseDto
        {
            Id = exercise.Id,
            ParentId = exercise.ParentId!.Value,
            Title = exercise.Title,
            Level = exercise.Level,
            DisplayOrder = exercise.DisplayOrder,
            Status = exercise.Status,
            ContentCount = exercise.Contents.Count,
            SubmissionCount = await context.UserTranslationAttempts.CountAsync(
                attempt => attempt.Content != null && attempt.Content.ParentId == id,
                cancellationToken),
            Contents = exercise.Contents
                .OrderBy(content => content.DisplayOrder)
                .ThenBy(content => content.Id)
                .Select(content => new AdminTranslationContentDto
                {
                    Id = content.Id,
                    DisplayOrder = content.DisplayOrder,
                    Status = content.Status,
                    VietnameseText = content.viText,
                    Answer = content.Answer
                })
                .ToList()
        };
    }

    public async Task AddParentAsync(TranslationExercise parent, CancellationToken cancellationToken)
    {
        await using var transaction = await context.Database.BeginTransactionAsync(cancellationToken);
        await context.TranslationExercises.AddAsync(parent, cancellationToken);
        await context.SaveChangesAsync(cancellationToken);
        await RenumberAsync(null, parent.Id, cancellationToken);
        await context.SaveChangesAsync(cancellationToken);
        await transaction.CommitAsync(cancellationToken);
    }

    public async Task<bool> UpdateParentAsync(
        int id,
        TranslationExercise updatedParent,
        CancellationToken cancellationToken)
    {
        await using var transaction = await context.Database.BeginTransactionAsync(cancellationToken);
        var parent = await context.TranslationExercises
            .SingleOrDefaultAsync(item => item.Id == id && item.ParentId == null, cancellationToken);
        if (parent is null)
            return false;

        var oldDisplayOrder = parent.DisplayOrder;
        var newDisplayOrder = updatedParent.DisplayOrder;
        if (newDisplayOrder != oldDisplayOrder)
        {
            var siblings = await context.TranslationExercises
                .Where(item => item.ParentId == null && item.Id != id &&
                    (newDisplayOrder < oldDisplayOrder
                        ? item.DisplayOrder >= newDisplayOrder && item.DisplayOrder < oldDisplayOrder
                        : item.DisplayOrder > oldDisplayOrder && item.DisplayOrder <= newDisplayOrder))
                .ToListAsync(cancellationToken);

            var adjustment = newDisplayOrder < oldDisplayOrder ? 1 : -1;
            foreach (var sibling in siblings)
                sibling.DisplayOrder += adjustment;
        }

        parent.Title = updatedParent.Title;
        parent.Level = updatedParent.Level;
        parent.DisplayOrder = newDisplayOrder;
        parent.Status = updatedParent.Status;
        await context.SaveChangesAsync(cancellationToken);
        await transaction.CommitAsync(cancellationToken);
        return true;
    }

    public async Task<TranslationParentDeleteResult> DeleteParentAsync(
        int id,
        CancellationToken cancellationToken)
    {
        await using var transaction = await context.Database.BeginTransactionAsync(cancellationToken);
        var parent = await context.TranslationExercises
            .SingleOrDefaultAsync(item => item.Id == id && item.ParentId == null, cancellationToken);
        if (parent is null)
            return new TranslationParentDeleteResult(false, false);

        var children = await context.TranslationExercises
            .Where(item => item.ParentId == id)
            .ToListAsync(cancellationToken);
        var childIds = children.Select(child => child.Id).ToList();
        var hasAttempts = await context.UserTranslationAttempts.AnyAsync(
            attempt => attempt.ContentId.HasValue && context.TranslationExerciseContents.Any(content =>
                content.Id == attempt.ContentId.Value && content.ParentId.HasValue &&
                context.TranslationExercises.Any(child => child.Id == content.ParentId.Value && child.ParentId == id)),
            cancellationToken);
        var hasProgress = await context.UserTranslationContentProgresses.AnyAsync(
            progress => context.TranslationExercises.Any(child => child.Id == progress.ExerciseId && child.ParentId == id),
            cancellationToken);

        if (hasAttempts || hasProgress)
            return new TranslationParentDeleteResult(true, true);

        var contents = await context.TranslationExerciseContents
            .Where(content => content.ParentId.HasValue && childIds.Contains(content.ParentId.Value))
            .ToListAsync(cancellationToken);
        context.TranslationExerciseContents.RemoveRange(contents);
        context.TranslationExercises.RemoveRange(children);
        context.TranslationExercises.Remove(parent);
        await context.SaveChangesAsync(cancellationToken);
        await RenumberAsync(null, null, cancellationToken);
        await context.SaveChangesAsync(cancellationToken);
        await transaction.CommitAsync(cancellationToken);
        return new TranslationParentDeleteResult(true, false);
    }

    public async Task AddExerciseAsync(
        TranslationExercise exercise,
        List<AdminTranslationContentRequestDto> contents,
        CancellationToken cancellationToken)
    {
        contents = NormalizeContents(contents);
        await using var transaction = await context.Database.BeginTransactionAsync(cancellationToken);
        await context.TranslationExercises.AddAsync(exercise, cancellationToken);
        await context.SaveChangesAsync(cancellationToken);
        await RenumberAsync(exercise.ParentId, exercise.Id, cancellationToken);
        foreach (var item in contents)
        {
            exercise.Contents.Add(new TranslationExerciseContent
            {
                ParentId = exercise.Id,
                DisplayOrder = item.DisplayOrder,
                Status = item.Status,
                viText = item.VietnameseText,
                Answer = item.Answer
            });
        }
        await context.SaveChangesAsync(cancellationToken);
        await transaction.CommitAsync(cancellationToken);
    }

    public async Task<TranslationContentUpdateResult> UpdateExerciseAsync(
        int id,
        TranslationExercise updatedExercise,
        List<AdminTranslationContentRequestDto> contents,
        CancellationToken cancellationToken)
    {
        contents = NormalizeContents(contents);
        await using var transaction = await context.Database.BeginTransactionAsync(cancellationToken);
        var exercise = await context.TranslationExercises
            .Include(item => item.Contents)
            .SingleOrDefaultAsync(item => item.Id == id && item.ParentId != null, cancellationToken);
        if (exercise is null)
            return new TranslationContentUpdateResult(false, false, false);

        var existingById = exercise.Contents.ToDictionary(item => item.Id);
        var requestedIds = contents.Where(item => item.Id.HasValue).Select(item => item.Id!.Value).ToHashSet();
        if (requestedIds.Any(contentId => !existingById.ContainsKey(contentId)))
            return new TranslationContentUpdateResult(true, true, false);

        var removedContentIds = existingById.Keys.Where(contentId => !requestedIds.Contains(contentId)).ToArray();
        if (removedContentIds.Length > 0)
        {
            var hasAttempts = await context.UserTranslationAttempts.AnyAsync(
                attempt => attempt.ContentId.HasValue && removedContentIds.Contains(attempt.ContentId.Value),
                cancellationToken);
            var hasProgress = await context.UserTranslationContentProgresses.AnyAsync(
                progress => removedContentIds.Contains(progress.ContentId),
                cancellationToken);
            if (hasAttempts || hasProgress)
                return new TranslationContentUpdateResult(true, false, true);
        }

        var oldParentId = exercise.ParentId!.Value;
        var newParentId = updatedExercise.ParentId!.Value;
        var oldDisplayOrder = exercise.DisplayOrder;
        var newDisplayOrder = updatedExercise.DisplayOrder;
        if (oldParentId == newParentId && oldDisplayOrder != newDisplayOrder)
        {
            var siblings = await context.TranslationExercises
                .Where(item => item.ParentId == oldParentId && item.Id != id &&
                    (newDisplayOrder < oldDisplayOrder
                        ? item.DisplayOrder >= newDisplayOrder && item.DisplayOrder < oldDisplayOrder
                        : item.DisplayOrder > oldDisplayOrder && item.DisplayOrder <= newDisplayOrder))
                .ToListAsync(cancellationToken);

            var adjustment = newDisplayOrder < oldDisplayOrder ? 1 : -1;
            foreach (var sibling in siblings)
                sibling.DisplayOrder += adjustment;
        }
        else if (oldParentId != newParentId)
        {
            var oldGroupSiblings = await context.TranslationExercises
                .Where(item => item.ParentId == oldParentId && item.Id != id &&
                    item.DisplayOrder > oldDisplayOrder)
                .ToListAsync(cancellationToken);
            foreach (var sibling in oldGroupSiblings)
                sibling.DisplayOrder--;

            var newGroupSiblings = await context.TranslationExercises
                .Where(item => item.ParentId == newParentId && item.DisplayOrder >= newDisplayOrder)
                .ToListAsync(cancellationToken);
            foreach (var sibling in newGroupSiblings)
                sibling.DisplayOrder++;
        }

        exercise.ParentId = updatedExercise.ParentId;
        exercise.Title = updatedExercise.Title;
        exercise.Level = updatedExercise.Level;
        exercise.DisplayOrder = newDisplayOrder;
        exercise.Status = updatedExercise.Status;

        foreach (var item in contents)
        {
            if (item.Id.HasValue)
            {
                var existing = existingById[item.Id.Value];
                existing.DisplayOrder = item.DisplayOrder;
                existing.Status = item.Status;
                existing.viText = item.VietnameseText;
                existing.Answer = item.Answer;
            }
            else
            {
                exercise.Contents.Add(new TranslationExerciseContent
                {
                    ParentId = exercise.Id,
                    DisplayOrder = item.DisplayOrder,
                    Status = item.Status,
                    viText = item.VietnameseText,
                    Answer = item.Answer
                });
            }
        }

        foreach (var removedContentId in removedContentIds)
            context.TranslationExerciseContents.Remove(existingById[removedContentId]);

        await context.SaveChangesAsync(cancellationToken);
        await transaction.CommitAsync(cancellationToken);
        return new TranslationContentUpdateResult(true, false, false);
    }

    public async Task<bool> SetExerciseStatusAsync(
        int id,
        string status,
        CancellationToken cancellationToken)
    {
        var exercise = await context.TranslationExercises
            .SingleOrDefaultAsync(item => item.Id == id, cancellationToken);
        if (exercise is null)
            return false;

        exercise.Status = status;
        await context.SaveChangesAsync(cancellationToken);
        return true;
    }

    public async Task<TranslationExerciseDeleteResult> DeleteExerciseAsync(
        int id,
        CancellationToken cancellationToken)
    {
        await using var transaction = await context.Database.BeginTransactionAsync(cancellationToken);
        var exercise = await context.TranslationExercises
            .Include(item => item.Contents)
            .SingleOrDefaultAsync(item => item.Id == id && item.ParentId != null, cancellationToken);
        if (exercise is null)
            return new TranslationExerciseDeleteResult(false, false);

        var contentIds = exercise.Contents.Select(content => content.Id).ToArray();
        var hasAttempts = contentIds.Length > 0 && await context.UserTranslationAttempts.AnyAsync(
            attempt => attempt.ContentId.HasValue && contentIds.Contains(attempt.ContentId.Value),
            cancellationToken);
        var hasProgress = contentIds.Length > 0 && await context.UserTranslationContentProgresses.AnyAsync(
            progress => contentIds.Contains(progress.ContentId),
            cancellationToken);
        if (hasAttempts || hasProgress)
            return new TranslationExerciseDeleteResult(true, true);

        var parentId = exercise.ParentId;
        context.TranslationExercises.Remove(exercise);
        await context.SaveChangesAsync(cancellationToken);
        await RenumberAsync(parentId, null, cancellationToken);
        await context.SaveChangesAsync(cancellationToken);
        await transaction.CommitAsync(cancellationToken);
        return new TranslationExerciseDeleteResult(true, false);
    }

    public async Task<AdminPageDto<AdminTranslationSubmissionDto>> GetSubmissionsAsync(
        AdminTranslationSubmissionQueryDto query,
        CancellationToken cancellationToken)
    {
        var submissions = context.UserTranslationAttempts.AsNoTracking();
        if (query.ExerciseId.HasValue)
            submissions = submissions.Where(attempt => attempt.Content != null &&
                attempt.Content.ParentId == query.ExerciseId.Value);
        if (query.ContentId.HasValue)
            submissions = submissions.Where(attempt => attempt.ContentId == query.ContentId.Value);
        if (!string.IsNullOrWhiteSpace(query.UserSearch))
        {
            var userSearch = query.UserSearch.Trim();
            if (int.TryParse(userSearch, out var parsedUserId))
            {
                submissions = submissions.Where(attempt =>
                    attempt.UserId == parsedUserId ||
                    attempt.User.Name.Contains(userSearch) ||
                    attempt.User.Username.Contains(userSearch) ||
                    attempt.User.Email.Contains(userSearch));
            }
            else
            {
                submissions = submissions.Where(attempt =>
                    attempt.User.Name.Contains(userSearch) ||
                    attempt.User.Username.Contains(userSearch) ||
                    attempt.User.Email.Contains(userSearch));
            }
        }
        if (!string.IsNullOrWhiteSpace(query.ResponseSearch))
        {
            var responseSearch = query.ResponseSearch.Trim();
            submissions = submissions.Where(attempt => attempt.UserResponse.Contains(responseSearch));
        }
        if (query.UngradedOnly == true)
        {
            submissions = submissions.Where(attempt => !attempt.Score.HasValue);
        }
        else
        {
            if (query.UngradedOnly == false)
                submissions = submissions.Where(attempt => attempt.Score.HasValue);
            if (query.MinScore.HasValue)
                submissions = submissions.Where(attempt => attempt.Score.HasValue && attempt.Score.Value >= query.MinScore.Value);
            if (query.MaxScore.HasValue)
                submissions = submissions.Where(attempt => attempt.Score.HasValue && attempt.Score.Value <= query.MaxScore.Value);
        }
        if (query.FromDate.HasValue)
        {
            var fromDate = query.FromDate.Value.Date;
            submissions = submissions.Where(attempt => attempt.CreatedAt >= fromDate);
        }
        if (query.ToDate.HasValue)
        {
            var toDateExclusive = query.ToDate.Value.Date.AddDays(1);
            submissions = submissions.Where(attempt => attempt.CreatedAt < toDateExclusive);
        }
        if (!string.IsNullOrWhiteSpace(query.Search))
        {
            var search = query.Search.Trim();
            submissions = submissions.Where(attempt =>
                attempt.User.Name.Contains(search) ||
                attempt.User.Username.Contains(search) ||
                attempt.User.Email.Contains(search) ||
                attempt.UserResponse.Contains(search) ||
                (attempt.Content != null &&
                    (attempt.Content.viText.Contains(search) ||
                     attempt.Content.Parent.Title.Contains(search) ||
                     (attempt.Content.Parent.Parent != null && attempt.Content.Parent.Parent.Title.Contains(search)))));
        }

        var totalCount = await submissions.CountAsync(cancellationToken);
        var items = await submissions
            .OrderByDescending(attempt => attempt.CreatedAt)
            .ThenByDescending(attempt => attempt.Id)
            .Skip((query.Page - 1) * query.PageSize)
            .Take(query.PageSize)
            .Select(attempt => new AdminTranslationSubmissionDto
            {
                AttemptId = attempt.Id,
                UserId = attempt.UserId,
                StudentName = attempt.User.Name,
                Username = attempt.User.Username,
                Email = attempt.User.Email,
                ParentTitle = attempt.Content != null && attempt.Content.Parent.Parent != null
                    ? attempt.Content.Parent.Parent.Title
                    : "",
                ExerciseTitle = attempt.Content != null ? attempt.Content.Parent.Title : "Bài tập đã ẩn/xóa",
                ContentId = attempt.ContentId,
                VietnameseText = attempt.Content != null ? attempt.Content.viText : "",
                ReferenceAnswer = attempt.Content != null ? attempt.Content.Answer : "",
                UserResponse = attempt.UserResponse,
                Score = attempt.Score.HasValue ? attempt.Score.Value : null,
                Feedback = attempt.LlmFeedback,
                CreatedAt = attempt.CreatedAt
            })
            .ToListAsync(cancellationToken);

        return new AdminPageDto<AdminTranslationSubmissionDto>
        {
            Items = items,
            Page = query.Page,
            PageSize = query.PageSize,
            TotalCount = totalCount
        };
    }

    public async Task<AdminTranslationSubmissionDto?> UpdateSubmissionAsync(
        int attemptId,
        sbyte? score,
        string? llmFeedback,
        CancellationToken cancellationToken)
    {
        var attempt = await context.UserTranslationAttempts
            .SingleOrDefaultAsync(item => item.Id == attemptId, cancellationToken);
        if (attempt is null)
            return null;

        attempt.Score = score;
        attempt.LlmFeedback = llmFeedback;

        await context.SaveChangesAsync(cancellationToken);

        return await context.UserTranslationAttempts
            .AsNoTracking()
            .Where(item => item.Id == attemptId)
            .Select(item => new AdminTranslationSubmissionDto
            {
                AttemptId = item.Id,
                UserId = item.UserId,
                StudentName = item.User.Name,
                Username = item.User.Username,
                Email = item.User.Email,
                ParentTitle = item.Content != null && item.Content.Parent.Parent != null
                    ? item.Content.Parent.Parent.Title
                    : "",
                ExerciseTitle = item.Content != null ? item.Content.Parent.Title : "Bài tập đã ẩn/xóa",
                ContentId = item.ContentId,
                VietnameseText = item.Content != null ? item.Content.viText : "",
                ReferenceAnswer = item.Content != null ? item.Content.Answer : "",
                UserResponse = item.UserResponse,
                Score = item.Score.HasValue ? item.Score.Value : null,
                Feedback = item.LlmFeedback,
                CreatedAt = item.CreatedAt
            })
            .SingleOrDefaultAsync(cancellationToken);
    }

    private static List<AdminTranslationContentRequestDto> NormalizeContents(
        List<AdminTranslationContentRequestDto> contents)
    {
        var ordered = contents
            .Select((item, position) => (item, position))
            .OrderBy(x => x.item.DisplayOrder)
            .ThenBy(x => x.position)
            .Select(x => x.item)
            .ToList();
        for (var i = 0; i < ordered.Count; i++)
            ordered[i].DisplayOrder = i + 1;
        return ordered;
    }

    private async Task RenumberAsync(int? parentId, int? insertedId, CancellationToken cancellationToken)
    {
        var siblings = await context.TranslationExercises
            .Where(item => item.ParentId == parentId)
            .ToListAsync(cancellationToken);

        var ordered = siblings
            .OrderBy(item => item.DisplayOrder)
            .ThenBy(item => item.Id == insertedId ? 0 : 1)
            .ThenBy(item => item.Id)
            .ToList();

        for (var i = 0; i < ordered.Count; i++)
            ordered[i].DisplayOrder = i + 1;
    }
}
