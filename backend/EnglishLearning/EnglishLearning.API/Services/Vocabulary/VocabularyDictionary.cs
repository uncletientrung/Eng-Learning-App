using System.Text;
using System.Text.Json.Serialization;
using Microsoft.Data.Sqlite;

namespace EnglishLearning.API.Services;

public sealed class VocabularyDictionary
{
    private readonly string _connectionString;

    public VocabularyDictionary(IWebHostEnvironment environment, IConfiguration configuration)
    {
        var configuredPath = configuration["Dictionary:DatabasePath"];
        var path = string.IsNullOrWhiteSpace(configuredPath)
            ? Path.Combine(AppContext.BaseDirectory, "App_Data", "dictionary.db")
            : Path.GetFullPath(configuredPath, environment.ContentRootPath);
        _connectionString = new SqliteConnectionStringBuilder
        {
            DataSource = path,
            Mode = SqliteOpenMode.ReadOnly,
            DefaultTimeout = 5,
        }.ToString();
    }

    public async Task<DictionaryLookupResult> LookupAsync(string query, CancellationToken ct)
    {
        var word = string.Join(" ", query.Split((char[]?)null, StringSplitOptions.RemoveEmptyEntries))
            .Normalize(NormalizationForm.FormC).ToLowerInvariant();
        await using var connection = new SqliteConnection(_connectionString);
        await connection.OpenAsync(ct);
        var meanings = new List<DictionaryMeaning>();
        await using (var command = connection.CreateCommand())
        {
            command.CommandText = """
                SELECT d.pos, d.definition, wd.example, s.name
                FROM words w
                JOIN word_definitions wd ON wd.word_id = w.id
                JOIN definitions d ON d.id = wd.definition_id
                LEFT JOIN sources s ON s.id = wd.source_id
                WHERE w.word = $word AND w.lang_code = 'en' AND d.definition_lang = 'vi'
                ORDER BY wd.id
                """;
            command.Parameters.AddWithValue("$word", word);
            await using var reader = await command.ExecuteReaderAsync(ct);
            while (await reader.ReadAsync(ct))
            {
                var definition = reader.GetString(1).Trim();
                if (definition.Length == 0) continue;
                meanings.Add(new(
                    NormalizePartOfSpeech(reader.IsDBNull(0) ? "" : reader.GetString(0)),
                    definition,
                    reader.IsDBNull(2) ? "" : reader.GetString(2),
                    reader.IsDBNull(3) ? "" : reader.GetString(3)));
            }
        }

        if (meanings.Count == 0) return new(word, []);
        var pronunciations = new List<DictionaryPronunciation>();
        await using (var command = connection.CreateCommand())
        {
            command.CommandText = """
                SELECT p.ipa, p.region
                FROM words w JOIN pronunciations p ON p.word_id = w.id
                WHERE w.word = $word AND w.lang_code = 'en'
                ORDER BY p.id
                """;
            command.Parameters.AddWithValue("$word", word);
            await using var reader = await command.ExecuteReaderAsync(ct);
            while (await reader.ReadAsync(ct))
                pronunciations.Add(new(reader.GetString(0), reader.IsDBNull(1) ? "" : reader.GetString(1)));
        }

        return new(word, [new(meanings, pronunciations)]);
    }

    // The source database uses its own part-of-speech codes.
    private static string NormalizePartOfSpeech(string value) => value.Trim() switch
    {
        "N" => "n", "V" => "v", "A" => "adj", "D" => "adv",
        "E" => "prep", "C" => "conj", "P" => "pron", "O" => "interj",
        "M" => "num", "S" => "phr", "Z" => "phụ tố", "X" or "" => "khác",
        _ => value.Trim(),
    };
}

// Keep the lookup response compatible with the existing dictionary parser.
public sealed record DictionaryLookupResult(string Word, List<DictionaryEntry> Results)
{
    public bool Exists => Results.Count > 0;
}

public sealed record DictionaryEntry(List<DictionaryMeaning> Meanings, List<DictionaryPronunciation> Pronunciations)
{
    [JsonPropertyName("lang_code")]
    public string LangCode => "en";
}

public sealed record DictionaryMeaning(string Pos, string Definition, string Example, string Source)
{
    [JsonPropertyName("definition_lang")]
    public string DefinitionLang => "vi";
}

public sealed record DictionaryPronunciation(string Ipa, string Region);
