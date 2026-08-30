import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';

import Login from './pages/Login';
import Register from './pages/Register';
import TicketList from './pages/TicketList';
import TicketDetail from './pages/TicketDetail';
import CreateTicket from './pages/CreateTicket';

function App() {
    return (
        <AuthProvider>
            <Router>
                <Routes>
                    <Route path="/" element={<Navigate to="/tickets" replace />} />
                    <Route path="/login" element={<Login />} />
                    <Route path="/register" element={<Register />} />

                    <Route path="/tickets" element={
                        <ProtectedRoute>
                            <TicketList />
                        </ProtectedRoute>
                    } />

                    <Route path="/tickets/new" element={
                        <ProtectedRoute>
                            <CreateTicket />
                        </ProtectedRoute>
                    } />

                    <Route path="/tickets/:id" element={
                        <ProtectedRoute>
                            <TicketDetail />
                        </ProtectedRoute>
                    } />

                    {/* Placeholder for Phase 7 */}
                    <Route path="/dashboard" element={
                        <ProtectedRoute allowedRoles={['Admin', 'Agent']}>
                            <div className="page-container"><h2>Dashboard (Coming in Phase 7)</h2></div>
                        </ProtectedRoute>
                    } />
                </Routes>
            </Router>
        </AuthProvider>
    );
}

export default App;
