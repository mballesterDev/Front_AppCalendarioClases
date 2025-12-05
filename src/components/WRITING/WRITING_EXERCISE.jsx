import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

function WRITING_EXERCISE({ data, level, section, part, modelName, image1, image2, image3 }) {
  const [bestScore, setBestScore] = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
    if (!level || !section || !part || !modelName) return;
    if (!data) return;
    fetchBestScore();
  }, [level, section, part, modelName, data]);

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

  const images = [image1, image2, image3].filter(Boolean);

  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-gray-100 p-8">
      <div className="absolute top-6 left-6">
        <button
          onClick={() => navigate(-1)}
          className="px-4 py-2 bg-blue-600 text-white rounded-xl shadow hover:bg-blue-700 active:scale-95 transition-all"
        >
          ← Back
        </button>
      </div>

      {images.length > 0 ? (
        images.map((imgSrc, idx) => (
          <div
            key={idx}
            className="bg-white p-4 rounded-2xl shadow-lg mb-6 flex justify-center items-center"
          >
            <img
              src={imgSrc}
              alt={`Writing Task ${idx + 1}`}
              className="max-w-[90%] max-h-[85vh] object-contain rounded-lg border border-gray-200"
              onError={() => console.error(`Error loading image ${idx + 1}:`, imgSrc)}
            />
          </div>
        ))
      ) : (
        <p className="text-gray-500">No images available</p>
      )}

      {bestScore !== null && (
        <p className="mt-4 text-base text-gray-700 font-medium italic">
          🏆 Best score: {bestScore} / 5
        </p>
      )}
    </div>
  );
}

export default WRITING_EXERCISE;
