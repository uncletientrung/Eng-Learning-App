using EnglishLearning.BLL.DTOs;
using EnglishLearning.BLL.Interfaces;
using EnglishLearning.DAL.Entities;
using EnglishLearning.DAL.Interfaces;

namespace EnglishLearning.BLL.Services;

public class ListeningFillBlankService : IListeningFillBlankService
{
    private readonly IListeningFillBlankRepository _listeningFillBlankRepository;

    public ListeningFillBlankService(
        IListeningFillBlankRepository listeningFillBlankRepository)
    {
        _listeningFillBlankRepository = listeningFillBlankRepository;
    }

    public async Task<List<ListeningFillBlankDTO>> GetAllAsync(int questionId)
    {
        var result = await _listeningFillBlankRepository.GetAllAsync(questionId);

        return result.Select(e => new ListeningFillBlankDTO
        {
            Id = e.Id,
            QuestionId = e.QuestionId,
            BlankNumber = e.BlankNumber,
            CorrectAnswer = e.CorrectAnswer
        }).ToList();
    }

    public async Task<ListeningFillBlankDTO?> GetById(int id)
    {
        var result = await _listeningFillBlankRepository.GetById(id);

        if (result == null)
            return null;

        return new ListeningFillBlankDTO
        {
            Id = result.Id,
            QuestionId = result.QuestionId,
            BlankNumber = result.BlankNumber,
            CorrectAnswer = result.CorrectAnswer
        };
    }

    public async Task<ListeningFillBlankDTO> AddAsync(
        ListeningFillBlankDTO listeningFillBlankAnswerDTO)
    {
        var answer = new ListeningFillBlankAnswer
        {
            QuestionId = listeningFillBlankAnswerDTO.QuestionId,
            BlankNumber = listeningFillBlankAnswerDTO.BlankNumber,
            CorrectAnswer = listeningFillBlankAnswerDTO.CorrectAnswer
        };

        var result = await _listeningFillBlankRepository.AddAsync(answer);

        return new ListeningFillBlankDTO
        {
            Id = result.Id,
            QuestionId = result.QuestionId,
            BlankNumber = result.BlankNumber,
            CorrectAnswer = result.CorrectAnswer
        };
    }

    public async Task<ListeningFillBlankDTO?> UpdateAsync(
        int id,
        ListeningFillBlankDTO listeningFillBlankAnswerDTO)
    {
        var answer = new ListeningFillBlankAnswer
        {
            BlankNumber = listeningFillBlankAnswerDTO.BlankNumber,
            CorrectAnswer = listeningFillBlankAnswerDTO.CorrectAnswer
        };

        var result = await _listeningFillBlankRepository.UpdateAsync(id, answer);

        if (result == null)
            return null;

        return new ListeningFillBlankDTO
        {
            Id = result.Id,
            QuestionId = result.QuestionId,
            BlankNumber = result.BlankNumber,
            CorrectAnswer = result.CorrectAnswer
        };
    }

    public async Task<ListeningFillBlankDTO?> DeleteAsync(int id)
    {
        var result = await _listeningFillBlankRepository.DeleteAsync(id);

        if (result == null)
            return null;

        return new ListeningFillBlankDTO
        {
            Id = result.Id,
            QuestionId = result.QuestionId,
            BlankNumber = result.BlankNumber,
            CorrectAnswer = result.CorrectAnswer
        };
    }
}