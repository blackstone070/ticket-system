import { useEffect, useState, useContext } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import { getTickets } from '../api/ticketService';

export default function TicketList() {
    const { logout, user } = useContext(AuthContext);
    const navigate = useNavigate();

    const [tickets, setTickets] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    // Filters
    const [statusFilter, setStatusFilter] = useState('');
    const [priorityFilter, setPriorityFilter] = useState('');
    const [searchTerm, setSearchTerm] = useState('');

    useEffect(() => {
        loadTickets();
    }, [statusFilter, priorityFilter]);

    const loadTickets = async () => {
        setLoading(true);
        setError('');
        try {
            const params = {};
            if (statusFilter) params.status = statusFilter;
            if (priorityFilter) params.priority = priorityFilter;
            if (searchTerm) params.search = searchTerm;

            const response = await getTickets(params);
            // Handle both array and single-object responses
            const data = Array.isArray(response.data) ? response.data : [response.data];
            setTickets(data);
        } catch (err) {
            setError('Failed to load tickets');
            console.error(err);
        } finally {
            setLoading(false);
        }
    };

    const handleSearch = (e) => {
        e.preventDefault();
        loadTickets();
    };

    const getStatusBadgeClass = (status) => {
        const map = {
            'Open': 'badge-open',
            'InProgress': 'badge-inprogress',
            'Resolved': 'badge-resolved',
            'Closed': 'badge-closed'
        };
        return `badge ${map[status] || ''}`;
    };

    const getPriorityBadgeClass = (priority) => {
        const map = {
            'Low': 'badge-low',
            'Medium': 'badge-medium',
            'High': 'badge-high'
        };
        return `badge ${map[priority] || ''}`;
    };

    return (
        <div className="page-container">
            {/* Header */}
            <header className="page-header">
                <div className="header-left">
                    <h1>🎫 Support Tickets</h1>
                </div>
                <div className="header-right">
                    <span className="user-info">
                        {user?.email} <span className="role-tag">{user?.role}</span>
                    </span>
                    {(user?.role === 'Admin' || user?.role === 'Agent') && (
                        <Link to="/dashboard" className="btn btn-secondary btn-sm">Dashboard</Link>
                    )}
                    <button onClick={logout} className="btn btn-outline btn-sm">Logout</button>
                </div>
            </header>

            {/* Toolbar: Filters + Actions */}
            <div className="toolbar">
                <div className="filters">
                    <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)}>
                        <option value="">All Statuses</option>
                        <option value="Open">Open</option>
                        <option value="InProgress">In Progress</option>
                        <option value="Resolved">Resolved</option>
                        <option value="Closed">Closed</option>
                    </select>

                    <select value={priorityFilter} onChange={e => setPriorityFilter(e.target.value)}>
                        <option value="">All Priorities</option>
                        <option value="Low">Low</option>
                        <option value="Medium">Medium</option>
                        <option value="High">High</option>
                    </select>

                    <form onSubmit={handleSearch} className="search-form">
                        <input
                            type="text"
                            placeholder="Search tickets..."
                            value={searchTerm}
                            onChange={e => setSearchTerm(e.target.value)}
                        />
                        <button type="submit" className="btn btn-secondary btn-sm">Search</button>
                    </form>
                </div>

                <button onClick={() => navigate('/tickets/new')} className="btn btn-primary">
                    + New Ticket
                </button>
            </div>

            {/* Error */}
            {error && <div className="error-message">{error}</div>}

            {/* Loading */}
            {loading ? (
                <div className="loading">Loading tickets...</div>
            ) : tickets.length === 0 ? (
                <div className="empty-state">
                    <p>No tickets found. Create one to get started!</p>
                </div>
            ) : (
                /* Ticket Table */
                <div className="table-wrapper">
                    <table className="ticket-table">
                        <thead>
                            <tr>
                                <th>#</th>
                                <th>Title</th>
                                <th>Status</th>
                                <th>Priority</th>
                                <th>Created By</th>
                                <th>Assigned To</th>
                                <th>Created</th>
                                <th>Action</th>
                            </tr>
                        </thead>
                        <tbody>
                            {tickets.map(t => (
                                <tr key={t.id}>
                                    <td>{t.id}</td>
                                    <td className="ticket-title">{t.title}</td>
                                    <td><span className={getStatusBadgeClass(t.status)}>{t.status}</span></td>
                                    <td><span className={getPriorityBadgeClass(t.priority)}>{t.priority}</span></td>
                                    <td>{t.createdByUserName}</td>
                                    <td>{t.assignedToUserName || '—'}</td>
                                    <td>{new Date(t.createdAt).toLocaleDateString()}</td>
                                    <td>
                                        <Link to={`/tickets/${t.id}`} className="btn btn-secondary btn-sm">
                                            View
                                        </Link>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}
        </div>
    );
}
