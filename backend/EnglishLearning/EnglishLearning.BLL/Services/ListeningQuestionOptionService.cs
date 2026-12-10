using EnglishLearning.BLL.DTOs;
using EnglishLearning.BLL.Interfaces;
using EnglishLearning.DAL.Entities;
using EnglishLearning.DAL.Interfaces;

namespace EnglishLearning.BLL.Services;

public class ListeningQuestionOptionService:IListeningQuestionOptionService
{
    private readonly IListeningQuestionOptionRepository _listeningQuestionOptionRepository;

    public ListeningQuestionOptionService(IListeningQuestionOptionRepository listeningQuestionOptionRepository)
    {
        _listeningQuestionOptionRepository = listeningQuestionOptionRepository;
    }

    public async Task<List<ListeningQuestionOptionDTO>> GetAllAsync(int questionid)
    {
        var result = await _listeningQuestionOptionRepository.GetAllAsync(questionid);
        return result.Select(e => new ListeningQuestionOptionDTO
        {
            Id = e.Id,
            OptionKey = e.OptionKey,
            OptionText = e.OptionText,
            IsCorrect =  e.IsCorrect,
            QuestionId = e.QuestionId,
        }).ToList();
    }

    public async Task<ListeningQuestionOptionDTO> GetById(int optionid)
    {
        var result = await _listeningQuestionOptionRepository.GetById(optionid);
        return new ListeningQuestionOptionDTO
        {
            Id = result.Id,
            OptionKey = result.OptionKey,
            OptionText = result.OptionText,
            IsCorrect = result.IsCorrect,
            QuestionId = result.QuestionId,
        };
    }

    public async Task<ListeningQuestionOptionDTO> AddAsync(ListeningQuestionOptionDTO listeningQuestionOptionDTO)
    {
        var result = new ListeningQuestionOption
        {
            Id = listeningQuestionOptionDTO.Id,
            OptionKey = listeningQuestionOptionDTO.OptionKey,
            OptionText = listeningQuestionOptionDTO.OptionText,
            IsCorrect = listeningQuestionOptionDTO.IsCorrect,
            QuestionId = listeningQuestionOptionDTO.QuestionId,
        };
        var test = await _listeningQuestionOptionRepository.AddAsync(result);
        return new ListeningQuestionOptionDTO
        {
            Id = test.Id,
            OptionKey = test.OptionKey,
            OptionText = test.OptionText,
            IsCorrect = test.IsCorrect,
            QuestionId = test.QuestionId,
        };
    }

    public async Task<ListeningQuestionOptionDTO> UpdateAsync(int optionid, ListeningQuestionOptionDTO listeningQuestionOptionDTO)
    {
        var test = new ListeningQuestionOption
        {
            OptionKey = listeningQuestionOptionDTO.OptionKey,
            OptionText = listeningQuestionOptionDTO.OptionText,
            IsCorrect = listeningQuestionOptionDTO.IsCorrect
        };
        var result = await _listeningQuestionOptionRepository.UpdateAsync(optionid, test);
        
        return new ListeningQuestionOptionDTO
        {
            Id = result.Id,
            OptionKey = result.OptionKey,
            OptionText = result.OptionText,
            IsCorrect = result.IsCorrect,
            QuestionId = result.QuestionId,
        };

    }

    public async Task<ListeningQuestionOptionDTO> DeleteAsync(int optionid)
    {
        var result = await _listeningQuestionOptionRepository.DeleteAsync(optionid);
        return new ListeningQuestionOptionDTO
        {
            Id = result.Id,
            OptionKey = result.OptionKey,
            OptionText = result.OptionText,
            IsCorrect = result.IsCorrect,
            QuestionId = result.QuestionId,
        };
    }

}