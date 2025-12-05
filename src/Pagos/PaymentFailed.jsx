// src/Pagos/PaymentFailed.jsx (versión sin lucide-react)
import React, { useEffect } from 'react';
import { useSearchParams, Link } from 'react-router-dom';

const PaymentFailed = () => {
  const [searchParams] = useSearchParams();
  
  useEffect(() => {
    const sessionId = searchParams.get('session_id');
    if (sessionId) {
      console.log('Payment failed for session:', sessionId);
    }
  }, [searchParams]);

  return (
    <div className="min-h-screen bg-gradient-to-b from-red-50 to-white flex items-center justify-center p-4">
      <div className="max-w-md w-full">
        {/* Error Icon */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-24 h-24 bg-red-100 rounded-full mb-6">
            <span className="text-4xl text-red-600">❌</span>
          </div>
          
          <h1 className="text-3xl font-bold text-gray-900 mb-4">
            Payment Failed
          </h1>
          
          <p className="text-lg text-gray-700 mb-2">
            Sorry, we couldn't process your payment.
          </p>
          <p className="text-gray-600 mb-8">
            Please try again or use a different payment method.
          </p>
        </div>

        {/* Error Details (opcional) */}
        {searchParams.get('error') && (
          <div className="bg-red-50 border-l-4 border-red-500 p-4 rounded-r-lg mb-8">
            <p className="text-red-700 text-sm">
              Error: {searchParams.get('error')}
            </p>
          </div>
        )}

        {/* Action Buttons */}
        <div className="space-y-4">
          <Link
            to="/comprar"
            className="block w-full bg-gradient-to-r from-red-600 to-red-700 hover:from-red-700 hover:to-red-800 text-white py-4 px-6 rounded-xl font-semibold text-lg transition-all duration-300 transform hover:-translate-y-0.5 hover:shadow-lg flex items-center justify-center"
          >
            <span className="mr-3">↻</span>
            Try Again
          </Link>
        </div>

        {/* Help Text */}
        <div className="mt-8 text-center text-sm text-gray-500">
          <p>
            Need help?{' '}
            <a 
              href="mailto:support@spanishclasses.com" 
              className="text-red-600 hover:underline font-medium"
            >
              Contact support
            </a>
          </p>
        </div>
      </div>
    </div>
  );
};

export default PaymentFailed;