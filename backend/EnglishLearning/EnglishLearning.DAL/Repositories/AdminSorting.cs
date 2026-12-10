using System.Linq.Expressions;

namespace EnglishLearning.DAL.Repositories;

internal static class AdminSorting
{
    public static IOrderedQueryable<T> AdminOrderBy<T, TKey>(
        this IQueryable<T> source, Expression<Func<T, TKey>> key, string? direction) =>
        string.Equals(direction, "desc", StringComparison.OrdinalIgnoreCase)
            ? source.OrderByDescending(key)
            : source.OrderBy(key);
}
