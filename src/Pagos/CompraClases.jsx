import React, { useState, useEffect } from 'react';
import { loadStripe } from '@stripe/stripe-js';

const stripePromise = loadStripe("pk_live_51RnJiGKCnLXSMRVtgboEUj1UXsE4ivqxUEiTYp1T6RiwgmUXbjfJ4KAxoKLrnqPvz2dgTaerGdKK6oZDWedGQ8lf00snGuPAMY");

// Configurar la URL base para todas las peticiones
const API_BASE_URL = 'https://manelteacher.pythonanywhere.com/';
const FRONTEND_URL = window.location.origin; // URL actual del frontend

const apiRequest = async (url, options = {}) => {
  try {
    const fullUrl = url.startsWith('http') ? url : `${API_BASE_URL}${url}`;
    
    // OBTENER TOKEN DE LOCALSTORAGE
    const token = localStorage.getItem('token') || 
                  localStorage.getItem('auth_token') ||
                  sessionStorage.getItem('token');
    
    console.log('🔑 Token encontrado:', token ? 'SÍ' : 'NO');
    
    const headers = {
      'Content-Type': 'application/json',
      'ngrok-skip-browser-warning': 'true',
      ...options.headers,
    };

    // AÑADIR TOKEN SI EXISTE
    if (token) {
      headers['Authorization'] = `Token ${token}`;
      console.log('✅ Token añadido a la cabecera');
    }

    const config = {
      headers,
      credentials: 'include',
      ...options,
    };

    if (options.body && typeof options.body === 'object') {
      config.body = JSON.stringify(options.body);
    }

    console.log('Requesting:', fullUrl, config);
    
    const response = await fetch(fullUrl, config);

    if (!response.ok) {
      // Si es 401 (no autenticado), redirigir a login
      if (response.status === 401) {
        console.warn('⚠️ 401 Unauthorized - Redirigiendo a login');
        // Redirigir a la página de login
        window.location.href = '/login?redirect=' + encodeURIComponent(window.location.pathname);
        throw new Error('No autenticado. Por favor inicia sesión.');
      }
      
      const errorText = await response.text();
      console.error('HTTP error details:', {
        status: response.status,
        statusText: response.statusText,
        error: errorText
      });
      
      let errorMessage = `HTTP error! status: ${response.status}`;
      try {
        const errorData = JSON.parse(errorText);
        if (errorData.error || errorData.detail) {
          errorMessage = errorData.error || errorData.detail;
        }
      } catch (e) {
        if (errorText) {
          errorMessage = errorText.substring(0, 100);
        }
      }
      
      throw new Error(errorMessage);
    }

    const data = await response.json();
    console.log('Response received:', data);
    return data;
  } catch (error) {
    console.error('API request error:', error);
    throw error;
  }
};

const CompraClases = () => {
  const [cart, setCart] = useState({ items: [], total: 0, total_quantity: 0 });
  const [prices, setPrices] = useState({});
  const [loading, setLoading] = useState(true);
  const [processingPayment, setProcessingPayment] = useState(false);
  const [message, setMessage] = useState('');
  const [sessionId, setSessionId] = useState(null);
  
  const [selectedQuantities, setSelectedQuantities] = useState({
    25: 5,
    50: 5,
    80: 5
  });

  const durations = [
    { minutes: 25, label: '25 minutes', price: 6 },
    { minutes: 50, label: '50 minutes', price: 12 },
    { minutes: 80, label: '80 minutes', price: 16 }
  ];

  useEffect(() => {
    loadInitialData();
  }, []);

  useEffect(() => {
    // Verificar pago después de redirección desde Stripe
    const query = new URLSearchParams(window.location.search);
    const stripeSessionId = query.get('session_id');
    
    if (stripeSessionId) {
      verifyPayment(stripeSessionId);
      // Limpiar el parámetro de la URL
      window.history.replaceState({}, document.title, window.location.pathname);
    }
  }, []);

  const loadInitialData = async () => {
    try {
      setLoading(true);
      const [pricesRes, cartRes] = await Promise.all([
        apiRequest('/api/pagos/carrito/precios/'),
        apiRequest('/api/pagos/carrito/mi_carrito/')
      ]);
      
      console.log('Prices loaded:', pricesRes);
      console.log('Cart loaded:', cartRes);
      
      setPrices(pricesRes);
      setCart(cartRes);
    } catch (error) {
      console.error('Error loading data:', error);
      setMessage(`Error loading data: ${error.message}`);
      setTimeout(() => setMessage(''), 5000);
    } finally {
      setLoading(false);
    }
  };

  const verifyPayment = async (sessionId) => {
    try {
      setProcessingPayment(true);
      const response = await apiRequest('/api/pagos/ordenes/verificar_pago/', {
        method: 'POST',
        body: { session_id: sessionId }
      });
      
      console.log('Payment verification response:', response);
      
      if (response.estado === 'completada') {
        setMessage('¡Pago exitoso! Las clases han sido añadidas a tu cuenta.');
        // Recargar el carrito después de pago exitoso
        loadInitialData();
      } else {
        setMessage(`Estado del pago: ${response.mensaje}`);
      }
    } catch (error) {
      console.error('Error verifying payment:', error);
      setMessage(`Error verificando pago: ${error.message}`);
    } finally {
      setProcessingPayment(false);
      setTimeout(() => setMessage(''), 5000);
    }
  };

  const incrementQuantity = (durationMinutes) => {
    setSelectedQuantities(prev => ({
      ...prev,
      [durationMinutes]: prev[durationMinutes] + 1
    }));
  };

  const decrementQuantity = (durationMinutes) => {
    if (selectedQuantities[durationMinutes] > 1) {
      setSelectedQuantities(prev => ({
        ...prev,
        [durationMinutes]: prev[durationMinutes] - 1
      }));
    }
  };

  const handleQuantityChange = (durationMinutes, value) => {
    const numValue = parseInt(value);
    if (!isNaN(numValue) && numValue >= 1) {
      setSelectedQuantities(prev => ({
        ...prev,
        [durationMinutes]: numValue
      }));
    }
  };

  const addToCart = async (durationMinutes) => {
    const quantity = selectedQuantities[durationMinutes];
    try {
      const response = await apiRequest('/api/pagos/carrito/agregar_item/', {
        method: 'POST',
        body: {
          duracion_minutos: durationMinutes,
          cantidad: quantity
        }
      });
      
      setCart(response);
      setMessage(`${quantity} class${quantity > 1 ? 'es' : ''} added to cart!`);
      setTimeout(() => setMessage(''), 3000);
    } catch (error) {
      console.error('Error adding to cart:', error);
      setMessage(`Error adding to cart: ${error.message}`);
      setTimeout(() => setMessage(''), 3000);
    }
  };

  const updateQuantity = async (durationMinutes, newQuantity) => {
    if (newQuantity < 1) return;
    
    try {
      const response = await apiRequest('/api/pagos/carrito/actualizar_cantidad/', {
        method: 'POST',
        body: {
          duracion_minutos: durationMinutes,
          cantidad: newQuantity
        }
      });
      
      setCart(response);
    } catch (error) {
      console.error('Error updating quantity:', error);
      setMessage(`Error updating quantity: ${error.message}`);
      setTimeout(() => setMessage(''), 3000);
    }
  };

  const removeFromCart = async (durationMinutes) => {
    try {
      const response = await apiRequest('/api/pagos/carrito/eliminar_item/', {
        method: 'POST',
        body: {
          duracion_minutos: durationMinutes
        }
      });
      
      setCart(response);
      setMessage('Class removed from cart');
      setTimeout(() => setMessage(''), 3000);
    } catch (error) {
      console.error('Error removing from cart:', error);
      setMessage(`Error removing from cart: ${error.message}`);
      setTimeout(() => setMessage(''), 3000);
    }
  };

  const emptyCart = async () => {
    try {
      const response = await apiRequest('/api/pagos/carrito/vaciar_carrito/', {
        method: 'POST'
      });
      setCart({ items: [], total: 0, total_quantity: 0 });
      setMessage('Cart emptied');
      setTimeout(() => setMessage(''), 3000);
    } catch (error) {
      console.error('Error emptying cart:', error);
      setMessage(`Error emptying cart: ${error.message}`);
      setTimeout(() => setMessage(''), 3000);
    }
  };

  const quickPurchase = async (durationMinutes) => {
    const quantity = selectedQuantities[durationMinutes];
    setProcessingPayment(true);
    setMessage('Processing payment...');
    
    try {
      const response = await apiRequest('/api/pagos/ordenes/crear_orden_directa/', {
        method: 'POST',
        body: {
          duracion_minutos: durationMinutes,
          cantidad: quantity
        }
      });
      
      console.log('Order created:', response);
      setSessionId(response.session_id);
      
      const stripe = await stripePromise;
      const { error } = await stripe.redirectToCheckout({
        sessionId: response.session_id,
      });

      if (error) {
        console.error('Stripe redirect error:', error);
        setMessage(`Payment error: ${error.message}`);
        setProcessingPayment(false);
      }
    } catch (error) {
      console.error('Purchase error:', error);
      setMessage(`Purchase error: ${error.message}`);
      setProcessingPayment(false);
      setTimeout(() => setMessage(''), 5000);
    }
  };

  const proceedToCheckout = async () => {
    if (cart.items.length === 0) {
      setMessage('Your cart is empty');
      setTimeout(() => setMessage(''), 3000);
      return;
    }

    setProcessingPayment(true);
    setMessage('Creating checkout session...');
    
    try {
      const response = await apiRequest('/api/pagos/ordenes/crear_orden_desde_carrito/', {
        method: 'POST'
      });
      
      console.log('Checkout response:', response);
      setSessionId(response.session_id);
      
      const stripe = await stripePromise;
      const { error } = await stripe.redirectToCheckout({
        sessionId: response.session_id,
      });

      if (error) {
        console.error('Stripe checkout error:', error);
        setMessage(`Checkout error: ${error.message}`);
        setProcessingPayment(false);
      }
    } catch (error) {
      console.error('Checkout error:', error);
      setMessage(`Checkout error: ${error.message}`);
      setProcessingPayment(false);
      setTimeout(() => setMessage(''), 5000);
    }
  };

    if (loading) {
    return (
      <div className="min-h-screen bg-[#F8C169] flex items-center justify-center px-4">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600 font-medium">Loading classes...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F8C169] py-6 sm:py-8 lg:py-12 px-3 sm:px-4 lg:px-6">
      <div className="max-w-7xl mx-auto">
        

        {message && (
          <div className="max-w-4xl mx-auto mb-4 sm:mb-6 lg:mb-8 px-2 animate-fade-in">
            <div className={`px-4 sm:px-6 py-3 sm:py-4 rounded-xl sm:rounded-2xl shadow-lg text-center text-sm sm:text-base font-medium ${
              message.includes('Error') || message.includes('error') 
                ? 'bg-gradient-to-r from-red-500 to-red-600 text-white' 
                : message.includes('¡Pago exitoso') || message.includes('success')
                ? 'bg-gradient-to-r from-green-500 to-emerald-600 text-white'
                : 'bg-gradient-to-r from-blue-500 to-blue-600 text-white'
            }`}>
              {message}
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6 lg:gap-8 lg:gap-10 px-2">
          {/* Available Classes Section */}
          <div className="bg-white rounded-xl sm:rounded-2xl shadow-xl sm:shadow-2xl p-4 sm:p-6 lg:p-8 border border-gray-100">
            <div className="flex items-center justify-between mb-6 sm:mb-8">
              <div>
                <h2 className="text-xl sm:text-2xl lg:text-3xl font-bold text-gray-900">Available Classes</h2>
                <p className="text-xs sm:text-sm text-gray-500 mt-1 sm:mt-2">Choose duration and quantity</p>
              </div>
              <div className="w-8 h-8 sm:w-10 sm:h-10 lg:w-12 lg:h-12 rounded-full bg-blue-100 flex items-center justify-center">
                <span className="text-lg sm:text-xl lg:text-2xl">📚</span>
              </div>
            </div>
            
            <div className="space-y-4 sm:space-y-6 lg:space-y-8">
              {durations.map((duration) => {
                const quantity = selectedQuantities[duration.minutes];
                const totalPrice = (duration.price * quantity).toFixed(2);
                
                return (
                  <div key={duration.minutes} className="bg-gradient-to-br from-white to-gray-50 border border-gray-100 sm:border-2 rounded-xl sm:rounded-2xl p-4 sm:p-6 lg:p-8 hover:border-blue-200 hover:shadow-lg sm:hover:shadow-xl transition-all duration-300">
                    <div className="flex flex-col sm:flex-row justify-between items-start mb-4 sm:mb-6">
                      <div className="mb-4 sm:mb-0 w-full sm:w-auto">
                        <div className="inline-block bg-blue-100 text-blue-800 px-2 sm:px-3 py-1 sm:py-2 rounded-full text-xs sm:text-sm font-semibold mb-2 sm:mb-3">
                          {duration.label}
                        </div>
                        <h3 className="text-lg sm:text-xl lg:text-2xl font-bold text-gray-900 mb-1 sm:mb-2">
                          €{duration.price} <span className="text-sm sm:text-base lg:text-lg font-normal text-gray-500">/class</span>
                        </h3>
                        <p className="text-xs sm:text-sm text-gray-600">Perfect for focused learning sessions</p>
                      </div>
                      <div className="text-right w-full sm:w-auto mt-2 sm:mt-0">
                        <div className="text-xl sm:text-2xl lg:text-3xl font-bold text-gray-900">€{totalPrice}</div>
                        <div className="text-xs sm:text-sm text-gray-500 mt-1">for {quantity} class{quantity > 1 ? 'es' : ''}</div>
                      </div>
                    </div>

                    <div className="mb-4 sm:mb-6">
                      <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-2 sm:mb-3">
                        Select number of classes:
                      </label>
                      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between bg-gray-50 rounded-lg sm:rounded-xl p-3 sm:p-4 space-y-3 sm:space-y-0">
                        <div className="flex items-center justify-center sm:justify-start space-x-2 sm:space-x-3 lg:space-x-4">
                          <button
                            onClick={() => decrementQuantity(duration.minutes)}
                            disabled={quantity <= 1}
                            className="w-10 h-10 sm:w-12 sm:h-12 rounded-lg sm:rounded-xl bg-white border border-gray-200 sm:border-2 hover:bg-gray-50 hover:border-gray-300 active:bg-gray-100 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200 flex items-center justify-center shadow-sm"
                          >
                            <span className="text-xl sm:text-2xl font-bold text-gray-700">−</span>
                          </button>
                          
                          <div className="relative">
                            <input
                              type="number"
                              min="1"
                              value={quantity}
                              onChange={(e) => handleQuantityChange(duration.minutes, e.target.value)}
                              className="w-16 sm:w-20 lg:w-24 h-10 sm:h-12 text-center text-lg sm:text-xl lg:text-2xl font-bold text-gray-900 bg-white border border-gray-200 sm:border-2 rounded-lg sm:rounded-xl focus:outline-none focus:border-blue-500 focus:ring-1 sm:focus:ring-2 focus:ring-blue-200"
                            />
                            <div className="absolute -bottom-5 sm:-bottom-6 left-1/2 transform -translate-x-1/2 text-xs text-gray-500 whitespace-nowrap">
                              classes
                            </div>
                          </div>
                          
                          <button
                            onClick={() => incrementQuantity(duration.minutes)}
                            className="w-10 h-10 sm:w-12 sm:h-12 rounded-lg sm:rounded-xl bg-white border border-gray-200 sm:border-2 hover:bg-gray-50 hover:border-gray-300 active:bg-gray-100 transition-all duration-200 flex items-center justify-center shadow-sm"
                          >
                            <span className="text-xl sm:text-2xl font-bold text-gray-700">+</span>
                          </button>
                        </div>
                        
                        <div className="text-center sm:text-right">
                          <div className="text-lg sm:text-xl lg:text-2xl font-bold text-gray-900">€{totalPrice}</div>
                          <div className="text-xs sm:text-sm text-gray-500">Total</div>
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                      <button
                        onClick={() => quickPurchase(duration.minutes)}
                        disabled={processingPayment}
                        className="group bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 text-white py-3 sm:py-4 px-4 sm:px-6 rounded-lg sm:rounded-xl font-semibold text-sm sm:text-base lg:text-lg transition-all duration-300 transform hover:-translate-y-1 hover:shadow-lg sm:hover:shadow-2xl disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none flex items-center justify-center"
                      >
                        {processingPayment ? (
                          <>
                            <div className="animate-spin rounded-full h-4 w-4 sm:h-5 sm:w-5 border-b-2 border-white mr-2 sm:mr-3"></div>
                            Processing...
                          </>
                        ) : (
                          <>
                            Buy Now
                            <svg className="w-4 h-4 sm:w-5 sm:h-5 ml-1 sm:ml-2 group-hover:translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14 5l7 7m0 0l-7 7m7-7H3" />
                            </svg>
                          </>
                        )}
                      </button>
                      
                      <button
                        onClick={() => addToCart(duration.minutes)}
                        className="group bg-white border border-gray-200 sm:border-2 hover:border-blue-500 hover:bg-blue-50 text-gray-800 hover:text-blue-700 py-3 sm:py-4 px-4 sm:px-6 rounded-lg sm:rounded-xl font-semibold text-sm sm:text-base lg:text-lg transition-all duration-300 transform hover:-translate-y-1 hover:shadow-lg sm:hover:shadow-xl flex items-center justify-center"
                      >
                        <svg className="w-4 h-4 sm:w-5 sm:h-5 mr-1 sm:mr-2 group-hover:text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z" />
                        </svg>
                        Add to Cart
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            
          </div>

          {/* Shopping Cart Section */}
          <div className="bg-white rounded-xl sm:rounded-2xl shadow-xl sm:shadow-2xl p-4 sm:p-6 lg:p-8 border border-gray-100">
            <div className="flex items-center justify-between mb-6 sm:mb-8">
              <div>
                <h2 className="text-xl sm:text-2xl lg:text-3xl font-bold text-gray-900">Shopping Cart</h2>
                <p className="text-xs sm:text-sm text-gray-500 mt-1 sm:mt-2">Review and checkout</p>
              </div>
              <div className="w-8 h-8 sm:w-10 sm:h-10 lg:w-12 lg:h-12 rounded-full bg-orange-100 flex items-center justify-center">
                <span className="text-lg sm:text-xl lg:text-2xl">🛒</span>
              </div>
            </div>

            {cart.items.length === 0 ? (
              <div className="text-center py-8 sm:py-12 lg:py-16">
                <div className="text-gray-300 text-4xl sm:text-5xl lg:text-6xl xl:text-7xl mb-4 sm:mb-6">🛒</div>
                <h3 className="text-lg sm:text-xl lg:text-2xl font-medium text-gray-400 mb-2 sm:mb-3">Your cart is empty</h3>
                <p className="text-xs sm:text-sm text-gray-400">Add some classes to get started!</p>
              </div>
            ) : (
              <>
                <div className="space-y-4 sm:space-y-6 mb-6 sm:mb-8">
                  {cart.items.map((item) => (
                    <div key={item.duracion_minutos} className="bg-gradient-to-r from-gray-50 to-white border border-gray-100 sm:border-2 rounded-xl sm:rounded-2xl p-3 sm:p-4 lg:p-6 hover:border-blue-100 transition-all">
                      <div className="flex justify-between items-start mb-3 sm:mb-4">
                        <div className="max-w-[70%]">
                          <div className="inline-block bg-blue-100 text-blue-800 px-2 sm:px-3 py-1 rounded-full text-xs font-semibold mb-1 sm:mb-2">
                            {item.duracion_display}
                          </div>
                          <h4 className="text-base sm:text-lg lg:text-xl font-bold text-gray-900">
                            €{item.precio_unitario} <span className="text-xs sm:text-sm font-normal text-gray-500">per class</span>
                          </h4>
                        </div>
                        <button
                          onClick={() => removeFromCart(item.duracion_minutos)}
                          className="text-gray-400 hover:text-red-500 hover:bg-red-50 p-1 sm:p-2 rounded-full transition-colors flex-shrink-0"
                          aria-label="Remove item"
                        >
                          <svg className="w-4 h-4 sm:w-5 sm:h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                          </svg>
                        </button>
                      </div>
                      
                      <div className="flex flex-col sm:flex-row justify-between items-center gap-3 sm:gap-4 lg:gap-6">
                        <div className="flex flex-col sm:flex-row items-center sm:items-start space-y-2 sm:space-y-0 sm:space-x-2 lg:space-x-4 w-full sm:w-auto">
                          <div className="flex items-center bg-white border border-gray-200 sm:border-2 rounded-lg sm:rounded-xl p-1 sm:p-2">
                            <button
                              onClick={() => updateQuantity(item.duracion_minutos, item.cantidad - 1)}
                              className="w-8 h-8 sm:w-10 sm:h-10 rounded-md sm:rounded-lg hover:bg-gray-100 flex items-center justify-center transition-colors"
                              aria-label="Decrease quantity"
                            >
                              <span className="text-lg sm:text-xl font-bold text-gray-700">−</span>
                            </button>
                            <span className="w-12 sm:w-16 text-center text-base sm:text-lg lg:text-xl font-bold text-gray-900 mx-2 sm:mx-4">
                              {item.cantidad}
                            </span>
                            <button
                              onClick={() => updateQuantity(item.duracion_minutos, item.cantidad + 1)}
                              className="w-8 h-8 sm:w-10 sm:h-10 rounded-md sm:rounded-lg hover:bg-gray-100 flex items-center justify-center transition-colors"
                              aria-label="Increase quantity"
                            >
                              <span className="text-lg sm:text-xl font-bold text-gray-700">+</span>
                            </button>
                          </div>
                          <span className="text-xs sm:text-sm lg:text-base text-gray-600 font-medium text-center sm:text-left">
                            {item.cantidad} class{item.cantidad > 1 ? 'es' : ''}
                          </span>
                        </div>
                        <div className="text-center sm:text-right w-full sm:w-auto">
                          <div className="text-lg sm:text-xl lg:text-2xl font-bold text-gray-900">€{item.subtotal}</div>
                          <div className="text-xs sm:text-sm text-gray-500">Subtotal</div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="bg-gradient-to-br from-gray-50 to-white border border-gray-100 sm:border-2 rounded-xl sm:rounded-2xl p-4 sm:p-6 lg:p-8">
                  <div className="space-y-3 sm:space-y-4 lg:space-y-6 mb-4 sm:mb-6 lg:mb-8">
                    <div className="flex justify-between items-center">
                      <span className="text-xs sm:text-sm lg:text-base text-gray-600">Total Classes:</span>
                      <span className="text-base sm:text-lg lg:text-xl font-bold text-gray-900">{cart.total_quantity}</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-xs sm:text-sm lg:text-base text-gray-600">Items in Cart:</span>
                      <span className="text-base sm:text-lg lg:text-xl font-bold text-gray-900">{cart.items.length}</span>
                    </div>
                    <div className="border-t border-gray-200 pt-3 sm:pt-4 lg:pt-6">
                      <div className="flex justify-between items-center">
                        <span className="text-lg sm:text-xl lg:text-2xl font-bold text-gray-900">Total Amount:</span>
                        <span className="text-xl sm:text-2xl lg:text-3xl font-bold text-blue-600">€{cart.total}</span>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-3 sm:space-y-4">
                    <button
                      onClick={proceedToCheckout}
                      disabled={processingPayment || cart.items.length === 0}
                      className="w-full bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-600 hover:to-emerald-700 text-white py-3 sm:py-4 lg:py-5 px-4 sm:px-6 rounded-lg sm:rounded-xl font-bold text-base sm:text-lg lg:text-xl transition-all duration-300 transform hover:-translate-y-1 hover:shadow-lg sm:hover:shadow-2xl disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none flex items-center justify-center"
                    >
                      {processingPayment ? (
                        <>
                          <div className="animate-spin rounded-full h-4 w-4 sm:h-5 sm:w-5 lg:h-6 lg:w-6 border-b-2 border-white mr-2 sm:mr-3"></div>
                          Processing...
                        </>
                      ) : (
                        <>
                          Checkout Now - €{cart.total}
                          <svg className="w-4 h-4 sm:w-5 sm:h-5 lg:w-6 lg:h-6 ml-1 sm:ml-2 lg:ml-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 8l4 4m0 0l-4 4m4-4H3" />
                          </svg>
                        </>
                      )}
                    </button>
                    
                    <button
                      onClick={emptyCart}
                      className="w-full bg-white border border-gray-200 sm:border-2 hover:border-red-300 hover:bg-red-50 text-gray-700 hover:text-red-600 py-2 sm:py-3 lg:py-4 px-4 sm:px-6 rounded-lg sm:rounded-xl font-semibold text-sm sm:text-base lg:text-lg transition-all duration-300 flex items-center justify-center"
                    >
                      <svg className="w-4 h-4 sm:w-5 sm:h-5 mr-1 sm:mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                      </svg>
                      Empty Cart
                    </button>
                  </div>

                  <div className="mt-4 sm:mt-6 pt-3 sm:pt-4 lg:pt-6 border-t border-gray-200">
                    <div className="flex items-center justify-center space-x-2 sm:space-x-3 lg:space-x-4 text-gray-500">
                      <svg className="w-4 h-4 sm:w-5 sm:h-5 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M5 9V7a5 5 0 0110 0v2a2 2 0 012 2v5a2 2 0 01-2 2H5a2 2 0 01-2-2v-5a2 2 0 012-2zm8-2v2H7V7a3 3 0 016 0z" clipRule="evenodd" />
                      </svg>
                      <span className="text-xs sm:text-sm text-center">Secure payment powered by Stripe</span>
                    </div>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>

        <div className="mt-6 sm:mt-8 lg:mt-12 text-center px-2">
          <div className="inline-flex flex-col sm:flex-row items-center sm:items-center space-y-3 sm:space-y-0 sm:space-x-4 bg-white rounded-xl sm:rounded-2xl px-4 sm:px-6 lg:px-8 py-4 sm:py-6 shadow-lg border border-gray-100 max-w-2xl">
            <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-full bg-blue-100 flex items-center justify-center flex-shrink-0">
              <span className="text-xl sm:text-2xl">💬</span>
            </div>
            <div className="text-center sm:text-left">
              <p className="text-xs sm:text-sm lg:text-base text-gray-600">
                Need assistance with your purchase?{" "}
                <a href="mailto:support@learnspanish.com" className="text-blue-600 hover:text-blue-700 font-semibold hover:underline break-all sm:break-normal">
                  Contact our support team
                </a>
              </p>
            </div>
          </div>
        </div>
      </div>

      <style jsx>{`
        @keyframes fade-in {
          from { opacity: 0; transform: translateY(-10px); }
          to { opacity: 1; transform: translateY(0); }
        }
        
        .animate-fade-in {
          animation: fade-in 0.3s ease-out;
        }
        
        input[type="number"]::-webkit-inner-spin-button,
        input[type="number"]::-webkit-outer-spin-button {
          -webkit-appearance: none;
          margin: 0;
        }
        
        input[type="number"] {
          -moz-appearance: textfield;
        }

        @media (max-width: 640px) {
          button, 
          input, 
          [role="button"] {
            min-height: 44px;
            min-width: 44px;
          }
        }
      `}</style>
    </div>
  );
};

export default CompraClases;