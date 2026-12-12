using System.ComponentModel.DataAnnotations;
using System.Security.Claims;
using EnglishLearning.DAL.Data;
using EnglishLearning.DAL.Entities;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace EnglishLearning.API.Controllers;

[ApiController]
[Authorize]
[Route("api/me/profile")]
public sealed class UserProfileController(AppDbContext db) : ControllerBase
{
    [HttpGet]
    public async Task<IActionResult> GetProfile(CancellationToken cancellationToken)
    {
        if (!TryGetUserId(out var userId)) return Unauthorized();
        var user = await db.Users.AsNoTracking()
            .SingleOrDefaultAsync(user => user.Id == userId && user.Status != 0, cancellationToken);
        return user is null
            ? NotFound(new { message = "Không tìm thấy tài khoản đang hoạt động." })
            : Ok(ToProfile(user));
    }

    [HttpPut]
    public async Task<IActionResult> UpdateProfile(UpdateProfileRequest request, CancellationToken cancellationToken)
    {
        if (!TryGetUserId(out var userId)) return Unauthorized();
        var user = await db.Users
            .SingleOrDefaultAsync(user => user.Id == userId && user.Status != 0, cancellationToken);
        if (user is null)
            return NotFound(new { message = "Không tìm thấy tài khoản đang hoạt động." });

        user.Name = request.Fullname.Trim();
        user.Phone = request.Phone?.Trim() ?? "";
        await db.SaveChangesAsync(cancellationToken);
        return Ok(ToProfile(user));
    }

    private bool TryGetUserId(out int userId) =>
        int.TryParse(User.FindFirstValue(ClaimTypes.NameIdentifier), out userId) && userId > 0;

    private static object ToProfile(User user) => new
    {
        userId = user.Id,
        fullname = user.Name,
        email = user.Email,
        phone = user.Phone,
        role = user.Role,
    };

    public sealed class UpdateProfileRequest
    {
        [Required(ErrorMessage = "Vui lòng nhập họ và tên.")]
        [StringLength(255, ErrorMessage = "Họ và tên không được quá 255 ký tự.")]
        public string Fullname { get; init; } = "";

        [StringLength(30, ErrorMessage = "Số điện thoại không được quá 30 ký tự.")]
        [RegularExpression(@"^\+?[0-9][0-9 ().-]{5,28}[0-9]$", ErrorMessage = "Số điện thoại không hợp lệ.")]
        public string? Phone { get; init; }
    }
}
