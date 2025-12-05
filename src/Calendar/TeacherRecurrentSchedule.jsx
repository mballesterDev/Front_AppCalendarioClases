import React, { useState, useEffect } from "react";

export default function TeacherRecurrentSchedule() {
  const [horarios, setHorarios] = useState([]);
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    dia_semana: 0, // ✅ CORREGIR: 0-6 (Lunes-Domingo)
    hora_inicio: '09:00',
    hora_fin: '10:00',
    activo: true
  });
  const [notification, setNotification] = useState({ visible: false, message: "", type: "" });

  useEffect(() => {
    fetchHorarios();
  }, []);

  const fetchHorarios = async () => {
    try {
      const token = localStorage.getItem("token");
      const response = await fetch("https://manelteacher.pythonanywhere.com/api/clases/horarios-recurrentes/mis_horarios/", {
        headers: { Authorization: `Token ${token}` },
      });
      
      if (response.ok) {
        const data = await response.json();
        console.log("📅 Horarios cargados:", data);
        setHorarios(data);
      } else {
        console.error("❌ Error fetching horarios:", response.status);
        const errorText = await response.text();
        console.error("❌ Error response:", errorText);
        showNotification("❌ Error al cargar horarios", "error");
      }
    } catch (error) {
      console.error("❌ Error fetching horarios:", error);
      showNotification("❌ Error de conexión", "error");
    }
  };

  const showNotification = (message, type = "success") => {
    setNotification({ visible: true, message, type });
    setTimeout(() => setNotification({ ...notification, visible: false }), 3000);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!validateForm()) {
      return;
    }
    
    setLoading(true);

    try {
      const token = localStorage.getItem("token");
      
      // ✅ CORREGIR: Enviar datos en formato correcto
      const requestData = {
        dia_semana: formData.dia_semana,
        hora_inicio: formData.hora_inicio + ':00', // Agregar segundos
        hora_fin: formData.hora_fin + ':00',       // Agregar segundos
        activo: formData.activo
      };

      console.log("📤 Enviando datos al backend:", requestData);

      const response = await fetch("https://manelteacher.pythonanywhere.com/api/clases/horarios-recurrentes/", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Token ${token}`,
        },
        body: JSON.stringify(requestData),
      });

      const data = await response.json();
      console.log("📥 Respuesta del backend:", data);

      if (response.ok) {
        showNotification("✅ Horario recurrente agregado correctamente");
        setFormData({ 
          dia_semana: 0, // ✅ CORREGIR: Resetear a 0 (Lunes)
          hora_inicio: '09:00', 
          hora_fin: '10:00', 
          activo: true 
        });
        await fetchHorarios();
      } else {
        // ✅ MEJOR MANEJO DE ERRORES
        let errorMessage = 'Error al agregar horario';
        
        if (data.detail) {
          errorMessage = data.detail;
        } else if (data.error) {
          errorMessage = data.error;
        } else if (data.non_field_errors) {
          errorMessage = data.non_field_errors[0];
        } else if (typeof data === 'object') {
          // Buscar el primer mensaje de error en cualquier campo
          for (const key in data) {
            if (Array.isArray(data[key]) && data[key].length > 0) {
              errorMessage = data[key][0];
              break;
            } else if (typeof data[key] === 'string') {
              errorMessage = data[key];
              break;
            }
          }
        }
        
        showNotification(`❌ ${errorMessage}`, "error");
      }
    } catch (error) {
      console.error("❌ Error adding horario:", error);
      showNotification("❌ Error de conexión", "error");
    } finally {
      setLoading(false);
    }
  };

  const toggleHorario = async (horarioId, activo) => {
    try {
      const token = localStorage.getItem("token");
      const response = await fetch(`https://manelteacher.pythonanywhere.com/api/clases/horarios-recurrentes/${horarioId}/`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Token ${token}`,
        },
        body: JSON.stringify({ activo: !activo }),
      });

      if (response.ok) {
        showNotification(activo ? "✅ Horario desactivado" : "✅ Horario activado");
        await fetchHorarios();
      } else {
        const errorData = await response.json();
        showNotification(`❌ Error: ${errorData.detail || 'Error al actualizar horario'}`, "error");
      }
    } catch (error) {
      console.error("❌ Error updating horario:", error);
      showNotification("❌ Error de conexión", "error");
    }
  };

  const deleteHorario = async (horarioId) => {
    if (!window.confirm("¿Estás seguro de que quieres eliminar este horario?")) return;

    try {
      const token = localStorage.getItem("token");
      const response = await fetch(`https://manelteacher.pythonanywhere.com/api/clases/horarios-recurrentes/${horarioId}/`, {
        method: "DELETE",
        headers: { Authorization: `Token ${token}` },
      });

      if (response.ok) {
        showNotification("✅ Horario eliminado correctamente");
        await fetchHorarios();
      } else {
        const errorData = await response.json();
        showNotification(`❌ Error: ${errorData.detail || 'Error al eliminar horario'}`, "error");
      }
    } catch (error) {
      console.error("❌ Error deleting horario:", error);
      showNotification("❌ Error de conexión", "error");
    }
  };

  // ✅ CORREGIR: Días de la semana (0-6 según Django)
  const diasSemana = [
    { id: 0, nombre: "Lunes" },
    { id: 1, nombre: "Martes" },
    { id: 2, nombre: "Miércoles" },
    { id: 3, nombre: "Jueves" },
    { id: 4, nombre: "Viernes" },
    { id: 5, nombre: "Sábado" },
    { id: 6, nombre: "Domingo" },
  ];

  const validateForm = () => {
    if (!formData.hora_inicio || !formData.hora_fin) {
      showNotification("❌ Debes completar ambas horas", "error");
      return false;
    }

    // Convertir a objetos Date para comparar
    const horaInicio = new Date(`2000-01-01T${formData.hora_inicio}`);
    const horaFin = new Date(`2000-01-01T${formData.hora_fin}`);
    
    if (horaFin <= horaInicio) {
      showNotification("❌ La hora de fin debe ser posterior a la hora de inicio", "error");
      return false;
    }
    
    const diffMinutes = (horaFin - horaInicio) / (1000 * 60);
    if (diffMinutes < 30) {
      showNotification("❌ La duración mínima debe ser de 30 minutos", "error");
      return false;
    }
    
    return true;
  };

  return (
    <div className="min-h-screen bg-[#F8C169] flex items-center justify-center "> 
      <div className="p-16 max-w-7xl mx-auto  bg-white rounded-md">
        <h1 className="text-3xl font-bold text-gray-800 mb-2">
          Configurar Horarios Recurrentes
        </h1>
        <p className="text-gray-600 mb-6">
          Configura tu disponibilidad semanal una vez y se repetirá automáticamente
        </p>

        {/* Formulario para agregar horario */}
        <form onSubmit={handleSubmit} className="mb-8 p-4  rounded-lg">
          <h2 className="text-xl font-semibold mb-4">Agregar Nuevo Horario</h2>
          
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Día de la semana
              </label>
              <select
                value={formData.dia_semana}
                onChange={(e) => setFormData({...formData, dia_semana: parseInt(e.target.value)})}
                className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500"
                required
              >
                {diasSemana.map(dia => (
                  <option key={dia.id} value={dia.id}>{dia.nombre}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Hora inicio
              </label>
              <input
                type="time"
                value={formData.hora_inicio}
                onChange={(e) => setFormData({...formData, hora_inicio: e.target.value})}
                className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500"
                required
                step="300"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Hora fin
              </label>
              <input
                type="time"
                value={formData.hora_fin}
                onChange={(e) => setFormData({...formData, hora_fin: e.target.value})}
                className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500"
                required
                step="300"
              />
            </div>

            <div className="flex items-end">
              <button
                type="submit"
                disabled={loading}
                className="w-full bg-blue-600 text-white py-2 px-4 rounded-md hover:bg-blue-700 disabled:opacity-50 transition duration-200"
              >
                {loading ? "Agregando..." : "➕ Agregar"}
              </button>
            </div>
          </div>
        </form>

        {/* Lista de horarios */}
        <div>
          <h2 className="text-xl font-semibold mb-4">Mis Horarios Recurrentes</h2>
          
          {horarios.length === 0 ? (
            <div className="text-center py-8 text-gray-500">
              <p>No tienes horarios configurados aún.</p>
              <p className="text-sm">Agrega tu primer horario usando el formulario de arriba.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {horarios.map(horario => (
                <div key={horario.id} className={`p-4 border rounded-lg flex justify-between items-center ${
                  horario.activo ? 'bg-green-50 border-green-200' : 'bg-gray-50 border-gray-200'
                }`}>
                  <div className="flex items-center">
                    <span className="font-semibold text-gray-800">{horario.dia_semana_nombre}</span>
                    <span className="mx-3 text-gray-400">•</span>
                    <span className="text-gray-700">
                      {horario.hora_inicio} - {horario.hora_fin}
                    </span>
                    <span className={`ml-3 px-2 py-1 text-xs rounded-full ${
                      horario.activo ? 'bg-green-200 text-green-800' : 'bg-gray-200 text-gray-800'
                    }`}>
                      {horario.activo ? 'Activo' : 'Inactivo'}
                    </span>
                  </div>
                  
                  <div className="flex gap-2">
                    <button
                      onClick={() => toggleHorario(horario.id, horario.activo)}
                      className={`px-3 py-1 text-sm rounded transition duration-200 ${
                        horario.activo 
                          ? 'bg-yellow-500 text-white hover:bg-yellow-600' 
                          : 'bg-green-500 text-white hover:bg-green-600'
                      }`}
                    >
                      {horario.activo ? 'Desactivar' : 'Activar'}
                    </button>
                    
                    <button
                      onClick={() => deleteHorario(horario.id)}
                      className="px-3 py-1 text-sm bg-red-500 text-white rounded hover:bg-red-600 transition duration-200"
                    >
                      Eliminar
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Información */}
      

      {/* Notification */}
      {notification.visible && (
        <div className={`fixed top-4 right-4 p-4 rounded-lg shadow-lg z-50 ${
          notification.type === 'error' ? 'bg-red-500 text-white' : 'bg-green-500 text-white'
        }`}>
          {notification.message}
        </div>
      )}
    </div>
  );
}