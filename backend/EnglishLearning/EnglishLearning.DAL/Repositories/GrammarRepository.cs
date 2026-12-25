using System.Data;
using EnglishLearning.DAL.Data;
using EnglishLearning.DAL.Entities;
using EnglishLearning.DAL.Interfaces;
using Microsoft.EntityFrameworkCore;

namespace EnglishLearning.DAL.Repositories;

public class GrammarRepository : IGrammarRepository
{
    private readonly AppDbContext _context;

    public GrammarRepository(AppDbContext context)
    {
        _context = context;
    }

    public async Task<List<GrammarCategory>> GetAllCategoryAsync()
    {
        return await _context.GrammarCategories
            .AsNoTracking()
            .OrderBy(e => e.DisplayOrder)
            .Where(e => e.ParentId == null && e.IsActive)
            .ToListAsync();
    }

    public async Task<List<GrammarCategory>> GetTopicByCategoryAsync(int id)
    {
        return await _context.GrammarCategories
            .AsNoTracking()
            .Where(e => e.ParentId == id && e.IsActive && e.Parent!.IsActive)
            .OrderBy(section => section.DisplayOrder)
            .ToListAsync();
    }

    public async Task<List<GrammarSection>> GetSectionsByCategoryAsync(int categoryId)
    {
        return await _context.GrammarSections
            .AsNoTracking()
            // Ẩn chủ đề hoặc nhóm cha thì bài học bên trong cũng ẩn.
            .Where(section => section.CategoryId == categoryId && section.IsActive &&
                section.Category!.IsActive &&
                (section.Category.ParentId == null || section.Category.Parent!.IsActive))
            .OrderBy(section => section.DisplayOrder)
            .ToListAsync();
    }
}
