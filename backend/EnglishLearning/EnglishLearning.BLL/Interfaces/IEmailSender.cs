namespace EnglishLearning.BLL.Interfaces;

public interface IEmailSender
{
    Task SendEmailAsync(string to,string token);
}