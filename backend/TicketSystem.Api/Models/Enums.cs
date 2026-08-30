namespace TicketSystem.Api.Models
{
    public enum UserRole
    {
        Admin,
        Agent,
        Customer
    }

    public enum TicketStatus
    {
        Open,
        InProgress,
        Resolved,
        Closed
    }

    public enum TicketPriority
    {
        Low,
        Medium,
        High
    }
}
