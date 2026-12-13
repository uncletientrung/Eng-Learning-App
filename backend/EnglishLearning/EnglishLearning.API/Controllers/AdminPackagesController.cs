using EnglishLearning.BLL.Interfaces;
using EnglishLearning.DAL.ReadModels;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace EnglishLearning.API.Controllers;

[ApiController]
[Route("api/admin/packages")]
[Authorize(Roles = "ADMIN")]
public sealed class AdminPackagesController(IAdminPackageService service) : ControllerBase
{
    [HttpGet]
    public async Task<IActionResult> GetAll(CancellationToken cancellationToken) =>
        Ok(await service.GetAllAsync(cancellationToken));

    [HttpPost]
    public Task<IActionResult> Create(
        [FromBody] SavePackageRequestDto request,
        CancellationToken cancellationToken) =>
        HandleAsync(async () => StatusCode(
            StatusCodes.Status201Created,
            await service.CreateAsync(request, cancellationToken)));

    [HttpPut("{id:int}")]
    public Task<IActionResult> Update(
        int id,
        [FromBody] SavePackageRequestDto request,
        CancellationToken cancellationToken) =>
        HandleAsync(async () => Result(await service.UpdateAsync(id, request, cancellationToken)));

    [HttpPatch("{id:int}/status")]
    public Task<IActionResult> UpdateStatus(
        int id,
        [FromBody] UpdatePackageStatusRequestDto request,
        CancellationToken cancellationToken) =>
        HandleAsync(async () => Result(await service.SetActiveAsync(id, request.IsActive, cancellationToken)));

    [HttpDelete("{id:int}")]
    public Task<IActionResult> Delete(int id, CancellationToken cancellationToken) =>
        HandleAsync(async () => Result(await service.DeleteAsync(id, cancellationToken)));

    private IActionResult Result(bool found) =>
        found ? NoContent() : NotFound(new { message = "Không tìm thấy gói học." });

    private async Task<IActionResult> HandleAsync(Func<Task<IActionResult>> action)
    {
        try
        {
            return await action();
        }
        catch (ArgumentException exception)
        {
            return BadRequest(new { message = exception.Message });
        }
        catch (InvalidOperationException exception)
        {
            return Conflict(new { message = exception.Message });
        }
    }
}
