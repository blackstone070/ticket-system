using Microsoft.AspNetCore.Mvc;

namespace TicketSystem.Api.Controllers
{
    /// <summary>
    /// Smoke-test controller to verify the API is running.
    /// Will be removed once real controllers are in place.
    /// </summary>
    [ApiController]
    [Route("api/[controller]")]
    public class HealthController : ControllerBase
    {
        [HttpGet]
        public IActionResult Get()
        {
            return Ok(new
            {
                Status = "Healthy",
                Timestamp = DateTime.UtcNow
            });
        }
    }
}
