
using EnglishLearning.DAL.Data;
using EnglishLearning.DAL.Entities;
using EnglishLearning.DAL.Interfaces;
using Microsoft.EntityFrameworkCore;

namespace EnglishLearning.DAL.Repositories;

public class ListeningQuestionRepository : IListeningQuestionRepository
{
    public readonly AppDbContext _context;

    public ListeningQuestionRepository(AppDbContext context)
    {
        _context = context;
    }

    public Task<List<ListeningQuestion>> GetAllAsync(int id)
    {
        return _context.ListeningQuestions
            .AsNoTracking()
            .Where(a => a.ExerciseId == id)
            .OrderBy(a => a.QuestionNumber)
            .Include(a => a.ListeningQuestionOptions)
            .Include(a => a.FillinBlanksAnswers)
            .ToListAsync();
    }

    public Task<ListeningQuestion?> GetbyIdAsync(int id, int exerciseId)
    {
        return _context.ListeningQuestions
            .AsNoTracking()
            .Where(a => a.ExerciseId == exerciseId)
            .Include(a => a.ListeningQuestionOptions)
            .Include(a => a.FillinBlanksAnswers)
            .FirstOrDefaultAsync(a => a.Id == id);
    }

    public async Task<(int Others, int Current)> CountTestQuestionsAsync(int exerciseId, int? questionId = null)
    {
        var testId = questionId == null
            ? _context.ListeningExercises.Where(e => e.Id == exerciseId).Select(e => e.ListeningTestId)
            : _context.ListeningQuestions.Where(q => q.Id == questionId).Select(q => q.Exercise.ListeningTestId);
        var counts = await _context.ListeningQuestions
            .Where(q => testId.Contains(q.Exercise.ListeningTestId))
            .Select(q => new
            {
                q.Id,
                Blanks = q.FillinBlanksAnswers.Count,
                Correct = q.ListeningQuestionOptions.Count(o => o.IsCorrect)
            })
            .ToListAsync();
        var points = counts.ToLookup(q => q.Id == questionId, q => Math.Max(1, q.Blanks > 0 ? q.Blanks : q.Correct));
        return (points[false].Sum(), points[true].Sum());
    }

    public async Task<Dictionary<int, byte>?> GetTestQuestionNumbersAsync(int exerciseId)
    {
        var testId = await _context.ListeningExercises.Where(e => e.Id == exerciseId)
            .Select(e => (int?)e.ListeningTestId).FirstOrDefaultAsync();
        if (testId == null) return null;
        return await _context.ListeningQuestions
            .Where(q => q.Exercise.ListeningTestId == testId)
            .ToDictionaryAsync(q => q.Id, q => q.QuestionNumber);
    }

    public Task<int?> GetExerciseIdAsync(int questionId) =>
        _context.ListeningQuestions.Where(q => q.Id == questionId).Select(q => (int?)q.ExerciseId).FirstOrDefaultAsync();

    public async Task<ListeningQuestion> AddAsync(ListeningQuestion listeningQuestion)
    {
        await using var transaction = await _context.Database.BeginTransactionAsync();

        try
        {
            await _context.ListeningQuestions.AddAsync(listeningQuestion);
            await _context.SaveChangesAsync();

            await transaction.CommitAsync();

            return listeningQuestion;
        }
        catch
        {
            await transaction.RollbackAsync();
            throw;
        }
    }
    public async Task<ListeningQuestion> UpdateAsync(int id, ListeningQuestion listeningQuestion)
{
    await using var transaction = await _context.Database.BeginTransactionAsync();

    try
    {
        var result = await _context.ListeningQuestions
            .Include(a => a.ListeningQuestionOptions)
            .Include(a => a.FillinBlanksAnswers)
            .FirstOrDefaultAsync(a => a.Id == id);

        if (result == null)
        {
            return null;
        }

        result.QuestionNumber = listeningQuestion.QuestionNumber;
        result.QuestionType = listeningQuestion.QuestionType;
        result.QuestionText = listeningQuestion.QuestionText;
        result.Explanation = listeningQuestion.Explanation;
        result.Script = listeningQuestion.Script;
        // ================= QUESTION OPTION =================

        // Cập nhật hoặc thêm Option
        foreach (var option in listeningQuestion.ListeningQuestionOptions)
        {
            var existing = result.ListeningQuestionOptions
                .FirstOrDefault(a => a.OptionKey == option.OptionKey);

            if (existing != null)
            {
                existing.OptionText = option.OptionText;
                existing.IsCorrect = option.IsCorrect;
            }
            else
            {
                result.ListeningQuestionOptions.Add(new ListeningQuestionOption
                {
                    QuestionId = id,
                    OptionKey = option.OptionKey,
                    OptionText = option.OptionText,
                    IsCorrect = option.IsCorrect
                });
            }
        }

        // Xóa Option không còn trong payload
        foreach (var option in result.ListeningQuestionOptions.ToList())
        {
            if (!listeningQuestion.ListeningQuestionOptions
                    .Any(a => a.OptionKey == option.OptionKey))
            {
                _context.Remove(option);
                result.ListeningQuestionOptions.Remove(option);
            }
        }

        // ================= FILL BLANK =================

        // Cập nhật hoặc thêm Fill Blank
        foreach (var blank in listeningQuestion.FillinBlanksAnswers)
        {
            var existing = result.FillinBlanksAnswers
                .FirstOrDefault(a => a.BlankNumber == blank.BlankNumber);

            if (existing != null)
            {
                existing.CorrectAnswer = blank.CorrectAnswer;
            }
            else
            {
                result.FillinBlanksAnswers.Add(new ListeningFillBlankAnswer
                {
                    QuestionId = id,
                    BlankNumber = blank.BlankNumber,
                    CorrectAnswer = blank.CorrectAnswer
                });
            }
        }

        // Xóa Fill Blank không còn trong payload
        foreach (var blank in result.FillinBlanksAnswers.ToList())
        {
            if (!listeningQuestion.FillinBlanksAnswers
                    .Any(a => a.BlankNumber == blank.BlankNumber))
            {
                _context.Remove(blank);
                result.FillinBlanksAnswers.Remove(blank);
            }
        }

        await _context.SaveChangesAsync();

        await transaction.CommitAsync();

        return result;
    }
    catch
    {
        await transaction.RollbackAsync();
        throw;
    }
}

    public async Task<ListeningQuestion> DeleteAsync(int id)
    {
        var result = await _context.ListeningQuestions.FindAsync(id);

        if (result == null)
        {
            return null;
        }

        _context.SoftDelete(result);
        await _context.SaveChangesAsync();

        return result;
    }
}
