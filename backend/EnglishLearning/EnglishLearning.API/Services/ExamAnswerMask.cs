using System.Security.Claims;
using EnglishLearning.BLL.DTOs;

namespace EnglishLearning.API.Services;

/// <summary>
/// Bỏ đáp án, giải thích và lời thoại khỏi đề gửi cho người học.
/// Sau khi nộp bài, người học xem những phần này qua API lượt làm bài.
/// </summary>
public static class ExamAnswerMask
{
    public static ReadingTestDTO HideAnswersFor(this ReadingTestDTO test, ClaimsPrincipal user)
    {
        test.readingExercises.ForEach(e => e.HideAnswersFor(user));
        return test;
    }

    public static ReadingExerciseDTO HideAnswersFor(this ReadingExerciseDTO exercise, ClaimsPrincipal user)
    {
        exercise.ReadingQuestions.ForEach(q => q.HideAnswersFor(user));
        return exercise;
    }

    public static ReadingQuestionDTO HideAnswersFor(this ReadingQuestionDTO question, ClaimsPrincipal user)
    {
        if (user.IsInRole("ADMIN")) return question;
        foreach (var option in question.ReadingQuestionOptions) option.IsCorrect = false;
        question.FillinBlanksAnswers = [];
        question.Explanation = "";
        return question;
    }

    public static ListeningTestDTO HideAnswersFor(this ListeningTestDTO test, ClaimsPrincipal user)
    {
        test.listeningExercises.ForEach(e => e.HideAnswersFor(user));
        return test;
    }

    public static ListeningExerciseDTO HideAnswersFor(this ListeningExerciseDTO exercise, ClaimsPrincipal user)
    {
        if (!user.IsInRole("ADMIN")) exercise.Transcript = "";
        exercise.ListeningQuestions.ForEach(q => q.HideAnswersFor(user));
        return exercise;
    }

    public static ListeningQuestionDTO HideAnswersFor(this ListeningQuestionDTO question, ClaimsPrincipal user)
    {
        if (user.IsInRole("ADMIN")) return question;
        foreach (var option in question.ListeningQuestionOptions) option.IsCorrect = false;
        question.ListeningFillBlankAnswers = [];
        question.CorrectAnswer = "";
        question.Explanation = "";
        question.Script = "";
        return question;
    }
}
