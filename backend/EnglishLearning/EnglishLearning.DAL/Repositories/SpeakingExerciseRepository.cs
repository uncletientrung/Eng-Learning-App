using EnglishLearning.DAL.Data;
using EnglishLearning.DAL.Entities;
using EnglishLearning.DAL.Interfaces;
using Microsoft.EntityFrameworkCore;

namespace EnglishLearning.DAL.Repositories;

public class SpeakingExerciseRepository : ISpeakingExerciseRepository
{
    private readonly AppDbContext _context;

    public SpeakingExerciseRepository(AppDbContext context)
    {
        _context = context;
    }

    public async Task<List<SpeakingExercise>> GetAllAsync()
    {
        return await _context.SpeakingExercises
            .AsNoTracking()
            .Include(e => e.Topic)
            .Where(e => e.IsActive)
            .OrderByDescending(e => e.CreatedAt)
            .ToListAsync();
    }

    public async Task<List<SpeakingExercise>> GetAllWithQuestionsAsync()
    {
        var exercises = await _context.SpeakingExercises
        .AsNoTracking()
        .Include(e => e.Topic)
        .Include(e => e.Questions)
        .Where(e => e.IsActive)
        .OrderByDescending(e => e.CreatedAt)
        .ToListAsync();

        return exercises;

    }

    public async Task<SpeakingExercise?> GetByIdAsync(int id)
    {
        return await _context.SpeakingExercises
            .AsNoTracking()
            .Include(e => e.Topic)
            .Include(e => e.Questions)
            .FirstOrDefaultAsync(e => e.Id == id);
    }

    public Task<bool> CanLearnerViewAsync(int id, int userId) =>
        _context.SpeakingExercises.AnyAsync(e => e.Id == id &&
            (e.IsActive || _context.UserSpeakingAttempts.Any(a => a.ExerciseId == e.Id && a.UserId == userId)));
}
