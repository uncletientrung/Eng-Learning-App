
using EnglishLearning.DAL.Data;
using EnglishLearning.DAL.Entities;
using EnglishLearning.DAL.Interfaces;
using Microsoft.EntityFrameworkCore;

namespace EnglishLearning.DAL.Repositories;

public class ListeningExerciseRepository : IListeningExerciseRepository
{
    public readonly AppDbContext _context;

    public ListeningExerciseRepository(AppDbContext context)
    {
        _context = context;
    }

    public Task<List<ListeningExercise>> GetAllAsync(int id)
    {
        return _context.ListeningExercises
            .AsNoTracking()
            .Where(a => a.ListeningTestId == id)
            .OrderBy(a => a.Passage)
            .Include(a => a.Topic)
            .Include(a => a.ListeningQuestions)
            .ToListAsync();
    }

    public Task<ListeningExercise?> GetByIdAsync(int exerciseId)
    {
        return _context.ListeningExercises
            .AsNoTracking()
            .Include(a => a.Topic)
            .Include(a => a.ListeningQuestions)
            .FirstOrDefaultAsync(e => e.Id == exerciseId);
    }

    public Task<bool> PartExistsAsync(int testId, string part)
    {
        return _context.ListeningExercises.AnyAsync(e => e.ListeningTestId == testId && e.Passage == part);
    }

    public async Task<ListeningExercise> AddAsync(ListeningExercise listeningExercise)
    {
        await _context.ListeningExercises.AddAsync(listeningExercise);
        await _context.SaveChangesAsync();

        return listeningExercise;
    }

    public async Task<ListeningExercise> UpdateAsync(int id, ListeningExercise listeningExercise)
    {
        var result = await _context.ListeningExercises.FindAsync(id);

        if (result == null)
        {
            return null;
        }

        result.Title = listeningExercise.Title;
        result.TopicId = listeningExercise.TopicId;
        result.Passage = listeningExercise.Passage;
        // Form sửa Part không có các ô này: không gửi thì giữ giá trị cũ.
        if (!string.IsNullOrWhiteSpace(listeningExercise.Level))
            result.Level = listeningExercise.Level;
        if (!string.IsNullOrWhiteSpace(listeningExercise.ImageUrl))
            result.ImageUrl = listeningExercise.ImageUrl;
        if (!string.IsNullOrWhiteSpace(listeningExercise.AudioType))
            result.AudioType = listeningExercise.AudioType;
        result.AudioUrl = listeningExercise.AudioUrl;
        result.Transcript = listeningExercise.Transcript;

        _context.ListeningExercises.Update(result);
        await _context.SaveChangesAsync();

        return result;
    }

    public async Task<ListeningExercise> DeleteAsync(int id)
    {
        var result = await _context.ListeningExercises
            .Include(e => e.ListeningQuestions)
            .FirstOrDefaultAsync(e => e.Id == id);

        if (result == null)
        {
            return null;
        }

        _context.SoftDelete(result.ListeningQuestions);
        _context.SoftDelete(result);
        await _context.SaveChangesAsync();

        return result;
    }
}
