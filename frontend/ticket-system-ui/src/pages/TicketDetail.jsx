import { useEffect, useState, useContext } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import { getTicket, updateTicket, getComments, createComment, deleteTicket } from '../api/ticketService';

export default function TicketDetail() {
    const { id } = useParams();
    const navigate = useNavigate();
    const { user } = useContext(AuthContext);

    const [ticket, setTicket] = useState(null);
    const [comments, setComments] = useState([]);
    const [newComment, setNewComment] = useState('');
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    // Edit fields (for Agents/Admins)
    const [status, setStatus] = useState('');
    const [priority, setPriority] = useState('');
    const [assignedToUserId, setAssignedToUserId] = useState('');

    const isStaff = user?.role === 'Admin' || user?.role === 'Agent';

    useEffect(() => {
        loadData();
    }, [id]);

    const loadData = async () => {
        setLoading(true);
        try {
            const [ticketRes, commentsRes] = await Promise.all([
                getTicket(id),
                getComments(id)
            ]);
            setTicket(ticketRes.data);
            setComments(Array.isArray(commentsRes.data) ? commentsRes.data : [commentsRes.data].filter(Boolean));

            // Initialize edit fields
            setStatus(ticketRes.data.status);
            setPriority(ticketRes.data.priority);
            setAssignedToUserId(ticketRes.data.assignedToUserId || '');
        } catch (err) {
            setError('Failed to load ticket');
        } finally {
            setLoading(false);
        }
    };

    const handleUpdate = async () => {
        try {
            const statusMap = { 'Open': 0, 'InProgress': 1, 'Resolved': 2, 'Closed': 3 };
            const priorityMap = { 'Low': 0, 'Medium': 1, 'High': 2 };

            const data = {
                status: statusMap[status],
                priority: priorityMap[priority],
            };
            if (assignedToUserId) data.assignedToUserId = Number(assignedToUserId);

            await updateTicket(id, data);
            await loadData();
        } catch (err) {
            setError(err.response?.data?.message || 'Failed to update ticket');
        }
    };

    const handleAddComment = async (e) => {
        e.preventDefault();
        if (!newComment.trim()) return;
        try {
            await createComment(id, { body: newComment });
            setNewComment('');
            const commentsRes = await getComments(id);
            setComments(Array.isArray(commentsRes.data) ? commentsRes.data : [commentsRes.data].filter(Boolean));
        } catch (err) {
            setError('Failed to add comment');
        }
    };

    const handleDelete = async () => {
        if (!window.confirm('Are you sure you want to delete this ticket?')) return;
        try {
            await deleteTicket(id);
            navigate('/tickets');
        } catch (err) {
            setError(err.response?.data?.message || 'Failed to delete ticket');
        }
    };

    if (loading) return <div className="page-container"><div className="loading">Loading ticket...</div></div>;
    if (!ticket) return <div className="page-container"><div className="error-message">Ticket not found</div></div>;

    return (
        <div className="page-container">
            {/* Back nav */}
            <button onClick={() => navigate('/tickets')} className="btn btn-outline btn-sm" style={{ marginBottom: '16px' }}>
                ← Back to Tickets
            </button>

            {error && <div className="error-message">{error}</div>}

            {/* Ticket Header */}
            <div className="detail-card">
                <div className="detail-header">
                    <h2>#{ticket.id} — {ticket.title}</h2>
                    {user?.role === 'Admin' && (
                        <button onClick={handleDelete} className="btn btn-danger btn-sm">Delete</button>
                    )}
                </div>

                <p className="ticket-description">{ticket.description}</p>

                <div className="detail-meta">
                    <div><strong>Status:</strong> <span className={`badge badge-${ticket.status.toLowerCase()}`}>{ticket.status}</span></div>
                    <div><strong>Priority:</strong> <span className={`badge badge-${ticket.priority.toLowerCase()}`}>{ticket.priority}</span></div>
                    <div><strong>Created by:</strong> {ticket.createdByUserName}</div>
                    <div><strong>Assigned to:</strong> {ticket.assignedToUserName || 'Unassigned'}</div>
                    <div><strong>Created:</strong> {new Date(ticket.createdAt).toLocaleString()}</div>
                    <div><strong>Updated:</strong> {new Date(ticket.updatedAt).toLocaleString()}</div>
                </div>
            </div>

            {/* Staff Controls */}
            {isStaff && (
                <div className="detail-card">
                    <h3>Update Ticket</h3>
                    <div className="staff-controls">
                        <div className="form-group">
                            <label>Status</label>
                            <select value={status} onChange={e => setStatus(e.target.value)}>
                                <option value="Open">Open</option>
                                <option value="InProgress">In Progress</option>
                                <option value="Resolved">Resolved</option>
                                <option value="Closed">Closed</option>
                            </select>
                        </div>

                        <div className="form-group">
                            <label>Priority</label>
                            <select value={priority} onChange={e => setPriority(e.target.value)}>
                                <option value="Low">Low</option>
                                <option value="Medium">Medium</option>
                                <option value="High">High</option>
                            </select>
                        </div>

                        <div className="form-group">
                            <label>Assign to User ID</label>
                            <input
                                type="number"
                                placeholder="User ID"
                                value={assignedToUserId}
                                onChange={e => setAssignedToUserId(e.target.value)}
                            />
                        </div>

                        <button onClick={handleUpdate} className="btn btn-primary btn-sm">Save Changes</button>
                    </div>
                </div>
            )}

            {/* Comments */}
            <div className="detail-card">
                <h3>💬 Comments ({comments.length})</h3>

                {comments.length === 0 ? (
                    <p className="empty-state">No comments yet.</p>
                ) : (
                    <div className="comment-list">
                        {comments.map(c => (
                            <div key={c.id} className="comment">
                                <div className="comment-header">
                                    <strong>{c.userName}</strong>
                                    <span className="comment-time">{new Date(c.createdAt).toLocaleString()}</span>
                                </div>
                                <p>{c.body}</p>
                            </div>
                        ))}
                    </div>
                )}

                <form onSubmit={handleAddComment} className="comment-form">
                    <textarea
                        placeholder="Add a comment..."
                        value={newComment}
                        onChange={e => setNewComment(e.target.value)}
                        rows={3}
                        required
                    />
                    <button type="submit" className="btn btn-primary btn-sm">Post Comment</button>
                </form>
            </div>
        </div>
    );
}
