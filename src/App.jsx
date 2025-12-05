// src/App.jsx
import { BrowserRouter as Router, Routes, Route, Navigate } from "react-router-dom";
import { GoogleOAuthProvider } from '@react-oauth/google';
import { UnreadMessagesProvider } from "./contexts/UnreadMessagesContext";

// HomePage
import MainLayout from "./HomePage/MainLayout";
import HomePage from "./HomePage/HomePage";
import { Contact } from "./HomePage/Contact";

// Login
import Login from "./Login/Login";
import Register from "./Login/Register";
import ChangePassword from "./Login/ChangePassword";
import PasswordResetConfirm from "./Login/PasswordResetConfirm";
import PasswordResetRequest from "./Login/PasswordResetRequest";

// Pages
import NotFoundPage from "./pages/NotFoundPage";

// Calendario
import Calendario from "./Calendar/Calendario";
import UserProfile from "./Login/UserProfile";

// Chat
import ChatPage from "./ChatApp/ChatPage";
import TeacherRecurrentSchedule from "./Calendar/TeacherRecurrentSchedule";

// Pagos
import CompraClases from "./Pagos/CompraClases";
import PaymentSuccess from "./Pagos/PaymentSucces";
import PaymentFailed from "./Pagos/PaymentFailed"; // ← ¡QUITA EL ESPACIO AL FINAL!
//                            No debería haber espacio aquí ^


function PrivateRoute({ children }) {
  const token = localStorage.getItem("token");
  return token ? children : <Navigate to="/login" replace />;
}

function App() {
  return (
    <GoogleOAuthProvider clientId="430380050745-9gd6tn0tkdme2538u9ck6o5ef0ke07ie.apps.googleusercontent.com">
      <UnreadMessagesProvider>
        <Router>
          <Routes>
            <Route element={<MainLayout />}>
              {/* Públicas */}
              <Route path="/" element={<HomePage />} />
              <Route path="/login" element={<Login />} />
              <Route path="/register" element={<Register />} />
              <Route path="/change-password" element={<ChangePassword />} />
              <Route path="/password-reset" element={<PasswordResetRequest />} />
              <Route path="/password-reset-confirm/:uid/:token" element={<PasswordResetConfirm />} />
              <Route path="/profile" element={<UserProfile />} />
              <Route path="/contact" element={<Contact />} />
              <Route path="/calendar" element={<Calendario />} />
              <Route path="/comprar" element={<CompraClases />} />
              <Route path="/succes" element={<PaymentSuccess />} />
              <Route path="/failed" element={<PaymentFailed />} /> {/* ← Aquí también correcto */}
              <Route path="/profileU" element={<UserProfile />} />
              <Route path="/availability" element={<TeacherRecurrentSchedule />} />

              {/* Chat */}
              <Route path="/chat" element={
                <PrivateRoute>
                  <ChatPage />
                </PrivateRoute>
              } />

              {/* 404 */}
              <Route path="*" element={<NotFoundPage />} />
            </Route>
          </Routes>
        </Router>
      </UnreadMessagesProvider>
    </GoogleOAuthProvider>
  );
}

export default App;