# Support Ticket System

A support desk with role-based access. Customers raise tickets, agents work on them, and admins manage everything.

**Stack:** ASP.NET Core 8, Entity Framework Core, SQLite, JWT, React 19, Vite

## Who can do what

| Action | Customer | Agent | Admin |
|---|---|---|---|
| See tickets | Own | Own and assigned | All |
| Create tickets | Yes | Yes | Yes |
| Edit title and description | Own | Yes | Yes |
| Change status, priority or assignee | No | Yes | Yes |
| Delete tickets | No | No | Yes |

The API enforces these rules. Tickets can be searched and filtered by status and priority, and each has a comment thread. Passwords are hashed with BCrypt.

## Run it

Needs the .NET 8 SDK and a current Node.js version.

**API** (PowerShell, from the repository root):

```powershell
cd backend/TicketSystem.Api
$env:Jwt__Key = "replace-with-a-random-string-of-32-or-more-characters"
dotnet tool install --global dotnet-ef
dotnet ef database update
dotnet run --launch-profile http
```

Swagger opens at http://localhost:5000/swagger.

**Web app** (second terminal, from the repository root):

```powershell
cd frontend/ticket-system-ui
npm install
npm run dev
```

Open http://localhost:5173.

## Limits

- Registration lets the user pick any role, including Admin. Restrict this before any real deployment.
- Agents can edit tickets that are not assigned to them.
- The dashboard page is a placeholder.
