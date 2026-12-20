using System.Text;

namespace HPS.BuildingBlocks.Application.Text;

public static class MultilingualSearchNormalizer
{
    private const int MaxExpandedTerms = 4;

    private static readonly IReadOnlyDictionary<char, string> CyrillicToLatinMap = new Dictionary<char, string>
    {
        ['а'] = "a", ['А'] = "A",
        ['б'] = "b", ['Б'] = "B",
        ['в'] = "v", ['В'] = "V",
        ['г'] = "g", ['Г'] = "G",
        ['д'] = "d", ['Д'] = "D",
        ['е'] = "e", ['Е'] = "E",
        ['ё'] = "yo", ['Ё'] = "Yo",
        ['ж'] = "zh", ['Ж'] = "Zh",
        ['з'] = "z", ['З'] = "Z",
        ['и'] = "i", ['И'] = "I",
        ['й'] = "y", ['Й'] = "Y",
        ['к'] = "k", ['К'] = "K",
        ['л'] = "l", ['Л'] = "L",
        ['м'] = "m", ['М'] = "M",
        ['н'] = "n", ['Н'] = "N",
        ['о'] = "o", ['О'] = "O",
        ['п'] = "p", ['П'] = "P",
        ['р'] = "r", ['Р'] = "R",
        ['с'] = "s", ['С'] = "S",
        ['т'] = "t", ['Т'] = "T",
        ['у'] = "u", ['У'] = "U",
        ['ф'] = "f", ['Ф'] = "F",
        ['х'] = "kh", ['Х'] = "Kh",
        ['ц'] = "ts", ['Ц'] = "Ts",
        ['ч'] = "ch", ['Ч'] = "Ch",
        ['ш'] = "sh", ['Ш'] = "Sh",
        ['щ'] = "shch", ['Щ'] = "Shch",
        ['ъ'] = string.Empty, ['Ъ'] = string.Empty,
        ['ы'] = "y", ['Ы'] = "Y",
        ['ь'] = string.Empty, ['Ь'] = string.Empty,
        ['э'] = "e", ['Э'] = "E",
        ['ю'] = "yu", ['Ю'] = "Yu",
        ['я'] = "ya", ['Я'] = "Ya"
    };

    private static readonly (string Latin, string Cyrillic)[] LatinToCyrillicDigraphs =
    [
        ("shch", "щ"),
        ("sh", "ш"),
        ("ch", "ч"),
        ("zh", "ж"),
        ("kh", "х"),
        ("ts", "ц"),
        ("yu", "ю"),
        ("ya", "я"),
        ("yo", "ё")
    ];

    private static readonly IReadOnlyDictionary<char, char> LatinToCyrillicSingleMap = new Dictionary<char, char>
    {
        ['a'] = 'а',
        ['b'] = 'б',
        ['v'] = 'в',
        ['g'] = 'г',
        ['d'] = 'д',
        ['e'] = 'е',
        ['z'] = 'з',
        ['i'] = 'и',
        ['y'] = 'й',
        ['k'] = 'к',
        ['l'] = 'л',
        ['m'] = 'м',
        ['n'] = 'н',
        ['o'] = 'о',
        ['p'] = 'п',
        ['r'] = 'р',
        ['s'] = 'с',
        ['t'] = 'т',
        ['u'] = 'у',
        ['f'] = 'ф',
        ['h'] = 'х',
        ['c'] = 'к',
        ['j'] = 'ж',
        ['w'] = 'в',
        ['q'] = 'к',
        ['x'] = 'х'
    };

    public static IReadOnlyList<string> ExpandSearchTerms(string rawTerm)
    {
        if (string.IsNullOrWhiteSpace(rawTerm))
        {
            return [];
        }

        var trimmed = rawTerm.Trim();
        var results = new List<string>(MaxExpandedTerms);
        var seen = new HashSet<string>(StringComparer.OrdinalIgnoreCase);

        void AddVariant(string? candidate)
        {
            if (results.Count >= MaxExpandedTerms || string.IsNullOrWhiteSpace(candidate))
            {
                return;
            }

            var value = candidate.Trim();
            if (value.Length > 0 && seen.Add(value))
            {
                results.Add(value);
            }
        }

        AddVariant(trimmed);

        var folded = FoldDiacritics(trimmed);
        AddVariant(folded);

        var cyrillicToLatin = TransliterateCyrillicToLatin(folded);
        AddVariant(cyrillicToLatin);

        var latinToCyrillic = TransliterateLatinToCyrillic(cyrillicToLatin);
        AddVariant(latinToCyrillic);

        return results;
    }

    public static string NormalizeForComparison(string? input)
    {
        if (string.IsNullOrWhiteSpace(input))
        {
            return string.Empty;
        }

        var folded = FoldDiacritics(input.Trim());
        var latinized = TransliterateCyrillicToLatin(folded);
        return latinized.ToLowerInvariant();
    }

    private static string FoldDiacritics(string input)
    {
        var sb = new StringBuilder(input.Length);
        foreach (var ch in input)
        {
            sb.Append(ch switch
            {
                'ə' => 'e',
                'Ə' => 'E',
                'ö' => 'o',
                'Ö' => 'O',
                'ü' => 'u',
                'Ü' => 'U',
                'ş' => 's',
                'Ş' => 'S',
                'ç' => 'c',
                'Ç' => 'C',
                'ğ' => 'g',
                'Ğ' => 'G',
                'ı' => 'i',
                'I' => 'i',
                'İ' => 'i',
                _ => ch
            });
        }

        return sb.ToString();
    }

    private static string TransliterateCyrillicToLatin(string input)
    {
        var sb = new StringBuilder(input.Length);
        foreach (var ch in input)
        {
            if (CyrillicToLatinMap.TryGetValue(ch, out var mapped))
            {
                sb.Append(mapped);
            }
            else
            {
                sb.Append(ch);
            }
        }

        return sb.ToString();
    }

    private static string TransliterateLatinToCyrillic(string input)
    {
        var lower = input.ToLowerInvariant();
        var sb = new StringBuilder(lower.Length);
        var i = 0;

        while (i < lower.Length)
        {
            var matchedDigraph = false;
            foreach (var (latin, cyrillic) in LatinToCyrillicDigraphs)
            {
                if (i + latin.Length <= lower.Length &&
                    string.Compare(lower, i, latin, 0, latin.Length, StringComparison.Ordinal) == 0)
                {
                    sb.Append(cyrillic);
                    i += latin.Length;
                    matchedDigraph = true;
                    break;
                }
            }

            if (matchedDigraph)
            {
                continue;
            }

            var ch = lower[i];
            sb.Append(LatinToCyrillicSingleMap.TryGetValue(ch, out var mapped) ? mapped : ch);
            i++;
        }

        return sb.ToString();
    }
}
