using EnglishLearning.DAL.Data;
using EnglishLearning.DAL.Entities;
using EnglishLearning.DAL.Interfaces;
using Microsoft.EntityFrameworkCore;

namespace EnglishLearning.DAL.Repositories;

public class ReadingQuestionRepository : IReadingQuestionRepository
{
    public readonly AppDbContext _context;

    public ReadingQuestionRepository(AppDbContext context)
    {
        _context = context;
    }

    public Task<List<ReadingQuestion>> getAllAsync(int id)
    {
        return _context.ReadingQuestions
            .AsNoTracking()
            .Where(a => a.ExerciseId == id)
            .OrderBy(a => a.QuestionNumber)
            .Include(a => a.ReadingQuestionOptions)
            .Include(a => a.FillinBlanksAnswers)
            .ToListAsync();
    }

    public Task<ReadingQuestion?> getbyIdAsync(int id,int questionId)
    {
        return _context.ReadingQuestions
            .AsNoTracking()
            .Where(a => a.ExerciseId == id)
            .Include(a => a.ReadingQuestionOptions)
            .Include(a => a.FillinBlanksAnswers)
            .FirstOrDefaultAsync(a => a.Id == questionId);
    }

    public async Task<(int Others, int Current)> CountTestQuestionsAsync(int exerciseId, int? questionId = null)
    {
        var testId = questionId == null
            ? _context.ReadingExercises.Where(e => e.Id == exerciseId).Select(e => e.ReadingTestId)
            : _context.ReadingQuestions.Where(q => q.Id == questionId).Select(q => q.Exercise.ReadingTestId);
        var counts = await _context.ReadingQuestions
            .Where(q => testId.Contains(q.Exercise.ReadingTestId))
            .Select(q => new
            {
                q.Id,
                Blanks = q.FillinBlanksAnswers.Count,
                Correct = q.ReadingQuestionOptions.Count(o => o.IsCorrect)
            })
            .ToListAsync();
        var points = counts.ToLookup(q => q.Id == questionId, q => Math.Max(1, q.Blanks > 0 ? q.Blanks : q.Correct));
        return (points[false].Sum(), points[true].Sum());
    }

    public async Task<ReadingQuestion> AddAsync(ReadingQuestion readingQuestion)
    {

        await using var transaction = await _context.Database.BeginTransactionAsync();
        try
        {
            var question = new ReadingQuestion
            {
                ExerciseId = readingQuestion.ExerciseId,
                QuestionNumber = readingQuestion.QuestionNumber,
                QuestionType = readingQuestion.QuestionType,
                QuestionText = readingQuestion.QuestionText,
                Explanation = readingQuestion.Explanation,

            };
            _context.ReadingQuestions.Add(question);
            await _context.SaveChangesAsync();
            int questionid = question.Id;
            if (question.QuestionType == "Fill-in-Blank")
            {
                foreach (var option in readingQuestion.FillinBlanksAnswers)
                {
                    var fillblank = new ReadingFillBlankAnswer
                    {
                        BlankNumber = option.BlankNumber,
                        QuestionId = questionid,
                        CorrectAnswer = option.CorrectAnswer,
                    };
                    _context.ReadingFillBlankAnswers.Add(fillblank);
                   
                }
            }

            foreach (var option in readingQuestion.ReadingQuestionOptions)
            {
                var questionoption = new ReadingQuestionOption
                {
                    QuestionId = questionid,
                    OptionKey = option.OptionKey,
                    OptionText = option.OptionText,
                    IsCorrect = option.IsCorrect,
                };
                _context.ReadingQuestionOptions.Add(questionoption);
               
            }
            await _context.SaveChangesAsync();
            await transaction.CommitAsync();
            return question;
        }
        catch
        {
            await transaction.RollbackAsync();
            throw;
        }
    }

    public async Task<ReadingQuestion> UpdateAsync(
    int id, ReadingQuestion readingQuestion)
{
    await using var transaction =
        await _context.Database.BeginTransactionAsync();
    try
    {
        var result = await _context.ReadingQuestions
            .Include(a => a.ReadingQuestionOptions)
            .Include(a => a.FillinBlanksAnswers)
            .FirstOrDefaultAsync(a => a.Id == id);

        if (result == null)
        {
            return null;
        }

        result.QuestionNumber = readingQuestion.QuestionNumber;
        result.QuestionType = readingQuestion.QuestionType;
        result.QuestionText = readingQuestion.QuestionText;
        result.Explanation = readingQuestion.Explanation;

        _context.ReadingQuestionOptions.RemoveRange(
            result.ReadingQuestionOptions);

        _context.ReadingFillBlankAnswers.RemoveRange(
            result.FillinBlanksAnswers);

        await _context.SaveChangesAsync();

       
        if (result.QuestionType == "Fill-in-Blank")
        {
            foreach (var option in readingQuestion.FillinBlanksAnswers)
            {
                var fillblank = new ReadingFillBlankAnswer
                {
                    QuestionId = id,
                    BlankNumber = option.BlankNumber,
                    CorrectAnswer = option.CorrectAnswer
                };

                _context.ReadingFillBlankAnswers.Add(fillblank);
            }
        }
        else
        {
            // Thêm lại Question Options
            foreach (var option in readingQuestion.ReadingQuestionOptions)
            {
                var questionoption = new ReadingQuestionOption
                {
                    QuestionId = id,
                    OptionKey = option.OptionKey,
                    OptionText = option.OptionText,
                    IsCorrect = option.IsCorrect
                };

                _context.ReadingQuestionOptions.Add(questionoption);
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

    public async Task<ReadingQuestion> DeleteAsync(int id)
    {
        var result = await _context.ReadingQuestions.FindAsync(id);
        if (result == null)
        {
            return null;
        }
        _context.SoftDelete(result);
        await _context.SaveChangesAsync();
        return result;
    }
    
}
    