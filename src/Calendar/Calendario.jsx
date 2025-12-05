// components/Calendar.js
import React, { useEffect, useState, useRef } from "react";
import FullCalendar from "@fullcalendar/react";
import timeGridPlugin from "@fullcalendar/timegrid";
import interactionPlugin from "@fullcalendar/interaction";
import dayGridPlugin from "@fullcalendar/daygrid";
import esLocale from '@fullcalendar/core/locales/es';
import { Link } from 'react-router-dom';

export default function Calendar() {
  const [events, setEvents] = useState([]);
  const [classes, setClasses] = useState([]);
  const [availability, setAvailability] = useState([]);
  const [userBalance, setUserBalance] = useState({ 
    total: 0, 
    balance25: 0,
    balance50: 0, 
    balance80: 0,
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
  const [showTimezoneModal, setShowTimezoneModal] = useState(false);
  const [calendarKey, setCalendarKey] = useState(0);
  const [reservationModal, setReservationModal] = useState({ 
    visible: false, 
    date: null, 
    class: null 
  });
  const [cancelRestrictionModal, setCancelRestrictionModal] = useState({ visible: false, reservation: null });
  const [noClassesModal, setNoClassesModal] = useState({ visible: false, message: "" });
  
  const contextMenuRef = useRef(null);
  const calendarRef = useRef(null);

  const timezones = [
    { value: 'UTC', label: 'UTC (Tiempo Universal Coordinado)' },
    { value: 'Europe/Madrid', label: 'España (Madrid)' },
    { value: 'Europe/London', label: 'Reino Unido (Londres)' },
    { value: 'Europe/Paris', label: 'Francia (París)' },
    { value: 'Europe/Berlin', label: 'Alemania (Berlín)' },
    { value: 'Europe/Rome', label: 'Italia (Roma)' },
    { value: 'Europe/Amsterdam', label: 'Países Bajos (Ámsterdam)' },
    { value: 'Europe/Brussels', label: 'Bélgica (Bruselas)' },
    { value: 'Europe/Lisbon', label: 'Portugal (Lisboa)' },
    { value: 'Europe/Athens', label: 'Grecia (Atenas)' },
    { value: 'Europe/Moscow', label: 'Rusia (Moscú)' },
    { value: 'America/New_York', label: 'EST - Nueva York, USA' },
    { value: 'America/Chicago', label: 'CST - Chicago, USA' },
    { value: 'America/Denver', label: 'MST - Denver, USA' },
    { value: 'America/Los_Angeles', label: 'PST - Los Ángeles, USA' },
    { value: 'America/Toronto', label: 'EST - Toronto, Canadá' },
    { value: 'America/Vancouver', label: 'PST - Vancouver, Canadá' },
    { value: 'America/Mexico_City', label: 'CDT - Ciudad de México' },
    { value: 'America/Bogota', label: 'COT - Bogotá, Colombia' },
    { value: 'America/Lima', label: 'PET - Lima, Perú' },
    { value: 'America/Santiago', label: 'CLT - Santiago, Chile' },
    { value: 'America/Buenos_Aires', label: 'ART - Buenos Aires, Argentina' },
    { value: 'America/Sao_Paulo', label: 'BRT - São Paulo, Brasil' },
    { value: 'Asia/Tokyo', label: 'JST - Tokio, Japón' },
    { value: 'Asia/Shanghai', label: 'CST - Shanghai, China' },
    { value: 'Asia/Hong_Kong', label: 'HKT - Hong Kong' },
    { value: 'Asia/Singapore', label: 'SGT - Singapur' },
    { value: 'Asia/Seoul', label: 'KST - Seúl, Corea' },
    { value: 'Asia/Bangkok', label: 'ICT - Bangkok, Tailandia' },
    { value: 'Asia/Manila', label: 'PHT - Manila, Filipinas' },
    { value: 'Asia/Jakarta', label: 'WIB - Jakarta, Indonesia' },
    { value: 'Asia/Kolkata', label: 'IST - India' },
    { value: 'Asia/Dubai', label: 'GST - Dubai, UAE' },
    { value: 'Australia/Sydney', label: 'AEST - Sídney, Australia' },
    { value: 'Australia/Melbourne', label: 'AEST - Melbourne, Australia' },
    { value: 'Pacific/Auckland', label: 'NZST - Auckland, Nueva Zelanda' },
    { value: 'Africa/Cairo', label: 'EET - El Cairo, Egipto' },
    { value: 'Africa/Johannesburg', label: 'SAST - Johannesburgo, Sudáfrica' },
    { value: 'Africa/Lagos', label: 'WAT - Lagos, Nigeria' },
    { value: 'Africa/Casablanca', label: '+00 - Casablanca, Marruecos' },
  ];

  const getToday = () => {
    return new Date().toISOString().split('T')[0];
  };

  const adjustSelectedTime = (dateStr) => {
    try {
      const date = new Date(dateStr);
      return date.toISOString();
    } catch (error) {
      return dateStr;
    }
  };

  const formatDateForDisplay = (dateString, timezone) => {
    try {
      const date = new Date(dateString);
      return date.toLocaleString("es-ES", {
        timeZone: timezone,
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        hour12: false
      });
    } catch (error) {
      return dateString;
    }
  };

  const canCancelReservation = (reservation) => {
    if (userRole === 'teacher') return true;
    
    const classTime = new Date(reservation.inicio);
    const now = new Date();
    const sixHoursInMs = 6 * 60 * 60 * 1000;
    
    return (classTime - now) > sixHoursInMs;
  };

  const isValidDate = (date) => {
    const now = new Date();
    const selectedDate = new Date(date);
    
    if (userRole === 'student') {
      return selectedDate > now;
    }
    
    return true;
  };

  const hasAvailableBalance = (classDuration) => {
    if (userRole === 'teacher') return true;
    
    const availableBalance = 
      classDuration === 25 ? userBalance.balance25 :
      classDuration === 50 ? userBalance.balance50 :
      userBalance.balance80;
    
    return availableBalance > 0;
  };

  const showNoClassesModal = (message) => {
    setNoClassesModal({ visible: true, message });
  };

  const showNotification = (message, type = "success") => {
    setNotification({ visible: true, message, type });
    setTimeout(() => setNotification({ ...notification, visible: false }), 3000);
  };

  const handleTimezoneChange = (newTimezone) => {
    setUserTimezone(newTimezone);
    setShowTimezoneModal(false);
    showNotification(`🌍 Zona horaria cambiada a: ${newTimezone}`, "success");
  };

  const fetchUserData = async () => {
    try {
      const token = localStorage.getItem("token");
      
      if (!token) return;

      const response = await fetch("https://manelteacher.pythonanywhere.com/api/users/profile/", {
        headers: { 
          "Content-Type": "application/json",
          Authorization: `Token ${token}` 
        },
      });
      
      if (response.ok) {
        const userData = await response.json();
        
        setUserRole(userData.role || 'student');
        
        // ✅ CORREGIDO: Usar los nombres exactos de la API
        const saldo25 = userData.saldo_25_min || 0;
        const saldo50 = userData.saldo_50_min || 0;
        const saldo80 = userData.saldo_80_min || 0;
        
        setUserBalance({
          total: saldo25 + saldo50 + saldo80,
          balance25: saldo25,
          balance50: saldo50,
          balance80: saldo80,
          purchasedClasses: userData.clases_compradas || []
        });

        if (userData.role === 'student' && saldo25 + saldo50 + saldo80 === 0) {
          showNoClassesModal("You don't have any class available on your balance, please buy some and then come back");
        }
      }
    } catch (error) {
      showNotification("Error loading user data", "error");
    }
  };

  const fetchAvailability = async () => {
    try {
      const token = localStorage.getItem("token");
      
      if (!token) return;

      let url;
      if (userRole === 'teacher') {
        url = "https://manelteacher.pythonanywhere.com/api/clases/horarios-recurrentes/disponibilidad_semana/";
      } else {
        if (!selectedClass) return;
        url = `https://manelteacher.pythonanywhere.com/api/clases/horarios-recurrentes/disponibilidad_profesor/?profesor_id=${selectedClass.profesor}`;
      }
      
      const response = await fetch(url, {
        headers: { 
          "Content-Type": "application/json",
          Authorization: `Token ${token}` 
        },
      });
      
      if (response.ok) {
        const data = await response.json();
        
        if (data.length === 0) {
          if (userRole === 'student') {
            showNoClassesModal(`El profesor ${selectedClass?.profesor_nombre} no tiene horarios disponibles esta semana. Por favor, intenta con otro profesor o en otra fecha.`);
          } else {
            showNoClassesModal("No tienes horarios disponibles configurados para esta semana. Por favor, configura tu disponibilidad en la sección de horarios.");
          }
        }
        
        const availabilityEvents = data.map((slot, index) => ({
          id: `available-${index}`,
          title: isMobile ? '📅' : '📅 Available',
          start: slot.inicio,
          end: slot.fin,
          color: "#10B981",
          textColor: 'black',
          display: 'background',
          extendedProps: { 
            type: 'availability',
            es_recurrente: true,
          },
        }));
        
        setAvailability(availabilityEvents);
      }
    } catch (error) {
      if (userRole === 'student' && selectedClass) {
        showNoClassesModal(`Error de conexión al cargar disponibilidad. Por favor, verifica tu conexión.`);
      }
    }
  };

  const fetchReservations = async () => {
    try {
      const token = localStorage.getItem("token");
      
      if (!token) return;

      const response = await fetch("https://manelteacher.pythonanywhere.com/api/clases/reservas/", {
        headers: { 
          "Content-Type": "application/json",
          Authorization: `Token ${token}` 
        },
      });
      
      if (response.ok) {
        const data = await response.json();
        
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
      }
    } catch (error) {
      showNotification("Error loading reservations", "error");
    }
  };

  const fetchClasses = async () => {
    try {
      const token = localStorage.getItem("token");
      
      if (!token) return;

      const response = await fetch("https://manelteacher.pythonanywhere.com/api/clases/clases/", {
        headers: { 
          "Content-Type": "application/json",
          Authorization: `Token ${token}` 
        },
      });
      
      if (response.ok) {
        const data = await response.json();
        setClasses(data);
        
        if (data.length === 0) {
          if (userRole === 'teacher') {
            showNoClassesModal("No tienes clases creadas. Por favor, crea una clase primero para poder gestionar reservas.");
          } else {
            showNoClassesModal("No hay clases disponibles en este momento. Por favor, intenta más tarde o contacta con los profesores.");
          }
        }
        
        if (data.length > 0 && !selectedClass) {
          setSelectedClass(data[0]);
        }
      }
    } catch (error) {
      showNoClassesModal("Error de conexión al cargar clases. Por favor, verifica tu conexión a internet.");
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

  const calendarEvents = [...availability, ...events];

  const isTimeSlotAvailable = (dateStr, durationMinutes) => {
    const startDate = new Date(dateStr);
    const endDate = new Date(startDate.getTime() + durationMinutes * 60000);
    
    const isAvailable = availability.some(availEvent => {
      const availStart = new Date(availEvent.start);
      const availEnd = new Date(availEvent.end);
      
      return startDate >= availStart && endDate <= availEnd;
    });
    
    const hasConflict = events.some(event => {
      const eventStart = new Date(event.start);
      const eventEnd = new Date(event.end);
      
      return (startDate < eventEnd && endDate > eventStart);
    });
    
    return isAvailable && !hasConflict;
  };

  const handleDateClick = (clickInfo) => {
    if (!selectedClass) {
      showNotification("⚠️ Primero selecciona una clase del panel lateral", "warning");
      return;
    }

    if (!hasAvailableBalance(selectedClass.duracion_minutos)) {
      showNotification(
        `❌ You don't have any ${selectedClass.duracion_minutos} minute class on your balance`,
        "error"
      );
      return;
    }

    const adjustedDate = adjustSelectedTime(clickInfo.dateStr);

    if (!isValidDate(adjustedDate)) {
      showNotification("❌ No puedes reservar clases en el pasado", "error");
      return;
    }

    if (!isTimeSlotAvailable(adjustedDate, selectedClass.duracion_minutos)) {
      showNotification("❌ Este horario no está disponible para reservar", "error");
      return;
    }

    setReservationModal({
      visible: true,
      date: adjustedDate,
      class: selectedClass
    });
  };

  const confirmReservation = async () => {
    if (!reservationModal.date || !reservationModal.class) return;

    setLoading(true);
    setReservationModal({ visible: false, date: null, class: null });
    
    try {
      const token = localStorage.getItem("token");
      const selectedDate = reservationModal.date;

      const response = await fetch("https://manelteacher.pythonanywhere.com/api/clases/reservas/", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Token ${token}`,
        },
        body: JSON.stringify({
          clase: reservationModal.class.id,
          inicio: selectedDate,
        }),
      });

      const data = await response.json();

      if (response.ok) {
        showNotification(`✅ Clase reservada exitosamente${userRole === 'teacher' ? ' (Auto-aceptada)' : ''}`);
        
        await fetchReservations();
        await fetchUserData();
        await fetchAvailability();
        setSelectedClass(null);
        
        if (isMobile) {
          setSidebarOpen(false);
        }
      } else {
        showNotification(`❌ Error: ${data.error || data.detail || 'Error creando la reserva'}`, "error");
      }
    } catch (error) {
      showNotification("❌ Error de conexión", "error");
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

  const handleCancelClick = (reservation) => {
    if (userRole === 'student' && !canCancelReservation(reservation)) {
      setCancelRestrictionModal({ visible: true, reservation });
      setContextMenu({ ...contextMenu, visible: false });
    } else {
      setCancelModal({ visible: true, reservation });
      setContextMenu({ ...contextMenu, visible: false });
    }
  };

  const cancelReservation = async (reservationId) => {
    setCancelLoading(true);
    try {
      const token = localStorage.getItem("token");
      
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
        showNotification("✅ Reserva eliminada" + (userRole === 'student' ? " - Clase devuelta a tu balance" : ""));
        setCancelModal({ visible: false, reservation: null });
        
        await fetchUserData();
        await fetchAvailability();
        await fetchReservations();
      } else {
        showNotification(`❌ Error: ${data.error || data.detail || 'Error eliminando reserva'}`, "error");
        await fetchReservations();
      }
    } catch (error) {
      showNotification("❌ Error de conexión al eliminar reserva", "error");
      await fetchReservations();
    } finally {
      setCancelLoading(false);
    }
  };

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
        showNotification(`✅ Estado cambiado a ${newStatus}`);
        setStatusModal({ visible: false, reservation: null });
        await fetchReservations();
      } else {
        showNotification(`❌ Error: ${data.error || data.detail || 'Error cambiando estado'}`, "error");
      }
    } catch (error) {
      showNotification("❌ Error de conexión", "error");
    }
  };

  const startRescheduleProcess = (reservation) => {
    setRescheduleModal({ visible: true, reservation });
    setContextMenu({ ...contextMenu, visible: false });
  };

  const toggleSidebar = () => {
    setSidebarOpen(!sidebarOpen);
  };

  const getCurrentTimeInTimezone = () => {
    return new Date().toLocaleString("es-ES", { 
      timeZone: userTimezone,
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
    });
  };

  useEffect(() => {
    const detectedTimezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    const foundTimezone = timezones.find(tz => tz.value === detectedTimezone);
    if (foundTimezone) {
      setUserTimezone(detectedTimezone);
    }
  }, []);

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

  useEffect(() => {
    fetchUserData();
    fetchReservations();
    fetchClasses();
  }, [userRole]);

  useEffect(() => {
    if (selectedClass) {
      fetchAvailability();
    }
  }, [selectedClass, userRole]);

  useEffect(() => {
    if (userTimezone) {
      fetchReservations();
      if (selectedClass) {
        fetchAvailability();
      }
      setCalendarKey(prev => prev + 1);
    }
  }, [userTimezone]);

  return (
    <div style={{ 
      display: "flex", 
      flexDirection: isMobile ? "column" : "row", 
      height: "100vh", 
      fontFamily: 'Arial, sans-serif', 
      position: 'relative',
      overflow: 'hidden'
    }}>
      
      {isMobile && (
        <div style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          padding: '12px 16px',
          backgroundColor: 'white',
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

      <div style={{ 
        width: isMobile ? "100%" : (sidebarOpen ? "320px" : "0px"),
        padding: isMobile ? "16px" : (sidebarOpen ? "20px" : "0"),
        backgroundColor: "white",
        borderRight: isMobile ? "none" : "1px solid #dee2e6",
        overflowY: "auto",
        transition: "all 0.3s ease",
        flexShrink: 0,
        display: isMobile ? (sidebarOpen ? 'block' : 'none') : 'block'
      }}>
        
        <div style={{ 
          padding: "10px", 
          borderRadius: "8px",
          marginBottom: "15px",
          border: userRole === 'teacher' ? "1px solid #ffeaa7" : "1px solid #b3d9ff",
          fontSize: isMobile ? '12px' : '13px'
        }}>
          <strong>
            {userRole === 'teacher' ? '👨‍🏫 Teacher Mode' : '👨‍🎓 Student Mode'}
          </strong>
        </div>

        <div 
          onClick={() => setShowTimezoneModal(true)}
          style={{ 
            padding: "10px", 
            borderRadius: "8px",
            marginBottom: "15px",
            border: "1px solid #b3d9ff",
            fontSize: isMobile ? '12px' : '13px',
            cursor: 'pointer',
            transition: 'all 0.2s ease'
          }}
        >
          <strong>🌍 Calendar Timezone:</strong> 
          <div style={{ fontWeight: 'bold', marginTop: '4px' }}>
            {userTimezone}
          </div>
          <div style={{ fontSize: '11px', color: '#28a745', marginTop: '2px' }}>
            🕐 Current time: {getCurrentTimeInTimezone()}
          </div>
        </div>

        {(!isMobile || sidebarOpen) && (
          <>
            <div style={{ 
              backgroundColor: "white", 
              padding: "15px", 
              borderRadius: "8px",
              marginBottom: "20px",
              border: "solid 1px black",
            }}>
              <h3 style={{fontWeight: "bold", marginBottom: "15px" }}>
                📊 My Balance
              </h3>
              
              <p style={{ fontSize: isMobile ? '14px' : 'inherit', margin: '8px 0' }}>
                Total: <strong style={{ color: "#28a745" }}>{userBalance.total}</strong> classes
              </p>

              <p style={{ fontSize: isMobile ? '14px' : 'inherit', margin: '8px 0' }}>
                25min: <strong style={{ color: userBalance.balance25 > 0 ? "#28a745" : "#dc3545" }}>
                  {userBalance.balance25}
                </strong> classes
              </p>
              <p style={{ fontSize: isMobile ? '14px' : 'inherit', margin: '8px 0' }}>
                50min: <strong style={{ color: userBalance.balance50 > 0 ? "#28a745" : "#dc3545" }}>
                  {userBalance.balance50}
                </strong> classes
              </p>
              <p style={{ fontSize: isMobile ? '14px' : 'inherit', margin: '8px 0' }}>
                80min: <strong style={{ color: userBalance.balance80 > 0 ? "#28a745" : "#dc3545" }}>
                  {userBalance.balance80}
                </strong> classes
              </p>
              
              {userRole === 'student' && userBalance.total === 0 && (
                <div style={{
                  marginTop: '10px',
                  padding: '10px',
                  backgroundColor: '#fff3cd',
                  border: '1px solid #ffeaa7',
                  borderRadius: '6px',
                  fontSize: isMobile ? '12px' : '13px'
                }}>
                  <strong>⚠️ Empty balance</strong>
                  <br />
                  <small>You don't have any class on your balance.</small>
                </div>
              )}
            </div>

            <h3 style={{ 
              marginBottom: "15px",
              fontSize: isMobile ? '16px' : 'inherit',
              fontWeight: "bold",
            }}>
               {userRole === 'teacher' ? 'Select a class to book and then click on an available spot 📅' : 'Select a class to book and then click on an available spot 📅'}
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
                  borderRadius: "8px",
                }}>
                  <p>No classes available</p>
                  <small>
                    {userRole === 'teacher' 
                      ? 'Create your first class in the classes section'
                      : 'No classes available at the moment'
                    }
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
                      border: "solid 1px black",
                      fontSize: "13px"
                    }}
                  >
                    <strong>{clase.titulo}</strong>
                    <br />
                    <small style={{ fontSize: isMobile ? '12px' : 'inherit' }}>
                      {clase.duracion_minutos} min - {clase.profesor_nombre}
                      <br />
                      {userRole === 'student' && `💰 €${clase.precio}`}
                    </small>
                  </div>
                ))
              )}
            </div>

            <div style={{ 
              backgroundColor: "white", 
              padding: "15px", 
              borderRadius: "8px",
              marginBottom: "20px",
              fontSize: isMobile ? '12px' : '13px',
              marginTop: "10px",
            }}>
              <h4 style={{ marginBottom: "15px", fontWeight: "bold",  fontSize: isMobile ? '14px' : '26px' }}>
                Status Colors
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

      <div style={{ 
        flex: 1, 
        padding: isMobile ? "12px" : "20px", 
        position: 'relative',
        display: isMobile ? (sidebarOpen ? 'none' : 'block') : 'block'
      }}>
        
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
          key={calendarKey}
          ref={calendarRef}
          plugins={[timeGridPlugin, dayGridPlugin, interactionPlugin]}
          initialView="timeGridWeek"
          initialDate={getToday()}
          allDaySlot={false}
          slotMinTime="09:00:00"
          slotMaxTime="24:00:00"  // ← HASTA MEDIANOCHE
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
          nowIndicator={true}
        />
      </div>

      {noClassesModal.visible && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(0,0,0,0.7)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 1002,
          padding: isMobile ? '20px' : '0'
        }}>
          <div style={{
            backgroundColor: 'white',
            padding: isMobile ? '20px' : '30px',
            borderRadius: '16px',
            maxWidth: isMobile ? '100%' : '500px',
            width: isMobile ? '100%' : '90%',
            boxShadow: '0 20px 40px rgba(0,0,0,0.3)',
            border: '2px solid #e9ecef'
          }}>
            <div style={{
              textAlign: 'center',
              marginBottom: '25px'
            }}>
              <div style={{
                fontSize: '48px',
                marginBottom: '15px',
                color: '#f59e0b'
              }}>
                ⚠️
              </div>
              <h3 style={{ 
                marginBottom: '10px', 
                color: '#2c3e50',
                fontSize: isMobile ? '20px' : '24px',
                fontWeight: '600'
              }}>
                No Classes Available
              </h3>
            </div>

            <div style={{
              backgroundColor: '#fff3cd',
              padding: '20px',
              borderRadius: '12px',
              marginBottom: '25px',
              border: '1px solid #ffeaa7'
            }}>
              <p style={{ 
                color: '#856404',
                fontSize: isMobile ? '14px' : '16px',
                lineHeight: '1.5',
                margin: 0,
                textAlign: 'center'
              }}>
                {noClassesModal.message}
              </p>
            </div>

            <div style={{ 
              display: 'flex', 
              gap: '15px', 
              justifyContent: 'center'
            }}>
              <Link 
                to="/comprar"
                style={{
                  padding: isMobile ? '14px 20px' : '12px 24px',
                  border: 'none',
                  borderRadius: '8px',
                  backgroundColor: '#007bff',
                  color: 'white',
                  cursor: 'pointer',
                  fontSize: isMobile ? '16px' : 'inherit',
                  fontWeight: '600',
                  transition: 'all 0.2s ease',
                  flex: 1,
                  textDecoration: 'none',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  textAlign: 'center'
                }}
              >
                Buy classes
              </Link>
            </div>
          </div>
        </div>
      )}

      {reservationModal.visible && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(0,0,0,0.7)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 1002,
          padding: isMobile ? '20px' : '0'
        }}>
          <div style={{
            backgroundColor: 'white',
            padding: isMobile ? '20px' : '30px',
            borderRadius: '16px',
            maxWidth: isMobile ? '100%' : '500px',
            width: isMobile ? '100%' : '90%',
            boxShadow: '0 20px 40px rgba(0,0,0,0.3)',
            border: '2px solid #e9ecef'
          }}>
            <div style={{
              textAlign: 'center',
              marginBottom: '25px'
            }}>
              <div style={{
                fontSize: '48px',
                marginBottom: '15px'
              }}>
                🗓️
              </div>
              <h3 style={{ 
                marginBottom: '10px', 
                color: '#2c3e50',
                fontSize: isMobile ? '20px' : '24px',
                fontWeight: '600'
              }}>
                Confirm Class Reservation
              </h3>
            </div>

            <div style={{
              padding: '20px',
              borderRadius: '12px',
              marginBottom: '25px',
              border: '1px solid #e9ecef'
            }}>
              <div style={{
                display: 'flex',
                justifyContent: 'space-between',
                marginBottom: '12px',
                paddingBottom: '12px',
                borderBottom: '1px solid #dee2e6'
              }}>
                <span style={{ fontWeight: '600', color: '#495057' }}>Class:</span>
                <span style={{ color: '#2c3e50', fontWeight: '500' }}>
                  {reservationModal.class?.titulo}
                </span>
              </div>
              
              <div style={{
                display: 'flex',
                justifyContent: 'space-between',
                marginBottom: '12px',
                paddingBottom: '12px',
                borderBottom: '1px solid #dee2e6'
              }}>
                <span style={{ fontWeight: '600', color: '#495057' }}>Duration:</span>
                <span style={{ color: '#2c3e50', fontWeight: '500' }}>
                  {reservationModal.class?.duracion_minutos} minutes
                </span>
              </div>
              
              <div style={{
                display: 'flex',
                justifyContent: 'space-between',
                marginBottom: '12px',
                paddingBottom: '12px',
                borderBottom: '1px solid #dee2e6'
              }}>
                <span style={{ fontWeight: '600', color: '#495057' }}>Date & Time:</span>
                <span style={{ color: '#2c3e50', fontWeight: '500', textAlign: 'right' }}>
                  {formatDateForDisplay(reservationModal.date, userTimezone)}
                </span>
              </div>
              
              <div style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center'
              }}>
                <span style={{ fontWeight: '600', color: '#495057' }}>Timezone:</span>
                <span style={{ 
                  color: '#007bff', 
                  fontWeight: '500',
                  backgroundColor: '#e7f3ff',
                  padding: '4px 8px',
                  borderRadius: '6px',
                  fontSize: '12px'
                }}>
                  {userTimezone}
                </span>
              </div>
            </div>
{userRole === 'student' && (
  <div style={{
    backgroundColor: '#e7f3ff',
    padding: '15px',
    borderRadius: '8px',
    marginBottom: '20px',
    border: '1px solid #b3d9ff',
    textAlign: 'center' // ← CENTRAR TODO EL CONTENIDO
  }}>
    <div style={{
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center', // ← CENTRAR HORIZONTALMENTE
      marginBottom: '10px'
    }}>
      <span style={{ color: '#856404', fontSize: '18px', marginRight: '10px' }}>⚠️</span>
      <strong style={{ color: '#856404' }}>Important Timezone Notice</strong>
    </div>
    <p style={{ 
      color: '#856404',
      fontSize: isMobile ? '13px' : '14px',
      lineHeight: '1.4',
      margin: '0 auto 15px auto', // ← CENTRAR Y AGREGAR MARGEN INFERIOR
      maxWidth: '90%' // ← EVITAR QUE EL TEXTO SEA DEMASIADO ANCHO
    }}>
      All class times are displayed in <strong>Spain timezone (Europe/Madrid)</strong>. 
      Please make sure you convert the time correctly to your local timezone.
    </p>
    <a 
      href="https://www.zeitverschiebung.net/en/" 
      target="_blank" 
      rel="noopener noreferrer"
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center', // ← CENTRAR CONTENIDO DEL BOTÓN
        gap: '6px',
        marginTop: '10px',
        padding: '8px 16px',
        backgroundColor: '#0056b3',
        color: 'white',
        textDecoration: 'none',
        borderRadius: '6px',
        fontSize: '14px',
        fontWeight: '500',
        width: 'auto', // ← ANCHO AUTOMÁTICO
        minWidth: '200px' // ← ANCHO MÍNIMO PARA MEJOR APARIENCIA
      }}
    >
      🌐 Timezone Converter
      <span style={{ fontSize: '12px' }}>↗</span>
    </a>
  </div>
)}

            <div style={{ 
              display: 'flex', 
              gap: '15px', 
              justifyContent: 'center'
            }}>
              <button
                onClick={() => setReservationModal({ visible: false, date: null, class: null })}
                style={{
                  padding: isMobile ? '14px 20px' : '12px 24px',
                  border: '2px solid #6c757d',
                  borderRadius: '8px',
                  backgroundColor: 'white',
                  color: '#6c757d',
                  cursor: 'pointer',
                  fontSize: isMobile ? '16px' : 'inherit',
                  fontWeight: '600',
                  transition: 'all 0.2s ease',
                  flex: 1
                }}
              >
                Cancel
              </button>
              <button
                onClick={confirmReservation}
                style={{
                  padding: isMobile ? '14px 20px' : '12px 24px',
                  border: 'none',
                  borderRadius: '8px',
                  backgroundColor: '#28a745',
                  color: 'white',
                  cursor: 'pointer',
                  fontSize: isMobile ? '16px' : 'inherit',
                  fontWeight: '600',
                  transition: 'all 0.2s ease',
                  flex: 1
                }}
              >
                ✅ Confirm Reservation
              </button>
              
            </div>
          </div>
        </div>
      )}

      {cancelRestrictionModal.visible && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(0,0,0,0.7)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 1002,
          padding: isMobile ? '20px' : '0'
        }}>
          <div style={{
            backgroundColor: 'white',
            padding: isMobile ? '20px' : '30px',
            borderRadius: '16px',
            maxWidth: isMobile ? '100%' : '500px',
            width: isMobile ? '100%' : '90%',
            boxShadow: '0 20px 40px rgba(0,0,0,0.3)',
            border: '2px solid #e9ecef'
          }}>
            <div style={{
              textAlign: 'center',
              marginBottom: '25px'
            }}>
              <div style={{
                fontSize: '48px',
                marginBottom: '15px',
                color: '#f59e0b'
              }}>
                ⚠️
              </div>
              <h3 style={{ 
                marginBottom: '10px', 
                color: '#2c3e50',
                fontSize: isMobile ? '20px' : '24px',
                fontWeight: '600'
              }}>
                Cancellation Not Allowed
              </h3>
            </div>

            <div style={{
              backgroundColor: '#fff3cd',
              padding: '20px',
              borderRadius: '12px',
              marginBottom: '25px',
              border: '1px solid #ffeaa7'
            }}>
              <div style={{
                display: 'flex',
                alignItems: 'center',
                marginBottom: '12px'
              }}>
                <span style={{ fontWeight: '600', color: '#856404', fontSize: '18px', marginRight: '10px' }}>⏰</span>
                <span style={{ fontWeight: '600', color: '#856404' }}>6-Hour Cancellation Policy</span>
              </div>
              
              <p style={{ 
                color: '#856404',
                fontSize: isMobile ? '14px' : '15px',
                lineHeight: '1.5',
                margin: 0
              }}>
                As a student, you can only cancel reservations <strong>at least 6 hours before</strong> the scheduled class time. 
                This reservation is too close to the start time to be cancelled.
              </p>
            </div>

            <div style={{ 
              display: 'flex', 
              gap: '15px', 
              justifyContent: 'center'
            }}>
              <button
                onClick={() => setCancelRestrictionModal({ visible: false, reservation: null })}
                style={{
                  padding: isMobile ? '14px 20px' : '12px 24px',
                  border: 'none',
                  borderRadius: '8px',
                  backgroundColor: '#6c757d',
                  color: 'white',
                  cursor: 'pointer',
                  fontSize: isMobile ? '16px' : 'inherit',
                  fontWeight: '600',
                  transition: 'all 0.2s ease',
                  flex: 1
                }}
              >
                Understand
              </button>
            </div>
          </div>
        </div>
      )}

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
              {new Date(contextMenu.reservation?.inicio).toLocaleString("es-ES", { timeZone: userTimezone })}
            </div>
          </div>
          
          <button
            onClick={() => handleCancelClick(contextMenu.reservation)}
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
          >
            <span style={{ color: '#dc3545' }}>❌</span>
            Cancel class
          </button>
          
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
              >
                <span style={{ color: '#dc3545' }}>❌</span>
                Reject reservation
              </button>
            </>
          )}
          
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
            >
              <span style={{ color: '#6f42c1' }}>🏆</span>
              Validate class
            </button>
          )}
          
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
            >
              <span style={{ color: '#007bff' }}>🔄</span>
              Reschedule
            </button>
          )}
        </div>
      )}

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
          fontSize: isMobile ? '14px' : 'inherit'
        }}>
          {notification.message}
        </div>
      )}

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

    </div>
  );
} 