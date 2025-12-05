import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

function SPEAKING_EXERCISE({ data, level, section, part, modelName, image1, image2, image3 }) {
  const [bestScore, setBestScore] = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
    console.log("🗣️ SPEAKING_EXERCISE mounted");
    console.log("Props recibidas:", { level, section, part, modelName });
    console.log("Data completa:", data);

    if (!level || !section || !part || !modelName) return;
    if (!data) return;
    fetchBestScore();
  }, [level, section, part, modelName, data, image1, image2, image3]);

  const fetchBestScore = () => {
    const token = localStorage.getItem("token");
    if (!token) {
      setBestScore(null);
      return;
    }

    fetch(
      `https://manelgram112.pythonanywhere.com/api/testresults/best/?level=${level}&section=${section}&part=${part}`,
      {
        method: "GET",
        headers: {
          Authorization: `Token ${token}`,
        },
      }
    )
      .then((res) => {
        if (!res.ok) throw new Error("Error fetching best score");
        return res.json();
      })
      .then((results) => {
        const modelResult = results.find((r) => r.modelName === modelName);
        setBestScore(modelResult ? modelResult.best_score : null);
      })
      .catch(() => setBestScore(null));
  };

  if (!data) return <p className="text-center mt-10">...Loading</p>;

  // Creamos un array de imágenes existentes
  const images = [image1, image2, image3].filter(Boolean);

  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-gray-50 p-6">
      <div className="absolute top-4 left-4">
        <button
          onClick={() => navigate(-1)}
          className="px-3 py-1 bg-green-500 text-white rounded-md shadow hover:bg-green-600 active:shadow-inner transition"
        >
          ← Back
        </button>
      </div>

      {images.length > 0 ? (
        images.map((imgSrc, idx) => (
          <div key={idx} className="mb-4 flex flex-col items-center">
            <p className="text-xs text-gray-400 mb-1">
              Imagen {idx + 1} cargada desde: <span className="font-mono">{imgSrc}</span>
            </p>
            <img
              src={imgSrc}
              alt={`Speaking Task ${idx + 1}`}
              className="max-w-full max-h-[60vh] rounded-lg shadow-lg object-contain"
              onError={() => console.error(`❌ Error al cargar la imagen ${idx + 1}:`, imgSrc)}
            />
          </div>
        ))
      ) : (
        <p className="text-gray-500">No images available</p>
      )}

      {bestScore !== null && (
        <p className="mt-4 text-sm text-gray-600 italic">
          Best speaking score: {bestScore} / 5
        </p>
      )}
    </div>
  );
}

export default SPEAKING_EXERCISE;
