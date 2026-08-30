import { Navigate } from 'react-router-dom';
import { useContext } from 'react';
import { AuthContext } from '../context/AuthContext';

export default function ProtectedRoute({ children, allowedRoles }) {
    const { token, user } = useContext(AuthContext);

    if (!token) {
        return <Navigate to="/login" replace />;
    }

    if (allowedRoles && (!user || !allowedRoles.includes(user.role))) {
        return (
            <div style={{ textAlign: 'center', marginTop: '100px' }}>
                <h2>403 — Forbidden</h2>
                <p>You do not have permission to view this page.</p>
            </div>
        );
    }

    return children;
}
