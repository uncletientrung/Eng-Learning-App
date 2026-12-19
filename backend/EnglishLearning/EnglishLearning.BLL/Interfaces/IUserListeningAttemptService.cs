using EnglishLearning.BLL.DTOs;
using EnglishLearning.DAL.Entities;

namespace EnglishLearning.BLL.Interfaces;

public interface IUserListeningAttemptService
{
    public Task<List<UserListeningAttemptDTO>> GetAllAsync();
    public Task<UserListeningAttemptDTO?> GetByIdAsync(int id);
    public Task<List<UserListeningAttemptDTO>> GetByUserID(int userId);
    public Task<ListeningInProgressAttemptDTO?> GetInProgressAttemptAsync(int userId, int testId, string mode);
    public Task SaveInProgressAttemptAsync(int userId, int testId, string mode, SaveListeningAttemptRequestDTO request);
    public Task DeleteInProgressAttemptAsync(int userId, int testId, string mode);
    public Task<UserListeningAttemptDTO> AddAsync(UserListeningAttemptDTO dto);
    public Task<UserListeningAttemptDTO?> DeleteAsync(int id);
}