import React, { useEffect, useState } from "react";

export default function UserProfile() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function fetchUser() {
      try {
        const token = localStorage.getItem("token");
        
        if (!token) {
          setError("❌ No estás logueado. Inicia sesión primero.");
          setLoading(false);
          return;
        }

        const res = await fetch("https://manelteacher.pythonanywhere.com/api/users/profile/", {
          headers: {
            Authorization: `Token ${token}`,
          },
        });

        if (res.ok) {
          const data = await res.json();
          setUser(data);
        } else {
          setError(`Error ${res.status}: ${res.statusText}`);
        }
      } catch (err) {
        setError(`Error de conexión: ${err.message}`);
      } finally {
        setLoading(false);
      }
    }
    fetchUser();
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F8C169] flex justify-center items-center">
        <p className="text-gray-500 text-lg">Cargando información del usuario...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-[#F8C169] flex justify-center items-center flex-col gap-4">
        <p className="text-red-500 text-lg font-bold">{error}</p>
      </div>
    );
  }

  // Usar los nombres exactos que devuelve la API
  const saldo25min = user.saldo_25_min || 0;
  const saldo50min = user.saldo_50_min || 0;
  const saldo80min = user.saldo_80_min || 0;
  const totalClases = saldo25min + saldo50min + saldo80min;

  return (
    <div className="min-h-[78vh] bg-[#F8C169] py-8 px-4">
      <div className="flex justify-center mt-20  min-h-[calc(20vh-4rem)]">
        <div className="bg-white p-6 rounded-lg shadow-md w-full max-w-md">
          <h2 className="text-2xl font-bold text-blue-600 mb-4 text-center">
            My profile
          </h2>

          <div className="text-left space-y-2 mt-6">
            <p className="text-gray-700">
              <strong>User:</strong> {user.username}
            </p>
            <p className="text-gray-700">
              <strong>Email:</strong> {user.email}
            </p>
            <p className="text-gray-700">
              <strong>Rol:</strong> {user.role_name}
            </p>
            <p className="text-gray-700">
              <strong>Country:</strong> {user.country_name}
            </p>
            
            {/* Sección de saldo de clases */}
            <div className="mt-10 p-3 bg-blue-50 rounded border border-blue-200">
              <h3 className="font-semibold text-blue-800 mb-2">Saldo de Clases</h3>
              <div className="space-y-1">
                <p className="text-gray-700">
                  <strong>Clases de 25min:</strong>{" "}
                  <span className={`font-semibold ${saldo25min > 0 ? 'text-green-600' : 'text-red-600'}`}>
                    {saldo25min}
                  </span>
                </p>
                <p className="text-gray-700">
                  <strong>Clases de 50min:</strong>{" "}
                  <span className={`font-semibold ${saldo50min > 0 ? 'text-green-600' : 'text-red-600'}`}>
                    {saldo50min}
                  </span>
                </p>
                <p className="text-gray-700">
                  <strong>Clases de 80min:</strong>{" "}
                  <span className={`font-semibold ${saldo80min > 0 ? 'text-green-600' : 'text-red-600'}`}>
                    {saldo80min}
                  </span>
                </p>
                <p className="text-gray-700 mt-2 pt-2 border-t border-blue-200">
                  <strong>Total Clases:</strong>{" "}
                  <span className="text-blue-600 font-semibold text-lg">{totalClases}</span>
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}