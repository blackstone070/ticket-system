using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using TicketSystem.Api.Data;
using TicketSystem.Api.Models;
using TicketSystem.Api.Models.DTOs;

namespace TicketSystem.Api.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    [Authorize] // All ticket endpoints require authentication
    public class TicketsController : ControllerBase
    {
        private readonly AppDbContext _context;

        public TicketsController(AppDbContext context)
        {
            _context = context;
        }

        // ── Helper: extract current user info from JWT claims ──────
        private int GetCurrentUserId()
        {
            var sub = User.FindFirstValue(JwtRegisteredClaimNames.Sub)
                   ?? User.FindFirstValue(ClaimTypes.NameIdentifier);
            return int.Parse(sub!);
        }

        private string GetCurrentUserRole()
        {
            return User.FindFirstValue(ClaimTypes.Role) ?? string.Empty;
        }

        // ── Mapper: Ticket entity → TicketResponse DTO ─────────────
        private static TicketResponse MapToResponse(Ticket t) => new()
        {
            Id = t.Id,
            Title = t.Title,
            Description = t.Description,
            Status = t.Status.ToString(),
            Priority = t.Priority.ToString(),
            CreatedByUserId = t.CreatedByUserId,
            CreatedByUserName = t.CreatedByUser?.Name ?? string.Empty,
            AssignedToUserId = t.AssignedToUserId,
            AssignedToUserName = t.AssignedToUser?.Name,
            CreatedAt = t.CreatedAt,
            UpdatedAt = t.UpdatedAt
        };

        /// <summary>
        /// GET /api/tickets
        /// Role-scoped: Customers see only their own, Agents see assigned, Admins see all.
        /// Supports filtering by ?status=Open&amp;priority=High
        /// </summary>
        [HttpGet]
        public async Task<IActionResult> GetAll(
            [FromQuery] TicketStatus? status,
            [FromQuery] TicketPriority? priority,
            [FromQuery] string? search)
        {
            var userId = GetCurrentUserId();
            var role = GetCurrentUserRole();

            IQueryable<Ticket> query = _context.Tickets
                .Include(t => t.CreatedByUser)
                .Include(t => t.AssignedToUser);

            // ── Role-based scoping (enforced server-side) ──────────
            if (role == UserRole.Customer.ToString())
            {
                query = query.Where(t => t.CreatedByUserId == userId);
            }
            else if (role == UserRole.Agent.ToString())
            {
                query = query.Where(t => t.AssignedToUserId == userId || t.CreatedByUserId == userId);
            }
            // Admins see everything — no filter

            // ── Optional filters ───────────────────────────────────
            if (status.HasValue)
                query = query.Where(t => t.Status == status.Value);

            if (priority.HasValue)
                query = query.Where(t => t.Priority == priority.Value);

            if (!string.IsNullOrWhiteSpace(search))
                query = query.Where(t => t.Title.Contains(search) || t.Description.Contains(search));

            // ── Order by most recent first ─────────────────────────
            var tickets = await query
                .OrderByDescending(t => t.CreatedAt)
                .ToListAsync();

            return Ok(tickets.Select(MapToResponse));
        }

        /// <summary>
        /// GET /api/tickets/{id}
        /// Returns 404 if not found; Customers can only view their own.
        /// </summary>
        [HttpGet("{id}")]
        public async Task<IActionResult> GetById(int id)
        {
            var ticket = await _context.Tickets
                .Include(t => t.CreatedByUser)
                .Include(t => t.AssignedToUser)
                .FirstOrDefaultAsync(t => t.Id == id);

            if (ticket == null)
                return NotFound(new { message = "Ticket not found." });

            // Customers can only view their own tickets
            var role = GetCurrentUserRole();
            var userId = GetCurrentUserId();

            if (role == UserRole.Customer.ToString() && ticket.CreatedByUserId != userId)
                return Forbid();

            if (role == UserRole.Agent.ToString() && ticket.AssignedToUserId != userId && ticket.CreatedByUserId != userId)
                return Forbid();

            return Ok(MapToResponse(ticket));
        }

        /// <summary>
        /// POST /api/tickets
        /// Any authenticated user can create a ticket. CreatedByUserId is set from the JWT.
        /// </summary>
        [HttpPost]
        public async Task<IActionResult> Create([FromBody] CreateTicketRequest request)
        {
            if (!ModelState.IsValid)
                return BadRequest(ModelState);

            var ticket = new Ticket
            {
                Title = request.Title,
                Description = request.Description,
                Priority = request.Priority,
                Status = TicketStatus.Open,
                CreatedByUserId = GetCurrentUserId(),
                CreatedAt = DateTime.UtcNow,
                UpdatedAt = DateTime.UtcNow
            };

            _context.Tickets.Add(ticket);
            await _context.SaveChangesAsync();

            // Re-fetch with includes to build a complete response
            var created = await _context.Tickets
                .Include(t => t.CreatedByUser)
                .FirstAsync(t => t.Id == ticket.Id);

            return CreatedAtAction(nameof(GetById), new { id = ticket.Id }, MapToResponse(created));
        }

        /// <summary>
        /// PUT /api/tickets/{id}
        /// Admins and Agents can update status/priority/assignment.
        /// Customers can only update title/description of their own tickets.
        /// </summary>
        [HttpPut("{id}")]
        public async Task<IActionResult> Update(int id, [FromBody] UpdateTicketRequest request)
        {
            var ticket = await _context.Tickets.FindAsync(id);
            if (ticket == null)
                return NotFound(new { message = "Ticket not found." });

            var role = GetCurrentUserRole();
            var userId = GetCurrentUserId();

            // Customers can only edit their own tickets' title/description
            if (role == UserRole.Customer.ToString())
            {
                if (ticket.CreatedByUserId != userId)
                    return Forbid();

                if (request.Title != null) ticket.Title = request.Title;
                if (request.Description != null) ticket.Description = request.Description;
                // Customers cannot change status, priority, or assignment
            }
            else // Agent or Admin
            {
                if (request.Title != null) ticket.Title = request.Title;
                if (request.Description != null) ticket.Description = request.Description;
                if (request.Status.HasValue) ticket.Status = request.Status.Value;
                if (request.Priority.HasValue) ticket.Priority = request.Priority.Value;

                if (request.AssignedToUserId.HasValue)
                {
                    // Verify the assignee exists and is an Agent or Admin
                    var assignee = await _context.Users.FindAsync(request.AssignedToUserId.Value);
                    if (assignee == null)
                        return BadRequest(new { message = "Assigned user not found." });
                    if (assignee.Role == UserRole.Customer)
                        return BadRequest(new { message = "Cannot assign tickets to a Customer." });

                    ticket.AssignedToUserId = request.AssignedToUserId.Value;
                }
            }

            ticket.UpdatedAt = DateTime.UtcNow;
            await _context.SaveChangesAsync();

            // Re-fetch with includes
            var updated = await _context.Tickets
                .Include(t => t.CreatedByUser)
                .Include(t => t.AssignedToUser)
                .FirstAsync(t => t.Id == id);

            return Ok(MapToResponse(updated));
        }

        /// <summary>
        /// DELETE /api/tickets/{id}
        /// Admin only.
        /// </summary>
        [HttpDelete("{id}")]
        [Authorize(Roles = "Admin")]
        public async Task<IActionResult> Delete(int id)
        {
            var ticket = await _context.Tickets.FindAsync(id);
            if (ticket == null)
                return NotFound(new { message = "Ticket not found." });

            // Remove associated comments first (cascade may handle this, but be explicit)
            var comments = _context.Comments.Where(c => c.TicketId == id);
            _context.Comments.RemoveRange(comments);

            _context.Tickets.Remove(ticket);
            await _context.SaveChangesAsync();

            return NoContent();
        }

        // ═══════════════════════════════════════════════════════════
        //  COMMENTS — nested under /api/tickets/{ticketId}/comments
        // ═══════════════════════════════════════════════════════════

        /// <summary>
        /// GET /api/tickets/{ticketId}/comments
        /// </summary>
        [HttpGet("{ticketId}/comments")]
        public async Task<IActionResult> GetComments(int ticketId)
        {
            var ticketExists = await _context.Tickets.AnyAsync(t => t.Id == ticketId);
            if (!ticketExists)
                return NotFound(new { message = "Ticket not found." });

            // Enforce same visibility rules as GetById
            var ticket = await _context.Tickets.FindAsync(ticketId);
            var role = GetCurrentUserRole();
            var userId = GetCurrentUserId();

            if (role == UserRole.Customer.ToString() && ticket!.CreatedByUserId != userId)
                return Forbid();

            var comments = await _context.Comments
                .Where(c => c.TicketId == ticketId)
                .Include(c => c.User)
                .OrderBy(c => c.CreatedAt)
                .Select(c => new CommentResponse
                {
                    Id = c.Id,
                    TicketId = c.TicketId,
                    UserId = c.UserId,
                    UserName = c.User!.Name,
                    Body = c.Body,
                    CreatedAt = c.CreatedAt
                })
                .ToListAsync();

            return Ok(comments);
        }

        /// <summary>
        /// POST /api/tickets/{ticketId}/comments
        /// Any authenticated user who can see the ticket can add a comment.
        /// </summary>
        [HttpPost("{ticketId}/comments")]
        public async Task<IActionResult> AddComment(int ticketId, [FromBody] CreateCommentRequest request)
        {
            if (!ModelState.IsValid)
                return BadRequest(ModelState);

            var ticket = await _context.Tickets.FindAsync(ticketId);
            if (ticket == null)
                return NotFound(new { message = "Ticket not found." });

            // Enforce visibility: Customers can only comment on their own tickets
            var role = GetCurrentUserRole();
            var userId = GetCurrentUserId();

            if (role == UserRole.Customer.ToString() && ticket.CreatedByUserId != userId)
                return Forbid();

            var comment = new Comment
            {
                TicketId = ticketId,
                UserId = userId,
                Body = request.Body,
                CreatedAt = DateTime.UtcNow
            };

            _context.Comments.Add(comment);
            await _context.SaveChangesAsync();

            // Fetch with user name
            var user = await _context.Users.FindAsync(userId);

            return CreatedAtAction(nameof(GetComments), new { ticketId }, new CommentResponse
            {
                Id = comment.Id,
                TicketId = comment.TicketId,
                UserId = comment.UserId,
                UserName = user?.Name ?? string.Empty,
                Body = comment.Body,
                CreatedAt = comment.CreatedAt
            });
        }
    }
}
