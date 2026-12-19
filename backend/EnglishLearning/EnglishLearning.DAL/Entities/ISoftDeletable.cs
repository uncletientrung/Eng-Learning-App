namespace EnglishLearning.DAL.Entities;

// Nội dung bị xóa chỉ được đánh dấu: dòng vẫn còn trong database nhưng bộ lọc trong AppDbContext giấu khỏi mọi truy vấn.
public interface ISoftDeletable
{
    DateTime? DeletedAt { get; set; }
}
