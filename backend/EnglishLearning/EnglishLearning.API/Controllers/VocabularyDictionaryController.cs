using System.ComponentModel.DataAnnotations;
using EnglishLearning.API.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Data.Sqlite;

namespace EnglishLearning.API.Controllers;

[ApiController]
[AllowAnonymous]
[Route("api/vocabulary/dictionary")]
public sealed class VocabularyDictionaryController(
    VocabularyDictionary dictionary,
    ILogger<VocabularyDictionaryController> logger) : ControllerBase
{
    [HttpGet]
    public async Task<IActionResult> Lookup(
        [FromQuery, Required, StringLength(100)] string word, CancellationToken ct)
    {
        try
        {
            return Ok(await dictionary.LookupAsync(word, ct));
        }
        catch (Exception exception) when (exception is SqliteException or IOException or UnauthorizedAccessException)
        {
            logger.LogError(exception, "Could not read the vocabulary dictionary.");
            return StatusCode(StatusCodes.Status503ServiceUnavailable,
                new { message = "Từ điển chưa sẵn sàng. Vui lòng thử lại sau." });
        }
    }
}
