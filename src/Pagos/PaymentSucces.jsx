// src/Calendar/PaymentSuccess.jsx
import React from 'react';
import { useNavigate } from 'react-router-dom';

const PaymentSuccess = () => {
  const navigate = useNavigate();

  const handleBookClasses = () => {
    navigate('/calendar');
  };

  // Estilos inline para el botón flotante
  const buttonStyle = {
    display: 'inline-block',
    backgroundColor: '#10b981',
    backgroundImage: 'linear-gradient(to right, #10b981, #059669)',
    color: 'white',
    padding: '18px 40px',
    borderRadius: '14px',
    fontWeight: 'bold',
    fontSize: '20px',
    border: 'none',
    cursor: 'pointer',
    textDecoration: 'none',
    boxShadow: '0 12px 24px rgba(16, 185, 129, 0.3)',
    transition: 'all 0.3s ease',
    position: 'relative',
    overflow: 'hidden',
    animation: 'float 3s ease-in-out infinite',
    letterSpacing: '0.5px'
  };

  // Estilo para el hover
  const buttonHoverStyle = {
    transform: 'translateY(-6px)',
    boxShadow: '0 24px 48px rgba(16, 185, 129, 0.4)'
  };

  // Efecto de brillo en hover
  const buttonShineStyle = {
    position: 'absolute',
    top: '-50%',
    left: '-50%',
    width: '200%',
    height: '200%',
    background: 'linear-gradient(to right, transparent, rgba(255, 255, 255, 0.3), transparent)',
    transform: 'rotate(30deg)',
    transition: 'transform 0.6s ease'
  };

  return (
    <div style={{
      minHeight: '100vh',
      background: 'linear-gradient(135deg, #d1fae5 0%, #f0fdf4 100%)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '32px 16px',
      fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif'
    }}>
      <div style={{
        maxWidth: '600px',
        width: '100%',
        background: 'white',
        borderRadius: '28px',
        boxShadow: '0 24px 72px rgba(16, 185, 129, 0.15)',
        padding: '56px 40px',
        textAlign: 'center',
        position: 'relative',
        overflow: 'hidden',
        border: '1px solid rgba(16, 185, 129, 0.1)'
      }}>
        {/* Elementos decorativos */}
        <div style={{
          position: 'absolute',
          top: '-120px',
          right: '-120px',
          width: '350px',
          height: '350px',
          backgroundColor: '#d1fae5',
          borderRadius: '50%',
          opacity: '0.25'
        }}></div>
        
        <div style={{
          position: 'absolute',
          bottom: '-120px',
          left: '-120px',
          width: '350px',
          height: '350px',
          backgroundColor: '#bbf7d0',
          borderRadius: '50%',
          opacity: '0.25'
        }}></div>

        {/* Ícono de éxito grande */}
        <div style={{
          width: '100px',
          height: '100px',
          background: 'linear-gradient(135deg, #10b981, #059669)',
          borderRadius: '50%',
          margin: '0 auto 36px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          boxShadow: '0 12px 36px rgba(16, 185, 129, 0.25)',
          animation: 'pulse 2s infinite'
        }}>
          <svg 
            style={{ width: '48px', height: '48px', color: 'white' }} 
            fill="none" 
            stroke="currentColor" 
            viewBox="0 0 24 24"
          >
            <path 
              strokeLinecap="round" 
              strokeLinejoin="round" 
              strokeWidth="3" 
              d="M5 13l4 4L19 7"
            />
          </svg>
        </div>

        {/* Título principal */}
        <h1 style={{
          fontSize: '42px',
          fontWeight: '800',
          color: '#111827',
          marginBottom: '20px',
          lineHeight: '1.2'
        }}>
          Payment Completed Successfully! 🎉
        </h1>

        {/* Mensaje principal */}
        <p style={{
          color: '#4b5563',
          fontSize: '20px',
          lineHeight: '1.6',
          marginBottom: '40px',
          maxWidth: '480px',
          marginLeft: 'auto',
          marginRight: 'auto'
        }}>
          Thank you for your purchase! The classes have been added to your account balance and are ready to use.
        </p>

        {/* Botón principal - Book Classes */}
        <div style={{ marginBottom: '32px' }}>
          <button
            onClick={handleBookClasses}
            style={buttonStyle}
            onMouseEnter={(e) => {
              e.currentTarget.style.transform = buttonHoverStyle.transform;
              e.currentTarget.style.boxShadow = buttonHoverStyle.boxShadow;
              e.currentTarget.style.animation = 'none';
              const shine = e.currentTarget.querySelector('.shine');
              if (shine) {
                shine.style.transform = 'rotate(30deg) translateX(100%)';
                shine.style.transition = 'transform 0.8s ease';
              }
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.transform = 'translateY(0)';
              e.currentTarget.style.boxShadow = buttonStyle.boxShadow;
              e.currentTarget.style.animation = 'float 3s ease-in-out infinite';
              const shine = e.currentTarget.querySelector('.shine');
              if (shine) {
                shine.style.transform = 'rotate(30deg) translateX(-100%)';
              }
            }}
          >
            <div 
              className="shine"
              style={{
                ...buttonShineStyle,
                transform: 'rotate(30deg) translateX(-100%)'
              }}
            ></div>
            Book Your Classes Now ✨
          </button>
        </div>

        {/* Mensaje de confirmación */}
        <div style={{
          background: 'linear-gradient(to right, #f0fdf4, #ecfdf5)',
          borderRadius: '16px',
          padding: '24px',
          marginTop: '32px',
          border: '1px solid #d1fae5'
        }}>
          <p style={{
            color: '#065f46',
            fontSize: '16px',
            fontWeight: '600',
            marginBottom: '8px'
          }}>
            ✅ What happens next:
          </p>
          <ul style={{
            color: '#047857',
            fontSize: '15px',
            lineHeight: '1.5',
            textAlign: 'left',
            paddingLeft: '20px',
            margin: '0'
          }}>
            <li style={{ marginBottom: '6px' }}>Classes are now available in your account</li>
            <li style={{ marginBottom: '6px' }}>Book your preferred time slots in the calendar</li>
            <li>A confirmation email has been sent to your inbox</li>
          </ul>
        </div>

        
      </div>

      {/* Animación CSS */}
      <style>{`
        @keyframes float {
          0%, 100% { 
            transform: translateY(0); 
            box-shadow: 0 12px 24px rgba(16, 185, 129, 0.3);
          }
          50% { 
            transform: translateY(-15px); 
            box-shadow: 0 20px 40px rgba(16, 185, 129, 0.4);
          }
        }
        
        @keyframes pulse {
          0%, 100% { 
            transform: scale(1);
            box-shadow: 0 12px 36px rgba(16, 185, 129, 0.25);
          }
          50% { 
            transform: scale(1.05);
            box-shadow: 0 16px 48px rgba(16, 185, 129, 0.35);
          }
        }
        
        @keyframes fadeIn {
          from { opacity: 0; transform: translateY(20px); }
          to { opacity: 1; transform: translateY(0); }
        }
        
        body {
          margin: 0;
          padding: 0;
        }
      `}</style>
    </div>
  );
};

export default PaymentSuccess;