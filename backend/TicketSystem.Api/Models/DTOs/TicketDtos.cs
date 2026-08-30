using System.ComponentModel.DataAnnotations;

namespace TicketSystem.Api.Models.DTOs
{
    // ── Ticket Request DTOs ───────────────────────────────────

    public class CreateTicketRequest
    {
        [Required, MaxLength(200)]
        public string Title { get; set; } = string.Empty;

        [Required]
        public string Description { get; set; } = string.Empty;

        public TicketPriority Priority { get; set; } = TicketPriority.Medium;
    }

    public class UpdateTicketRequest
    {
        [MaxLength(200)]
        public string? Title { get; set; }

        public string? Description { get; set; }

        public TicketStatus? Status { get; set; }

        public TicketPriority? Priority { get; set; }

        public int? AssignedToUserId { get; set; }
    }

    // ── Ticket Response DTOs ──────────────────────────────────

    public class TicketResponse
    {
        public int Id { get; set; }
        public string Title { get; set; } = string.Empty;
        public string Description { get; set; } = string.Empty;
        public string Status { get; set; } = string.Empty;
        public string Priority { get; set; } = string.Empty;

        public int CreatedByUserId { get; set; }
        public string CreatedByUserName { get; set; } = string.Empty;

        public int? AssignedToUserId { get; set; }
        public string? AssignedToUserName { get; set; }

        public DateTime CreatedAt { get; set; }
        public DateTime UpdatedAt { get; set; }
    }

    // ── Comment DTOs ──────────────────────────────────────────

    public class CreateCommentRequest
    {
        [Required]
        public string Body { get; set; } = string.Empty;
    }

    public class CommentResponse
    {
        public int Id { get; set; }
        public int TicketId { get; set; }
        public int UserId { get; set; }
        public string UserName { get; set; } = string.Empty;
        public string Body { get; set; } = string.Empty;
        public DateTime CreatedAt { get; set; }
    }
}
