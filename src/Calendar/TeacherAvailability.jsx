import React, { useState, useEffect, useRef } from "react";
import FullCalendar from "@fullcalendar/react";
import timeGridPlugin from "@fullcalendar/timegrid";
import interactionPlugin from "@fullcalendar/interaction";
import dayGridPlugin from "@fullcalendar/daygrid";
import esLocale from '@fullcalendar/core/locales/es';

export default function TeacherAvailability() {
  const [availabilityEvents, setAvailabilityEvents] = useState([]);
  const [isTeacher, setIsTeacher] = useState(false);
  const [loading, setLoading] = useState(false);
  const [notification, setNotification] = useState({ visible: false, message: "", type: "" });
  const [userTimezone, setUserTimezone] = useState('UTC');
  const calendarRef = useRef(null);

  useEffect(() => {
    const detectedTimezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    setUserTimezone(detectedTimezone);
    checkUserRole();
    fetchAvailability();
  }, []);

  const checkUserRole = async () => {
    try {
      const token = localStorage.getItem("token");
      const response = await fetch("https://manelteacher.pythonanywhere.com/api/users/profile/", {
        headers: { Authorization: `Token ${token}` },
      });
      
      if (response.ok) {
        const userData = await response.json();
        setIsTeacher(userData.role === 'teacher');
      }
    } catch (error) {
      console.error("Error checking user role:", error);
    }
  };

  const fetchAvailability = async () => {
    if (!isTeacher) return;
    
    try {
      const token = localStorage.getItem("token");
      const response = await fetch("https://manelteacher.pythonanywhere.com/api/clases/horarios-disponibles/mis_horarios/", {
        headers: { Authorization: `Token ${token}` },
      });
      
      if (response.ok) {
        const data = await response.json();
        const formattedEvents = data.map((horario) => ({
          id: horario.id.toString(),
          title: "🟢 Disponible",
          start: horario.inicio,
          end: horario.fin,
          color: '#22c55e',
          extendedProps: { horario },
        }));
        setAvailabilityEvents(formattedEvents);
      }
    } catch (error) {
      console.error("Error fetching availability:", error);
    }
  };

  const showNotification = (message, type = "success") => {
    setNotification({ visible: true, message, type });
    setTimeout(() => setNotification({ ...notification, visible: false }), 3000);
  };

  const handleSelect = async (selectInfo) => {
    if (!isTeacher) return;

    const start = selectInfo.start;
    const end = selectInfo.end;

    // Validar que la selección sea válida (mínimo 30 minutos)
    const duration = (end - start) / (1000 * 60); // duración en minutos
    if (duration < 30) {
      showNotification("❌ La disponibilidad mínima es de 30 minutos", "error");
      return;
    }

    // Verificar que no sea en el pasado
    if (start < new Date()) {
      showNotification("❌ No puedes agregar disponibilidad en el pasado", "error");
      return;
    }

    setLoading(true);

    try {
      const token = localStorage.getItem("token");
      const response = await fetch("https://manelteacher.pythonanywhere.com/api/clases/horarios-disponibles/", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Token ${token}`,
        },
        body: JSON.stringify({
          inicio: start.toISOString(),
          fin: end.toISOString(),
        }),
      });

      const data = await response.json();

      if (response.ok) {
        showNotification("✅ Horario disponible agregado correctamente");
        await fetchAvailability();
        
        // Limpiar la selección
        const calendarApi = selectInfo.view.calendar;
        calendarApi.unselect();
      } else {
        showNotification(`❌ Error: ${data.error || data.detail || 'Error al agregar horario'}`, "error");
      }
    } catch (error) {
      console.error("Error adding availability:", error);
      showNotification("❌ Error de conexión", "error");
    } finally {
      setLoading(false);
    }
  };

  const handleEventClick = async (clickInfo) => {
    if (!isTeacher) return;

    const horario = clickInfo.event.extendedProps.horario;
    const confirmDelete = window.confirm(
      `¿Eliminar este horario disponible?\n${new Date(horario.inicio).toLocaleString()} - ${new Date(horario.fin).toLocaleString()}`
    );

    if (confirmDelete) {
      try {
        const token = localStorage.getItem("token");
        const response = await fetch(`https://manelteacher.pythonanywhere.com/api/clases/horarios-disponibles/${horario.id}/`, {
          method: "DELETE",
          headers: {
            Authorization: `Token ${token}`,
          },
        });

        if (response.ok) {
          showNotification("✅ Horario disponible eliminado");
          await fetchAvailability();
        } else {
          showNotification("❌ Error al eliminar el horario", "error");
        }
      } catch (error) {
        console.error("Error deleting availability:", error);
        showNotification("❌ Error de conexión", "error");
      }
    }
  };

  const clearAllAvailability = async () => {
    if (!isTeacher) return;

    const confirmClear = window.confirm(
      "¿Estás seguro de que quieres eliminar TODOS tus horarios disponibles?"
    );

    if (confirmClear) {
      try {
        const token = localStorage.getItem("token");
        const response = await fetch("https://manelteacher.pythonanywhere.com/api/clases/horarios-disponibles/mis_horarios/", {
          headers: { Authorization: `Token ${token}` },
        });

        if (response.ok) {
          const horarios = await response.json();
          
          // Eliminar todos los horarios uno por uno
          for (const horario of horarios) {
            await fetch(`https://manelteacher.pythonanywhere.com/api/clases/horarios-disponibles/${horario.id}/`, {
              method: "DELETE",
              headers: { Authorization: `Token ${token}` },
            });
          }

          showNotification("✅ Todos los horarios disponibles han sido eliminados");
          await fetchAvailability();
        }
      } catch (error) {
        console.error("Error clearing availability:", error);
        showNotification("❌ Error al eliminar los horarios", "error");
      }
    }
  };

  if (!isTeacher) {
    return (
      <div className="flex justify-center items-center h-[60vh] ">
        <div className="bg-white p-8 rounded-lg shadow-md text-center max-w-md">
          <div className="text-6xl mb-4">👨‍🏫</div>
          <h2 className="text-2xl font-bold text-gray-800 mb-4">Acceso Restringido</h2>
          <p className="text-gray-600 mb-4">
            Esta función está disponible solo para profesores.
          </p>
          <p className="text-sm text-gray-500">
            Si eres profesor, contacta con el administrador para verificar tu rol.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-4 max-w-7xl mx-auto bg-[#F8C169]" >
      <div className="bg-white rounded-lg shadow-md p-6 mb-6">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between mb-6">
          <div>
            <h1 className="text-3xl font-bold text-gray-800 mb-2">
              Configurar Horarios Disponibles
            </h1>
            <p className="text-gray-600">
              Arrastra y selecciona en el calendario para marcar tus horarios disponibles
            </p>
            <div className="mt-2 text-sm text-blue-600 bg-blue-50 p-2 rounded">
              🌍 Tu zona horaria: <strong>{userTimezone}</strong>
            </div>
          </div>
          
          <div className="mt-4 md:mt-0 flex gap-2">
            <button
              onClick={clearAllAvailability}
              className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition duration-200"
            >
              🗑️ Limpiar Todo
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 mb-6">
          <div className="lg:col-span-1 space-y-4">
            <div className="bg-green-50 border border-green-200 rounded-lg p-4">
              <h3 className="font-semibold text-green-800 mb-2">💡 Instrucciones</h3>
              <ul className="text-sm text-green-700 space-y-2">
                <li>• <strong>Arrastra</strong> sobre el calendario para crear horarios disponibles</li>
                <li>• <strong>Click</strong> en un horario verde para eliminarlo</li>
                <li>• Los estudiantes solo podrán reservar en estos horarios</li>
                <li>• Mínimo 30 minutos por horario</li>
              </ul>
            </div>

            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
              <h3 className="font-semibold text-blue-800 mb-2">📊 Estadísticas</h3>
              <div className="text-sm text-blue-700">
                <p>Horarios configurados: <strong>{availabilityEvents.length}</strong></p>
                <p>Próximo horario: {
                  availabilityEvents.length > 0 
                    ? new Date(availabilityEvents[0].start).toLocaleDateString()
                    : 'Ninguno'
                }</p>
              </div>
            </div>
          </div>

          <div className="lg:col-span-3">
            <div className="bg-gray-50 rounded-lg p-4">
              <FullCalendar
                ref={calendarRef}
                plugins={[timeGridPlugin, dayGridPlugin, interactionPlugin]}
                initialView="timeGridWeek"
                allDaySlot={false}
                slotMinTime="06:00:00"
                slotMaxTime="23:00:00"
                slotDuration="00:30:00"
                events={availabilityEvents}
                selectable={true}
                select={handleSelect}
                eventClick={handleEventClick}
                height="600px"
                locale={esLocale}
                headerToolbar={{
                  left: "prev,next today",
                  center: "title",
                  right: "dayGridMonth,timeGridWeek,timeGridDay",
                }}
                selectMirror={true}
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
                selectConstraint={{
                  startTime: '06:00',
                  endTime: '23:00'
                }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Notification */}
      {notification.visible && (
        <div className={`fixed top-4 right-4 p-4 rounded-lg shadow-lg z-50 ${
          notification.type === 'error' ? 'bg-red-500 text-white' : 
          notification.type === 'warning' ? 'bg-yellow-500 text-white' : 
          'bg-green-500 text-white'
        }`}>
          {notification.message}
        </div>
      )}

      {/* Loading Overlay */}
      {loading && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white p-6 rounded-lg shadow-lg">
            <p className="text-lg">Procesando...</p>
          </div>
        </div>
      )}
    </div>
  );
}