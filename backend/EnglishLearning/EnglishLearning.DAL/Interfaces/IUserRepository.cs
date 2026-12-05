using EnglishLearning.DAL.Entities;

namespace EnglishLearning.DAL.Interfaces;

public interface IUserRepository
{
    Task<User?> GetByEmailAsync(string email);
    Task <User?> GetByUsernameAsync(string username);
    Task<User> CreateAsync(User user);
    Task<User> GetByGoogleIdAsync(string googleId);
    Task UpdateAsync(User user);
    
}