using System.Security.Claims;
using EnglishLearning.BLL.Services;
using EnglishLearning.DAL.Data;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace EnglishLearning.API.Controllers;

[ApiController]
[Authorize]
[Route("api/me/attempt-history")]
// Mọi truy vấn ở đây bỏ bộ lọc "đã xóa" để học viên vẫn xem được bài đã nộp của đề đã xóa.
public sealed class AttemptHistoryController(AppDbContext db) : ControllerBase
{
    [HttpGet]
    public async Task<IActionResult> GetHistory(CancellationToken cancellationToken)
    {
        if (!TryGetUserId(out var userId)) return Unauthorized();
        return Ok(await ReadHistory(userId, null, null, cancellationToken));
    }

    [HttpGet("{skill}/{attemptId:int:min(1)}")]
    public async Task<IActionResult> GetDetail(string skill, int attemptId, CancellationToken cancellationToken)
    {
        if (!TryGetUserId(out var userId)) return Unauthorized();
        if (skill is not ("reading" or "listening" or "writing" or "speaking"))
            return BadRequest(new { message = "Kỹ năng không hợp lệ." });

        var item = (await ReadHistory(userId, skill, attemptId, cancellationToken)).FirstOrDefault();
        if (item is null) return NotFound(new { message = "Không tìm thấy lượt làm bài." });

        if (skill == "reading")
        {
            var ids = item.Questions.Select(q => q.QuestionId).ToList();
            var questions = await db.ReadingQuestions.IgnoreQueryFilters().AsNoTracking().Where(q => ids.Contains(q.Id))
                .Select(q => new
                {
                    q.Id, q.QuestionText, q.Explanation,
                    Options = q.ReadingQuestionOptions.Where(o => o.IsCorrect).Select(o => o.OptionText).ToList(),
                    Blanks = q.FillinBlanksAnswers!.OrderBy(b => b.BlankNumber).Select(b => b.CorrectAnswer).ToList()
                }).ToDictionaryAsync(q => q.Id, cancellationToken);
            foreach (var answer in item.Questions)
                if (questions.TryGetValue(answer.QuestionId, out var question))
                {
                    answer.Text = question.QuestionText;
                    answer.Explanation = question.Explanation;
                    answer.CorrectAnswers = question.Blanks.Count > 0 ? question.Blanks : question.Options;
                }
        }
        else if (skill == "listening")
        {
            var ids = item.Questions.Select(q => q.QuestionId).ToList();
            var questions = await db.ListeningQuestions.IgnoreQueryFilters().AsNoTracking().Where(q => ids.Contains(q.Id))
                .Select(q => new
                {
                    q.Id, q.QuestionText, q.Explanation, q.CorrectAnswer,
                    Blanks = q.FillinBlanksAnswers!.OrderBy(b => b.BlankNumber).Select(b => b.CorrectAnswer).ToList()
                }).ToDictionaryAsync(q => q.Id, cancellationToken);
            foreach (var answer in item.Questions)
                if (questions.TryGetValue(answer.QuestionId, out var question))
                {
                    answer.Text = question.QuestionText;
                    answer.Explanation = question.Explanation;
                    answer.CorrectAnswers = question.Blanks.Count > 0 ? question.Blanks : [question.CorrectAnswer];
                }
        }
        else if (skill == "writing")
        {
            var detail = await db.UserWritingAttempts.IgnoreQueryFilters().AsNoTracking()
                .Where(a => a.UserId == userId && a.Id == attemptId)
                .Select(a => new { a.UserResponse, a.LlmRawResponse, a.Exercise.QuestionText })
                .SingleAsync(cancellationToken);
            item.Prompt = detail.QuestionText;
            item.Response = detail.UserResponse;
            item.Feedback = detail.LlmRawResponse;
        }
        else
        {
            item.Feedback = await db.UserSpeakingAttempts.IgnoreQueryFilters().AsNoTracking()
                .Where(a => a.UserId == userId && a.Id == attemptId)
                .Select(a => a.GradingResult).SingleAsync(cancellationToken);
            item.Questions = await db.UserSpeakingAnswers.IgnoreQueryFilters().AsNoTracking()
                .Where(a => a.Attempt.UserId == userId && a.AttemptId == attemptId)
                .OrderBy(a => a.Question.QuestionNumber)
                .Select(a => new HistoryQuestion
                {
                    QuestionId = a.QuestionId, Number = a.Question.QuestionNumber,
                    Text = a.Question.QuestionText, UserAnswer = a.Transcript, AudioUrl = a.AudioUrl
                }).ToListAsync(cancellationToken);
        }
        return Ok(item);
    }

    private async Task<List<HistoryAttempt>> ReadHistory(int userId, string? skill, int? attemptId,
        CancellationToken cancellationToken)
    {
        var items = new List<HistoryAttempt>();
        if (skill is null or "reading")
            items.AddRange(await db.UserReadingAttempts.IgnoreQueryFilters().AsNoTracking()
                .Where(a => a.UserId == userId && a.CompletedAt != null && (attemptId == null || a.Id == attemptId))
                .Select(a => new HistoryAttempt
                {
                    AttemptId = a.Id, Skill = "reading", ExerciseId = a.TestId,
                    Title = db.ReadingTests.Where(t => t.Id == a.TestId).Select(t => t.Title).FirstOrDefault() ?? "Reading",
                    StartedAt = a.StartedAt, CompletedAt = a.CompletedAt!.Value,
                    TotalQuestions = a.TotalQuestions, CorrectAnswers = a.CorrectAnswersNum,
                    Questions = a.UserReadingAnswers.OrderBy(q => q.Question.ExerciseId).ThenBy(q => q.Question.QuestionNumber)
                        .Select(q => new HistoryQuestion
                        {
                            QuestionId = q.QuestionId, ExerciseId = q.Question.ExerciseId,
                            Number = q.Question.QuestionNumber, Type = q.Question.QuestionType,
                            UserAnswer = q.UserAnswer, IsCorrect = q.IsCorrect
                        }).ToList()
                }).ToListAsync(cancellationToken));

        if (skill is null or "listening")
            items.AddRange(await db.UserListeningAttempts.IgnoreQueryFilters().AsNoTracking()
                .Where(a => a.UserId == userId && a.CompletedAt != null && (attemptId == null || a.Id == attemptId))
                .Select(a => new HistoryAttempt
                {
                    AttemptId = a.Id, Skill = "listening", ExerciseId = a.TestId,
                    Title = db.ListeningTests.Where(t => t.Id == a.TestId).Select(t => t.Title).FirstOrDefault() ?? "Listening",
                    StartedAt = a.StartedAt, CompletedAt = a.CompletedAt!.Value,
                    TotalQuestions = a.TotalQuestions, CorrectAnswers = a.CorrectAnswersNum,
                    Questions = a.UserListeningAnswers.OrderBy(q => q.Question.ExerciseId).ThenBy(q => q.Question.QuestionNumber)
                        .Select(q => new HistoryQuestion
                        {
                            QuestionId = q.QuestionId, ExerciseId = q.Question.ExerciseId,
                            Number = q.Question.QuestionNumber, Type = q.Question.QuestionType,
                            UserAnswer = q.UserAnswer, IsCorrect = q.IsCorrect
                        }).ToList()
                }).ToListAsync(cancellationToken));

        // Projections keep history compatible with old Writing rows that have no Status column.
        if (skill is null or "writing")
            items.AddRange(await db.UserWritingAttempts.IgnoreQueryFilters().AsNoTracking()
                .Where(a => a.UserId == userId && a.CompletedAt != null && (attemptId == null || a.Id == attemptId))
                .Select(a => new HistoryAttempt
                {
                    AttemptId = a.Id, Skill = "writing", ExerciseId = a.ExerciseId, Title = a.Exercise.Title,
                    StartedAt = a.StartedAt, CompletedAt = a.CompletedAt!.Value, Band = a.OverallScore
                }).ToListAsync(cancellationToken));

        if (skill is null or "speaking")
            items.AddRange(await db.UserSpeakingAttempts.IgnoreQueryFilters().AsNoTracking()
                .Where(a => a.UserId == userId && a.CompletedAt != null && (attemptId == null || a.Id == attemptId))
                .Select(a => new HistoryAttempt
                {
                    AttemptId = a.Id, Skill = "speaking", ExerciseId = a.ExerciseId, Title = a.Exercise.Title,
                    ExerciseType = a.Exercise.SpeakingType,
                    StartedAt = a.StartedAt, CompletedAt = a.CompletedAt!.Value, Band = a.OverallScore
                }).ToListAsync(cancellationToken));

        await AddPoints(items, cancellationToken);

        foreach (var item in items)
        {
            item.StartedAt = DateTime.SpecifyKind(item.StartedAt, DateTimeKind.Utc);
            item.CompletedAt = DateTime.SpecifyKind(item.CompletedAt, DateTimeKind.Utc);
        }
        return items.OrderByDescending(a => a.CompletedAt).ThenByDescending(a => a.AttemptId).ToList();
    }

    // Câu "Which TWO" được tính 2 điểm, cần điểm từng câu để thống kê khớp với tổng điểm.
    private async Task AddPoints(List<HistoryAttempt> items, CancellationToken cancellationToken)
    {
        List<int> QuestionIds(string skill) => items.Where(i => i.Skill == skill)
            .SelectMany(i => i.Questions).Select(q => q.QuestionId).Distinct().ToList();

        var readingIds = QuestionIds("reading");
        var listeningIds = QuestionIds("listening");
        var reading = readingIds.Count == 0 ? [] : await db.ReadingQuestions.IgnoreQueryFilters().AsNoTracking()
            .Where(q => readingIds.Contains(q.Id))
            .Include(q => q.ReadingQuestionOptions).Include(q => q.FillinBlanksAnswers)
            .ToDictionaryAsync(q => q.Id, cancellationToken);
        var listening = listeningIds.Count == 0 ? [] : await db.ListeningQuestions.IgnoreQueryFilters().AsNoTracking()
            .Where(q => listeningIds.Contains(q.Id))
            .Include(q => q.ListeningQuestionOptions).Include(q => q.FillinBlanksAnswers)
            .ToDictionaryAsync(q => q.Id, cancellationToken);

        foreach (var item in items.Where(i => i.Skill is "reading" or "listening"))
        {
            var scores = ExamGrader.ScoreSaved(item.TotalQuestions, item.Questions.Select(q => (
                item.Skill == "reading"
                    ? ExamGrader.Grade(reading[q.QuestionId], q.UserAnswer)
                    : ExamGrader.Grade(listening[q.QuestionId], q.UserAnswer),
                q.IsCorrect)).ToList());
            for (var i = 0; i < scores.Count; i++)
            {
                item.Questions[i].Points = scores[i].Points;
                item.Questions[i].MaxPoints = scores[i].MaxPoints;
            }
        }
    }

    private bool TryGetUserId(out int userId) =>
        int.TryParse(User.FindFirstValue(ClaimTypes.NameIdentifier), out userId) && userId > 0;

    public sealed class HistoryAttempt
    {
        public int AttemptId { get; set; }
        public string Skill { get; set; } = "";
        public int ExerciseId { get; set; }
        public string? ExerciseType { get; set; }
        public string Title { get; set; } = "";
        public DateTime StartedAt { get; set; }
        public DateTime CompletedAt { get; set; }
        public int TotalQuestions { get; set; }
        public int CorrectAnswers { get; set; }
        public decimal? Band { get; set; }
        public string? Prompt { get; set; }
        public string? Response { get; set; }
        public string? Feedback { get; set; }
        public List<HistoryQuestion> Questions { get; set; } = [];
    }

    public sealed class HistoryQuestion
    {
        public int QuestionId { get; set; }
        public int ExerciseId { get; set; }
        public int Number { get; set; }
        public string Type { get; set; } = "";
        public string? UserAnswer { get; set; }
        public bool IsCorrect { get; set; }
        public int Points { get; set; }
        public int MaxPoints { get; set; } = 1;
        public string? Text { get; set; }
        public string? Explanation { get; set; }
        public List<string> CorrectAnswers { get; set; } = [];
        public string? AudioUrl { get; set; }
    }
}
