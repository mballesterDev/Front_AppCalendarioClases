// components/Calendar.js
import React, { useEffect, useState, useRef } from "react";
import FullCalendar from "@fullcalendar/react";
import timeGridPlugin from "@fullcalendar/timegrid";
import interactionPlugin from "@fullcalendar/interaction";
import dayGridPlugin from "@fullcalendar/daygrid";
import esLocale from '@fullcalendar/core/locales/es';

export default function Calendar() {
  const [events, setEvents] = useState([]);
  const [classes, setClasses] = useState([]);
  const [availability, setAvailability] = useState([]);
  const [userBalance, setUserBalance] = useState({ 
    total: 0, 
    balance50: 0, 
    balance90: 0,
    purchasedClasses: [] 
  });
  const [userRole, setUserRole] = useState('student');
  const [selectedClass, setSelectedClass] = useState(null);
  const [loading, setLoading] = useState(false);
  const [cancelLoading, setCancelLoading] = useState(false);
  const [rescheduleLoading, setRescheduleLoading] = useState(false);
  const [contextMenu, setContextMenu] = useState({ 
    visible: false, 
    x: 0, 
    y: 0, 
    reservation: null 
  });
  const [cancelModal, setCancelModal] = useState({ visible: false, reservation: null });
  const [rescheduleModal, setRescheduleModal] = useState({ visible: false, reservation: null });
  const [statusModal, setStatusModal] = useState({ visible: false, reservation: null });
  const [notification, setNotification] = useState({ visible: false, message: "", type: "" });
  const [isMobile, setIsMobile] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [userTimezone, setUserTimezone] = useState('UTC');
  
  const contextMenuRef = useRef(null);
  const calendarRef = useRef(null);

  // Debug state changes
  useEffect(() => {
    console.log("🔄 Current classes state:", classes);
    console.log("🎯 Current selected class:", selectedClass);
    console.log("👤 Current user role:", userRole);
    console.log("📅 Current events:", events);
    console.log("🟩 Current availability:", availability);
  }, [classes, selectedClass, userRole, events, availability]);

  // Detectar timezone del usuario
  useEffect(() => {
    const detectedTimezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    setUserTimezone(detectedTimezone);
    console.log("🌍 Detected timezone:", detectedTimezone);
  }, []);

  // Detect screen size
  useEffect(() => {
    const checkScreenSize = () => {
      const mobile = window.innerWidth < 1024;
      setIsMobile(mobile);
      if (mobile) {
        setSidebarOpen(false);
      } else {
        setSidebarOpen(true);
      }
    };

    checkScreenSize();
    window.addEventListener('resize', checkScreenSize);
    
    return () => window.removeEventListener('resize', checkScreenSize);
  }, []);

  // Get user data and reservations
  useEffect(() => {
    console.log("🚀 Initializing Calendar component...");
    fetchUserData();
    fetchReservations();
    fetchClasses();
  }, [userRole]);

  // Cargar disponibilidad cuando cambie la clase seleccionada
  useEffect(() => {
    if (selectedClass) {
      fetchAvailability();
    }
  }, [selectedClass, userRole]);

  const showNotification = (message, type = "success") => {
    setNotification({ visible: true, message, type });
    setTimeout(() => setNotification({ ...notification, visible: false }), 3000);
  };

  // Nueva función para cargar datos del usuario
  const fetchUserData = async () => {
    try {
      console.log("🔍 Fetching user data...");
      const token = localStorage.getItem("token");
      const response = await fetch("https://manelteacher.pythonanywhere.com/api/users/profile/", {
        headers: { Authorization: `Token ${token}` },
      });
      if (response.ok) {
        const userData = await response.json();
        console.log("📊 User data received:", userData);
        
        const newUserRole = userData.role || 'student';
        console.log("👤 Setting user role to:", newUserRole);
        setUserRole(newUserRole);
        
        setUserBalance({
          total: (userData.saldo_clases_50min || 0) + (userData.saldo_clases_90min || 0),
          balance50: userData.saldo_clases_50min || 0,
          balance90: userData.saldo_clases_90min || 0,
          purchasedClasses: []
        });
      } else {
        console.error("❌ Error fetching user data:", response.status);
      }
    } catch (error) {
      console.error("❌ Error fetching user data:", error);
    }
  };

  const fetchAvailability = async () => {
    try {
      console.log("🔍 Fetching availability...");
      const token = localStorage.getItem("token");
      
      let url;
      if (userRole === 'teacher') {
        // Profesores ven su propia disponibilidad
        url = "https://manelteacher.pythonanywhere.com/api/clases/horarios-recurrentes/disponibilidad_semana/";
      } else {
        // Estudiantes necesitan especificar profesor_id
        if (!selectedClass) {
          console.log("⚠️ No class selected, skipping availability fetch");
          return;
        }
        url = `https://manelteacher.pythonanywhere.com/api/clases/horarios-recurrentes/disponibilidad_profesor/?profesor_id=${selectedClass.profesor}`;
      }
      
      const response = await fetch(url, {
        headers: { Authorization: `Token ${token}` },
      });
      
      if (response.ok) {
        const data = await response.json();
        console.log("📅 Disponibilidad cargada:", data);
        
        const availabilityEvents = data.map((slot, index) => ({
          id: `available-${index}`,
          title: userRole === 'teacher' ? '⏰ Disponible' : '📅 Slot Disponible',
          start: slot.inicio,
          end: slot.fin,
          color: userRole === 'teacher' ? '#10B981' : '#3B82F6',
          textColor: '#FFFFFF',
          display: 'background',
          extendedProps: { 
            type: 'availability',
            es_recurrente: true 
          },
        }));
        
        setAvailability(availabilityEvents);
      } else {
        console.error("❌ Error fetching availability:", response.status);
      }
    } catch (error) {
      console.error("❌ Error fetching availability:", error);
    }
  };

  const fetchReservations = async () => {
    try {
      console.log("🔍 Fetching reservations...");
      const token = localStorage.getItem("token");
      const response = await fetch("https://manelteacher.pythonanywhere.com/api/clases/reservas/", {
        headers: { Authorization: `Token ${token}` },
      });
      if (response.ok) {
        const data = await response.json();
        console.log("📅 Reservations from server:", data);
        
        const activeReservations = data.filter(reservation => 
          reservation.estado !== 'cancelada' && reservation.estado !== 'rechazada'
        );
        
        const formattedEvents = activeReservations.map((reservation) => ({
          id: reservation.id.toString(),
          title: userRole === 'teacher' 
            ? `${reservation.alumno_nombre} - ${reservation.clase_info?.titulo || 'Clase'} (${reservation.estado})`
            : `${reservation.alumno_nombre} - ${reservation.clase_info?.titulo || 'Clase'}`,
          start: reservation.inicio,
          end: reservation.fin,
          color: getEventColor(reservation.estado),
          textColor: '#FFFFFF',
          extendedProps: { 
            reservation,
            type: 'reservation'
          },
        }));
        setEvents(formattedEvents);
      } else {
        console.error("❌ Error fetching reservations:", response.status);
      }
    } catch (error) {
      console.error("❌ Error fetching reservations:", error);
    }
  };

  const fetchClasses = async () => {
    try {
      console.log("🔍 Fetching classes...");
      const token = localStorage.getItem("token");
      const response = await fetch("https://manelteacher.pythonanywhere.com/api/clases/clases/", {
        headers: { Authorization: `Token ${token}` },
      });
      
      console.log("📡 Classes API response status:", response.status);
      
      if (response.ok) {
        const data = await response.json();
        console.log("🎓 Raw classes data from API:", data);
        
        // ✅ CORRECCIÓN: TODOS los usuarios ven TODAS las clases
        setClasses(data);
        
        // Si no hay clases seleccionadas y hay clases disponibles, seleccionar la primera
        if (!selectedClass && data.length > 0) {
          console.log("🎯 Auto-selecting first class:", data[0]);
          setSelectedClass(data[0]);
        }
      } else {
        console.error("❌ Error fetching classes - Response not OK:", response.status);
        const errorText = await response.text();
        console.error("❌ Error response body:", errorText);
      }
    } catch (error) {
      console.error("❌ Error fetching classes:", error);
    }
  };

  const getEventColor = (status) => {
    const colors = {
      pendiente: "#f59e0b",
      aceptada: "#3b82f6",
      completada: "#10b981",
      validada: "#8b5cf6",
      rechazada: "#ef4444",
    };
    return colors[status] || "#94a3b8";
  };

  // Combinar eventos de reservas y disponibilidad para ambos roles
  const calendarEvents = [...availability, ...events];

  const isValidDate = (date) => {
    const now = new Date();
    const selectedDate = new Date(date);
    return selectedDate > now;
  };

  const isTimeSlotAvailable = (dateStr, durationMinutes) => {
    const startDate = new Date(dateStr);
    const endDate = new Date(startDate.getTime() + durationMinutes * 60000);
    
    // Verificar disponibilidad en los slots disponibles
    const isAvailable = availability.some(availEvent => {
      const availStart = new Date(availEvent.start);
      const availEnd = new Date(availEvent.end);
      
      return startDate >= availStart && endDate <= availEnd;
    });
    
    // Verificar conflictos con reservas existentes
    const hasConflict = events.some(event => {
      const eventStart = new Date(event.start);
      const eventEnd = new Date(event.end);
      
      return (startDate < eventEnd && endDate > eventStart);
    });
    
    return isAvailable && !hasConflict;
  };

  const handleDateClick = async (clickInfo) => {
    console.log("🟢 CLICK activated - Selected time:", {
      date: clickInfo.dateStr,
      start: clickInfo.dateStr
    });

    if (!selectedClass) {
      showNotification("⚠️ First select a class from the side panel", "warning");
      return;
    }

    console.log("🎯 Selected class for reservation:", selectedClass);

    if (!isValidDate(clickInfo.dateStr)) {
      showNotification("❌ Cannot reserve classes in the past", "error");
      return;
    }

    // Verificar disponibilidad para ambos roles
    if (!isTimeSlotAvailable(clickInfo.dateStr, selectedClass.duracion_minutos)) {
      showNotification("❌ This time slot is not available for booking", "error");
      return;
    }

    // Para estudiantes, verificar saldo
    if (userRole === 'student') {
      const availableBalance = selectedClass.duracion_minutos === 50 ? 
        userBalance.balance50 : userBalance.balance90;

      console.log("💰 Checking balance:", {
        duration: selectedClass.duracion_minutos,
        balance50: userBalance.balance50,
        balance90: userBalance.balance90,
        availableBalance
      });

      if (availableBalance <= 0) {
        showNotification(
          `❌ No balance available for ${selectedClass.duracion_minutos} minute classes`,
          "error"
        );
        return;
      }
    }

    setLoading(true);
    
    try {
      const token = localStorage.getItem("token");
      console.log("📤 Sending reservation...", {
        class: selectedClass.id,
        start: clickInfo.dateStr,
        userRole: userRole
      });

      const response = await fetch("https://manelteacher.pythonanywhere.com/api/clases/reservas/", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Token ${token}`,
        },
        body: JSON.stringify({
          clase: selectedClass.id,
          inicio: clickInfo.dateStr,
        }),
      });

      const data = await response.json();
      console.log("📥 Reservation response:", data);

      if (response.ok) {
        showNotification(`✅ Class reserved successfully${userRole === 'teacher' ? ' (Auto-accepted)' : ''}`);
        
        await fetchReservations();
        await fetchUserData();
        await fetchAvailability();
        setSelectedClass(null);
        
        if (isMobile) {
          setSidebarOpen(false);
        }
      } else {
        showNotification(`❌ Error: ${data.error || data.detail || 'Error creating reservation'}`, "error");
      }
    } catch (error) {
      console.error("❌ Error creating reservation:", error);
      showNotification("❌ Connection error", "error");
    } finally {
      setLoading(false);
    }
  };

  const handleEventClick = (clickInfo) => {
    const event = clickInfo.event;
    
    if (event.extendedProps.type === 'availability') {
      return;
    }

    const reservation = event.extendedProps.reservation;
    const rect = clickInfo.el.getBoundingClientRect();
    
    setContextMenu({
      visible: true,
      x: rect.left,
      y: rect.bottom + 5,
      reservation: reservation
    });
  };

  const cancelReservation = async (reservationId) => {
    setCancelLoading(true);
    try {
      const token = localStorage.getItem("token");
      
      setEvents(prevEvents => prevEvents.filter(event => event.id !== reservationId.toString()));
      
      const response = await fetch(
        `https://manelteacher.pythonanywhere.com/api/clases/reservas/${reservationId}/cancelar/`,
        {
          method: "POST",
          headers: { 
            "Content-Type": "application/json",
            Authorization: `Token ${token}` 
          },
        }
      );

      const data = await response.json();

      if (response.ok) {
        showNotification("✅ Reservation deleted" + (userRole === 'student' ? " - Class returned to your balance" : ""));
        setCancelModal({ visible: false, reservation: null });
        await fetchUserData();
        await fetchAvailability();
      } else {
        showNotification(`❌ Error: ${data.error || data.detail || 'Error deleting reservation'}`, "error");
        await fetchReservations();
      }
    } catch (error) {
      console.error("❌ Error canceling reservation:", error);
      showNotification("❌ Connection error while deleting reservation", "error");
      await fetchReservations();
    } finally {
      setCancelLoading(false);
    }
  };

  // Nueva función para cambiar estado (solo profesores)
  const changeReservationStatus = async (reservationId, newStatus) => {
    try {
      const token = localStorage.getItem("token");
      
      const response = await fetch(
        `https://manelteacher.pythonanywhere.com/api/clases/reservas/${reservationId}/cambiar_estado/`,
        {
          method: "POST",
          headers: { 
            "Content-Type": "application/json",
            Authorization: `Token ${token}` 
          },
          body: JSON.stringify({ estado: newStatus }),
        }
      );

      const data = await response.json();

      if (response.ok) {
        showNotification(`✅ Status changed to ${newStatus}`);
        setStatusModal({ visible: false, reservation: null });
        await fetchReservations();
      } else {
        showNotification(`❌ Error: ${data.error || data.detail || 'Error changing status'}`, "error");
      }
    } catch (error) {
      console.error("❌ Error changing status:", error);
      showNotification("❌ Connection error", "error");
    }
  };

  const startRescheduleProcess = (reservation) => {
    setRescheduleModal({ visible: true, reservation });
    setContextMenu({ ...contextMenu, visible: false });
  };

  const handleReschedule = async (newDate) => {
    if (!rescheduleModal.reservation) return;

    if (!isValidDate(newDate)) {
      showNotification("❌ Cannot reschedule to a past date", "error");
      return;
    }

    setRescheduleLoading(true);
    
    try {
      const token = localStorage.getItem("token");
      const reservation = rescheduleModal.reservation;

      const cancelResponse = await fetch(
        `https://manelteacher.pythonanywhere.com/api/clases/reservas/${reservation.id}/cancelar/`,
        {
          method: "POST",
          headers: { 
            "Content-Type": "application/json",
            Authorization: `Token ${token}` 
          },
        }
      );

      if (!cancelResponse.ok) {
        throw new Error("Failed to cancel existing reservation");
      }

      await new Promise(resolve => setTimeout(resolve, 500));

      const createResponse = await fetch("https://manelteacher.pythonanywhere.com/api/clases/reservas/", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Token ${token}`,
        },
        body: JSON.stringify({
          clase: reservation.clase,
          inicio: newDate,
        }),
      });

      const data = await createResponse.json();

      if (createResponse.ok) {
        showNotification("✅ Class rescheduled successfully");
        setRescheduleModal({ visible: false, reservation: null });
        
        await fetchReservations();
        await fetchUserData();
        await fetchAvailability();
      } else {
        showNotification(`❌ Error: ${data.error || data.detail || 'Error rescheduling class'}`, "error");
        await fetchReservations();
      }
    } catch (error) {
      console.error("❌ Error rescheduling reservation:", error);
      showNotification("❌ Connection error while rescheduling", "error");
      await fetchReservations();
    } finally {
      setRescheduleLoading(false);
    }
  };

  const toggleSidebar = () => {
    setSidebarOpen(!sidebarOpen);
  };

  return (
    <div style={{ 
      display: "flex", 
      flexDirection: isMobile ? "column" : "row", 
      height: "100vh", 
      fontFamily: 'Arial, sans-serif', 
      position: 'relative',
      overflow: 'hidden'
    }}>
      
      {/* Mobile Header */}
      {isMobile && (
        <div style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          padding: '12px 16px',
          backgroundColor: '#f8f9fa',
          borderBottom: '1px solid #dee2e6',
          zIndex: 100,
          flexShrink: 0
        }}>
          <h1 style={{ margin: 0, fontSize: '18px', color: '#495057' }}>
            📚 {userRole === 'teacher' ? 'Teacher' : 'Student'} Calendar
          </h1>
          <button
            onClick={toggleSidebar}
            style={{
              padding: '8px 12px',
              border: '1px solid #dee2e6',
              borderRadius: '6px',
              backgroundColor: 'white',
              cursor: 'pointer',
              fontSize: '14px'
            }}
          >
            {sidebarOpen ? '📅 Calendar' : '📊 Menu'}
          </button>
        </div>
      )}

      {/* Side Panel */}
      <div style={{ 
        width: isMobile ? "100%" : (sidebarOpen ? "320px" : "0px"),
        padding: isMobile ? "16px" : (sidebarOpen ? "20px" : "0"),
        backgroundColor: "#f8f9fa",
        borderRight: isMobile ? "none" : "1px solid #dee2e6",
        overflowY: "auto",
        transition: "all 0.3s ease",
        flexShrink: 0,
        display: isMobile ? (sidebarOpen ? 'block' : 'none') : 'block'
      }}>
        
        {/* User Role Info */}
        <div style={{ 
          backgroundColor: userRole === 'teacher' ? "#fff3cd" : "#e7f3ff", 
          padding: "10px", 
          borderRadius: "8px",
          marginBottom: "15px",
          border: userRole === 'teacher' ? "1px solid #ffeaa7" : "1px solid #b3d9ff",
          fontSize: isMobile ? '12px' : '13px'
        }}>
          <strong>
            {userRole === 'teacher' ? '👨‍🏫 Teacher Mode' : '👨‍🎓 Student Mode'}
          </strong>
          <br />
          <small>
            {userRole === 'teacher' 
              ? 'You can reserve and manage classes' 
              : 'You can reserve available classes'}
          </small>
        </div>

        {/* Timezone Info */}
        <div style={{ 
          backgroundColor: "#e7f3ff", 
          padding: "10px", 
          borderRadius: "8px",
          marginBottom: "15px",
          border: "1px solid #b3d9ff",
          fontSize: isMobile ? '12px' : '13px'
        }}>
          <strong>🌍 Your Timezone:</strong> {userTimezone}
        </div>

        {(!isMobile || sidebarOpen) && (
          <>
            {/* Balance solo para estudiantes */}
            {userRole === 'student' && (
              <>
                {!isMobile && <h3 style={{ color: "#495057", marginBottom: "15px" }}>📊 My Balance</h3>}
                <div style={{ 
                  backgroundColor: "white", 
                  padding: "15px", 
                  borderRadius: "8px",
                  marginBottom: "20px",
                  boxShadow: "0 1px 3px rgba(0,0,0,0.1)"
                }}>
                  <p style={{ fontSize: isMobile ? '14px' : 'inherit', margin: '8px 0' }}>
                    Total: <strong style={{ color: "#28a745" }}>{userBalance.total}</strong> classes
                  </p>
                  <p style={{ fontSize: isMobile ? '14px' : 'inherit', margin: '8px 0' }}>
                    50min: <strong style={{ color: userBalance.balance50 > 0 ? "#28a745" : "#dc3545" }}>
                      {userBalance.balance50}
                    </strong> classes
                  </p>
                  <p style={{ fontSize: isMobile ? '14px' : 'inherit', margin: '8px 0' }}>
                    90min: <strong style={{ color: userBalance.balance90 > 0 ? "#28a745" : "#dc3545" }}>
                      {userBalance.balance90}
                    </strong> classes
                  </p>
                </div>
              </>
            )}

            {/* Status Legend */}
            <div style={{ 
              backgroundColor: "white", 
              padding: "15px", 
              borderRadius: "8px",
              marginBottom: "20px",
              boxShadow: "0 1px 3px rgba(0,0,0,0.1)",
              fontSize: isMobile ? '12px' : '13px'
            }}>
              <h4 style={{ margin: "0 0 12px 0", color: "#495057", fontSize: isMobile ? '14px' : 'inherit' }}>
                🎨 Status Colors
              </h4>
              {userRole === 'teacher' && (
                <div style={{ display: 'flex', alignItems: 'center', marginBottom: '6px' }}>
                  <div style={{ width: '12px', height: '12px', backgroundColor: '#10B981', borderRadius: '2px', marginRight: '8px' }}></div>
                  <span>Available Time Slots</span>
                </div>
              )}
              {userRole === 'student' && (
                <div style={{ display: 'flex', alignItems: 'center', marginBottom: '6px' }}>
                  <div style={{ width: '12px', height: '12px', backgroundColor: '#3B82F6', borderRadius: '2px', marginRight: '8px' }}></div>
                  <span>Available Time Slots</span>
                </div>
              )}
              <div style={{ display: 'flex', alignItems: 'center', marginBottom: '6px' }}>
                <div style={{ width: '12px', height: '12px', backgroundColor: '#f59e0b', borderRadius: '2px', marginRight: '8px' }}></div>
                <span>Pending</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', marginBottom: '6px' }}>
                <div style={{ width: '12px', height: '12px', backgroundColor: '#3b82f6', borderRadius: '2px', marginRight: '8px' }}></div>
                <span>Accepted</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', marginBottom: '6px' }}>
                <div style={{ width: '12px', height: '12px', backgroundColor: '#10b981', borderRadius: '2px', marginRight: '8px' }}></div>
                <span>Completed</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', marginBottom: '6px' }}>
                <div style={{ width: '12px', height: '12px', backgroundColor: '#8b5cf6', borderRadius: '2px', marginRight: '8px' }}></div>
                <span>Validated</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', marginBottom: '6px' }}>
                <div style={{ width: '12px', height: '12px', backgroundColor: '#ef4444', borderRadius: '2px', marginRight: '8px' }}></div>
                <span>Rejected</span>
              </div>
            </div>

            <h3 style={{ 
              color: "#495057", 
              marginBottom: "15px",
              fontSize: isMobile ? '16px' : 'inherit'
            }}>
              🎓 {userRole === 'teacher' ? 'My Classes' : 'Available Classes'}
            </h3>
            
            <div style={{ 
              maxHeight: isMobile ? "300px" : "400px", 
              overflowY: "auto",
              marginBottom: isMobile ? '15px' : '0'
            }}>
              {classes.length === 0 ? (
                <div style={{
                  padding: "20px",
                  textAlign: "center",
                  color: "#6c757d",
                  backgroundColor: "#f8f9fa",
                  borderRadius: "8px",
                  border: "1px dashed #dee2e6"
                }}>
                  <p>No classes available</p>
                  <small>
                    {userRole === 'teacher' 
                      ? 'Create your first class in the classes section'
                      : 'No classes available at the moment'
                    }
                  </small>
                  <br />
                  <small style={{ fontSize: '10px', color: '#999', marginTop: '5px' }}>
                    Debug: userRole={userRole}, classesCount={classes.length}
                  </small>
                </div>
              ) : (
                classes.map((clase) => (
                  <div
                    key={clase.id}
                    onClick={() => setSelectedClass(clase)}
                    style={{
                      padding: isMobile ? "10px" : "12px",
                      margin: "6px 0",
                      backgroundColor: selectedClass?.id === clase.id ? "#007bff" : "#fff",
                      color: selectedClass?.id === clase.id ? "white" : "black",
                      border: "1px solid #dee2e6",
                      borderRadius: "8px",
                      cursor: "pointer",
                      transition: "all 0.2s",
                      boxShadow: selectedClass?.id === clase.id ? "0 2px 5px rgba(0,123,255,0.3)" : "none",
                      fontSize: isMobile ? '14px' : 'inherit'
                    }}
                  >
                    <strong>{clase.titulo}</strong>
                    <br />
                    <small style={{ fontSize: isMobile ? '12px' : 'inherit' }}>
                      {clase.duracion_minutos} min - {clase.profesor_nombre}
                      <br />
                      {userRole === 'student' && `💰 $${clase.precio}`}
                    </small>
                  </div>
                ))
              )}
            </div>

            {selectedClass && (
              <div style={{ 
                marginTop: "15px", 
                padding: "12px", 
                backgroundColor: "#d1ecf1",
                borderRadius: "8px",
                border: "1px solid #bee5eb",
                fontSize: isMobile ? '14px' : 'inherit'
              }}>
                <strong>✅ Selected class:</strong>
                <br />
                {selectedClass.titulo} ({selectedClass.duracion_minutos} min)
                <br />
                <small style={{ color: "#0c5460", fontSize: isMobile ? '12px' : 'inherit' }}>
                  ⚡ <strong>Click</strong> on {userRole === 'teacher' ? 'green available slots' : 'blue available slots'} to reserve
                  <br />
                  📅 Automatic duration: {selectedClass.duracion_minutos} minutes
                  {userRole === 'teacher' && <br/>}
                  {userRole === 'teacher' && '✅ Auto-accepted for teachers'}
                </small>
              </div>
            )}

            {/* Action button for mobile */}
            {isMobile && selectedClass && (
              <button
                onClick={toggleSidebar}
                style={{
                  width: '100%',
                  padding: '12px',
                  marginTop: '15px',
                  backgroundColor: '#007bff',
                  color: 'white',
                  border: 'none',
                  borderRadius: '8px',
                  cursor: 'pointer',
                  fontSize: '16px',
                  fontWeight: 'bold'
                }}
              >
                📅 Go to Calendar
              </button>
            )}
          </>
        )}
      </div>

      {/* Calendar */}
      <div style={{ 
        flex: 1, 
        padding: isMobile ? "12px" : "20px", 
        position: 'relative',
        display: isMobile ? (sidebarOpen ? 'none' : 'block') : 'block'
      }}>
        
        {/* Calendar header on mobile */}
        {isMobile && !sidebarOpen && (
          <div style={{ marginBottom: '15px' }}>
            <h2 style={{ 
              margin: '0 0 10px 0', 
              fontSize: '18px',
              color: '#495057'
            }}>
              {selectedClass ? `Selected: ${selectedClass.titulo}` : 'Select a class first'}
            </h2>
            {selectedClass && (
              <button
                onClick={toggleSidebar}
                style={{
                  padding: '8px 16px',
                  backgroundColor: '#6c757d',
                  color: 'white',
                  border: 'none',
                  borderRadius: '6px',
                  cursor: 'pointer',
                  fontSize: '14px'
                }}
              >
                Change Class
              </button>
            )}
          </div>
        )}

        <FullCalendar
          ref={calendarRef}
          plugins={[timeGridPlugin, dayGridPlugin, interactionPlugin]}
          initialView="timeGridWeek"
          allDaySlot={false}
          slotMinTime="08:00:00"
          slotMaxTime="22:00:00"
          slotDuration="00:30:00"
          events={calendarEvents}
          selectable={false}
          dateClick={handleDateClick}
          eventClick={handleEventClick}
          height={isMobile ? "calc(100vh - 140px)" : "100%"}
          locale={esLocale}
          headerToolbar={{
            left: "prev,next today",
            center: "title",
            right: isMobile ? "" : "timeGridWeek",
          }}
          dayMaxEvents={true}
          weekends={true}
          businessHours={{
            daysOfWeek: [1, 2, 3, 4, 5],
            startTime: '08:00',
            endTime: '22:00',
          }}
          slotLabelFormat={{
            hour: '2-digit',
            minute: '2-digit',
            hour12: false
          }}
          eventTimeFormat={{
            hour: '2-digit',
            minute: '2-digit',
            hour12: false
          }}
          timeZone={userTimezone}
          eventDidMount={(info) => {
            if (info.event.extendedProps.type === 'availability') {
              info.el.style.opacity = '0.7';
              info.el.style.border = userRole === 'teacher' ? '2px dashed #059669' : '2px dashed #1D4ED8';
              info.el.style.fontWeight = 'bold';
            }
          }}
        />
      </div>

      {/* Context Menu - Actualizado para ambos roles */}
      {contextMenu.visible && (
        <div
          ref={contextMenuRef}
          style={{
            position: 'fixed',
            top: contextMenu.y,
            left: isMobile ? '10px' : contextMenu.x,
            right: isMobile ? '10px' : 'auto',
            backgroundColor: 'white',
            border: '1px solid #ddd',
            borderRadius: '8px',
            boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
            zIndex: 1000,
            minWidth: isMobile ? 'calc(100% - 20px)' : '200px',
            padding: '8px 0'
          }}
        >
          <div style={{ padding: '8px 16px', borderBottom: '1px solid #f0f0f0' }}>
            <strong style={{ fontSize: isMobile ? '14px' : 'inherit' }}>
              {userRole === 'teacher' 
                ? `Student: ${contextMenu.reservation?.alumno_nombre}`
                : `Class: ${contextMenu.reservation?.clase_info?.titulo}`
              }
            </strong>
            <div style={{ fontSize: isMobile ? '11px' : '12px', color: '#666' }}>
              {new Date(contextMenu.reservation?.inicio).toLocaleString()}
            </div>
            <div style={{ fontSize: isMobile ? '10px' : '11px', color: '#888' }}>
              Status: <span style={{ 
                color: getEventColor(contextMenu.reservation?.estado),
                fontWeight: 'bold'
              }}>
                {contextMenu.reservation?.estado}
              </span>
              {userRole === 'teacher' && (
                <>
                  <br />
                  Duration: {contextMenu.reservation?.clase_info?.duracion_minutos} min
                </>
              )}
            </div>
          </div>
          
          {/* Opciones para ambos roles */}
          <button
            onClick={() => {
              setCancelModal({ visible: true, reservation: contextMenu.reservation });
              setContextMenu({ ...contextMenu, visible: false });
            }}
            style={{
              width: '100%',
              padding: '8px 16px',
              textAlign: 'left',
              border: 'none',
              backgroundColor: 'transparent',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              fontSize: isMobile ? '14px' : 'inherit'
            }}
            onMouseEnter={(e) => e.target.style.backgroundColor = '#f8f9fa'}
            onMouseLeave={(e) => e.target.style.backgroundColor = 'transparent'}
          >
            <span style={{ color: '#dc3545' }}>❌</span>
            Cancel class
          </button>
          
          {/* Opciones adicionales para profesores */}
          {userRole === 'teacher' && contextMenu.reservation?.estado === 'pendiente' && (
            <>
              <button
                onClick={() => {
                  changeReservationStatus(contextMenu.reservation.id, 'aceptada');
                  setContextMenu({ ...contextMenu, visible: false });
                }}
                style={{
                  width: '100%',
                  padding: '8px 16px',
                  textAlign: 'left',
                  border: 'none',
                  backgroundColor: 'transparent',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  fontSize: isMobile ? '14px' : 'inherit'
                }}
                onMouseEnter={(e) => e.target.style.backgroundColor = '#f8f9fa'}
                onMouseLeave={(e) => e.target.style.backgroundColor = 'transparent'}
              >
                <span style={{ color: '#28a745' }}>✅</span>
                Accept reservation
              </button>
              
              <button
                onClick={() => {
                  changeReservationStatus(contextMenu.reservation.id, 'rechazada');
                  setContextMenu({ ...contextMenu, visible: false });
                }}
                style={{
                  width: '100%',
                  padding: '8px 16px',
                  textAlign: 'left',
                  border: 'none',
                  backgroundColor: 'transparent',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  fontSize: isMobile ? '14px' : 'inherit'
                }}
                onMouseEnter={(e) => e.target.style.backgroundColor = '#f8f9fa'}
                onMouseLeave={(e) => e.target.style.backgroundColor = 'transparent'}
              >
                <span style={{ color: '#dc3545' }}>❌</span>
                Reject reservation
              </button>
            </>
          )}
          
          {/* Opciones para completar/validar (profesores) */}
          {userRole === 'teacher' && contextMenu.reservation?.estado === 'aceptada' && (
            <button
              onClick={() => {
                changeReservationStatus(contextMenu.reservation.id, 'completada');
                setContextMenu({ ...contextMenu, visible: false });
              }}
              style={{
                width: '100%',
                padding: '8px 16px',
                textAlign: 'left',
                border: 'none',
                backgroundColor: 'transparent',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                fontSize: isMobile ? '14px' : 'inherit'
              }}
              onMouseEnter={(e) => e.target.style.backgroundColor = '#f8f9fa'}
              onMouseLeave={(e) => e.target.style.backgroundColor = 'transparent'}
            >
              <span style={{ color: '#17a2b8' }}>📝</span>
              Mark as completed
            </button>
          )}
          
          {userRole === 'teacher' && contextMenu.reservation?.estado === 'completada' && (
            <button
              onClick={() => {
                changeReservationStatus(contextMenu.reservation.id, 'validada');
                setContextMenu({ ...contextMenu, visible: false });
              }}
              style={{
                width: '100%',
                padding: '8px 16px',
                textAlign: 'left',
                border: 'none',
                backgroundColor: 'transparent',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                fontSize: isMobile ? '14px' : 'inherit'
              }}
              onMouseEnter={(e) => e.target.style.backgroundColor = '#f8f9fa'}
              onMouseLeave={(e) => e.target.style.backgroundColor = 'transparent'}
            >
              <span style={{ color: '#6f42c1' }}>🏆</span>
              Validate class
            </button>
          )}
          
          {/* Reschedule para estudiantes */}
          {userRole === 'student' && contextMenu.reservation?.estado === 'pendiente' && (
            <button
              onClick={() => startRescheduleProcess(contextMenu.reservation)}
              style={{
                width: '100%',
                padding: '8px 16px',
                textAlign: 'left',
                border: 'none',
                backgroundColor: 'transparent',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                fontSize: isMobile ? '14px' : 'inherit'
              }}
              onMouseEnter={(e) => e.target.style.backgroundColor = '#f8f9fa'}
              onMouseLeave={(e) => e.target.style.backgroundColor = 'transparent'}
            >
              <span style={{ color: '#007bff' }}>🔄</span>
              Reschedule
            </button>
          )}
        </div>
      )}

      {/* Cancel Modal */}
      {cancelModal.visible && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(0,0,0,0.5)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 1001,
          padding: isMobile ? '20px' : '0'
        }}>
          <div style={{
            backgroundColor: 'white',
            padding: isMobile ? '20px' : '24px',
            borderRadius: '12px',
            maxWidth: isMobile ? '100%' : '400px',
            width: isMobile ? '100%' : '90%',
            boxShadow: '0 10px 25px rgba(0,0,0,0.2)'
          }}>
            <h3 style={{ 
              marginBottom: '16px', 
              color: '#333',
              fontSize: isMobile ? '18px' : 'inherit'
            }}>
              Delete class?
            </h3>
            <p style={{ 
              marginBottom: '20px', 
              color: '#666',
              fontSize: isMobile ? '14px' : 'inherit'
            }}>
              The class <strong>{cancelModal.reservation?.clase_info?.titulo}</strong> will be 
              <strong style={{color: '#dc3545'}}> completely deleted</strong> and {userRole === 'student' ? 'the balance will be returned to your account' : 'the time slot will be freed'}.
            </p>
            <div style={{ 
              display: 'flex', 
              gap: '12px', 
              justifyContent: 'flex-end',
              flexDirection: isMobile ? 'column' : 'row'
            }}>
              <button
                onClick={() => setCancelModal({ visible: false, reservation: null })}
                style={{
                  padding: isMobile ? '12px' : '8px 16px',
                  border: '1px solid #ddd',
                  borderRadius: '6px',
                  backgroundColor: 'white',
                  cursor: 'pointer',
                  fontSize: isMobile ? '16px' : 'inherit',
                  flex: isMobile ? 1 : 'none'
                }}
              >
                Keep
              </button>
              <button
                onClick={() => cancelReservation(cancelModal.reservation?.id)}
                disabled={cancelLoading}
                style={{
                  padding: isMobile ? '12px' : '8px 16px',
                  border: 'none',
                  borderRadius: '6px',
                  backgroundColor: cancelLoading ? '#6c757d' : '#dc3545',
                  color: 'white',
                  cursor: cancelLoading ? 'not-allowed' : 'pointer',
                  fontSize: isMobile ? '16px' : 'inherit',
                  flex: isMobile ? 1 : 'none'
                }}
              >
                {cancelLoading ? 'Deleting...' : 'Yes, delete'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Reschedule Modal */}
      {rescheduleModal.visible && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(0,0,0,0.5)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 1001,
          padding: isMobile ? '20px' : '0'
        }}>
          <div style={{
            backgroundColor: 'white',
            padding: isMobile ? '20px' : '24px',
            borderRadius: '12px',
            maxWidth: isMobile ? '100%' : '500px',
            width: isMobile ? '100%' : '90%',
            boxShadow: '0 10px 25px rgba(0,0,0,0.2)'
          }}>
            <h3 style={{ 
              marginBottom: '16px', 
              color: '#333',
              fontSize: isMobile ? '18px' : 'inherit'
            }}>
              Reschedule Class
            </h3>
            <p style={{ 
              marginBottom: '20px', 
              color: '#666',
              fontSize: isMobile ? '14px' : 'inherit'
            }}>
              To reschedule <strong>{rescheduleModal.reservation?.clase_info?.titulo}</strong>, 
              first cancel the current reservation and then select a new time on the calendar.
            </p>
            <p style={{ 
              marginBottom: '20px', 
              color: '#0c5460',
              backgroundColor: '#d1ecf1',
              padding: '12px',
              borderRadius: '6px',
              fontSize: isMobile ? '13px' : 'inherit'
            }}>
              💡 <strong>Instructions:</strong><br/>
              1. Click "Cancel and Select New Time"<br/>
              2. {userRole === 'student' ? 'The class will be returned to your balance' : 'The time slot will be freed'}<br/>
              3. Select the same class from the sidebar<br/>
              4. Click on your desired new time in the calendar
            </p>
            <div style={{ 
              display: 'flex', 
              gap: '12px', 
              justifyContent: 'flex-end',
              flexDirection: isMobile ? 'column' : 'row'
            }}>
              <button
                onClick={() => setRescheduleModal({ visible: false, reservation: null })}
                style={{
                  padding: isMobile ? '12px' : '8px 16px',
                  border: '1px solid #ddd',
                  borderRadius: '6px',
                  backgroundColor: 'white',
                  cursor: 'pointer',
                  fontSize: isMobile ? '16px' : 'inherit',
                  flex: isMobile ? 1 : 'none'
                }}
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  setRescheduleModal({ visible: false, reservation: null });
                  setCancelModal({ visible: true, reservation: rescheduleModal.reservation });
                }}
                disabled={rescheduleLoading}
                style={{
                  padding: isMobile ? '12px' : '8px 16px',
                  border: 'none',
                  borderRadius: '6px',
                  backgroundColor: rescheduleLoading ? '#6c757d' : '#007bff',
                  color: 'white',
                  cursor: rescheduleLoading ? 'not-allowed' : 'pointer',
                  fontSize: isMobile ? '16px' : 'inherit',
                  flex: isMobile ? 1 : 'none'
                }}
              >
                {rescheduleLoading ? 'Processing...' : 'Cancel and Select New Time'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Status Modal para profesores */}
      {statusModal.visible && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(0,0,0,0.5)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 1001,
          padding: isMobile ? '20px' : '0'
        }}>
          <div style={{
            backgroundColor: 'white',
            padding: isMobile ? '20px' : '24px',
            borderRadius: '12px',
            maxWidth: isMobile ? '100%' : '400px',
            width: isMobile ? '100%' : '90%',
            boxShadow: '0 10px 25px rgba(0,0,0,0.2)'
          }}>
            <h3 style={{ 
              marginBottom: '16px', 
              color: '#333',
              fontSize: isMobile ? '18px' : 'inherit'
            }}>
              Change Reservation Status
            </h3>
            <p style={{ 
              marginBottom: '20px', 
              color: '#666',
              fontSize: isMobile ? '14px' : 'inherit'
            }}>
              Change status for <strong>{statusModal.reservation?.alumno_nombre}</strong>'s class
            </p>
            <div style={{ 
              display: 'flex', 
              gap: '8px', 
              flexWrap: 'wrap',
              marginBottom: '20px'
            }}>
              {['aceptada', 'rechazada', 'completada', 'validada'].map(status => (
                <button
                  key={status}
                  onClick={() => changeReservationStatus(statusModal.reservation.id, status)}
                  style={{
                    padding: '8px 12px',
                    border: '1px solid #ddd',
                    borderRadius: '6px',
                    backgroundColor: getEventColor(status),
                    color: 'white',
                    cursor: 'pointer',
                    fontSize: isMobile ? '12px' : 'inherit'
                  }}
                >
                  {status}
                </button>
              ))}
            </div>
            <button
              onClick={() => setStatusModal({ visible: false, reservation: null })}
              style={{
                padding: '8px 16px',
                border: '1px solid #ddd',
                borderRadius: '6px',
                backgroundColor: 'white',
                cursor: 'pointer'
              }}
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* Notification */}
      {notification.visible && (
        <div style={{
          position: 'fixed',
          top: isMobile ? '10px' : '20px',
          left: isMobile ? '10px' : 'auto',
          right: isMobile ? '10px' : '20px',
          padding: isMobile ? '12px 16px' : '16px 20px',
          backgroundColor: notification.type === 'error' ? '#dc3545' : 
                          notification.type === 'warning' ? '#ffc107' : '#28a745',
          color: 'white',
          borderRadius: '8px',
          boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
          zIndex: 1002,
          maxWidth: isMobile ? 'calc(100% - 20px)' : '300px',
          animation: 'slideIn 0.3s ease-out',
          fontSize: isMobile ? '14px' : 'inherit'
        }}>
          {notification.message}
        </div>
      )}

      {/* Loading Overlay */}
      {loading && (
        <div style={{
          position: "fixed",
          top: "50%",
          left: "50%",
          transform: "translate(-50%, -50%)",
          backgroundColor: "rgba(0,0,0,0.8)",
          color: "white",
          padding: "20px",
          borderRadius: "8px",
          zIndex: 1000,
          fontSize: isMobile ? '16px' : 'inherit'
        }}>
          Creating reservation...
        </div>
      )}

      <style jsx global>{`
        @keyframes slideIn {
          from {
            transform: translateX(100%);
            opacity: 0;
          }
          to {
            transform: translateX(0);
            opacity: 1;
          }
        }
        
        /* Mejorar visualización de eventos */
        .fc-event {
          font-size: 12px !important;
          white-space: normal !important;
          line-height: 1.2 !important;
          padding: 2px 4px !important;
          min-height: 20px !important;
        }
        
        .fc-event-title {
          white-space: normal !important;
          overflow: visible !important;
        }
        
        .fc-event[data-event-type="availability"] {
          background-color: #10B981 !important;
          border-color: #059669 !important;
        }
        
        @media (max-width: 768px) {
          .fc-event {
            font-size: 10px !important;
            padding: 1px 2px !important;
          }
        }
      `}</style>
    </div>
  );
}