import React, { useState, useEffect, useRef } from "react";
import { useForm } from "react-hook-form";
import { useNavigate } from "react-router-dom";
import ExerciseInfo from "../../pages/ExerciseInfo";

function LS_1({ data, level, section, part, modelName, video, explanation, enunciado }) {
  const navigate = useNavigate();

  const [showResults, setShowResults] = useState(false);
  const [showCorrectAnswers, setShowCorrectAnswers] = useState(false);
  const [showExplanation, setShowExplanation] = useState(false);
  const [score, setScore] = useState(0);
  const [bestScore, setBestScore] = useState(null);

  const { register, handleSubmit, getValues, setValue, reset, watch } = useForm();

  const audioRef = useRef(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);

  // --- Audio logic ---
  useEffect(() => {
    if (!audioRef.current) return;

    const audio = audioRef.current;
    const handleLoaded = () => setDuration(audio.duration);
    const handleTime = () => {
      setCurrentTime(audio.currentTime);
      setProgress((audio.currentTime / audio.duration) * 100);
    };
    audio.addEventListener("loadedmetadata", handleLoaded);
    audio.addEventListener("timeupdate", handleTime);
    audio.addEventListener("ended", () => setIsPlaying(false));

    return () => {
      audio.removeEventListener("loadedmetadata", handleLoaded);
      audio.removeEventListener("timeupdate", handleTime);
      audio.removeEventListener("ended", () => setIsPlaying(false));
    };
  }, [data]);

  const togglePlay = () => {
    if (!audioRef.current) return;
    if (isPlaying) audioRef.current.pause();
    else audioRef.current.play();
    setIsPlaying(!isPlaying);
  };

  const handleSeek = (e) => {
    if (!audioRef.current) return;
    const width = e.target.clientWidth;
    const clickX = e.nativeEvent.offsetX;
    audioRef.current.currentTime = (clickX / width) * audioRef.current.duration;
  };

  const formatTime = (time) => {
    const minutes = Math.floor(time / 60);
    const seconds = Math.floor(time % 60).toString().padStart(2, "0");
    return `${minutes}:${seconds}`;
  };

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

  if (!data) return <p className="text-center">Loading audio and questions...</p>;

  const onSubmit = () => {
    setShowResults(true);
    setShowExplanation(true);
    const newScore = data.questions.reduce((acc, q) => {
      const userAnswer = getValues(q.id.toString());
      return userAnswer === q.answer ? acc + 1 : acc;
    }, 0);
    setScore(newScore);
    saveScore(newScore);
  };

  const saveScore = (newScore) => {
    const token = localStorage.getItem("token");
    if (!token) return;

    fetch("https://manelgram112.pythonanywhere.com/api/testresults/", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Token ${token}`,
      },
      body: JSON.stringify({
        level,
        section,
        part,
        model_name: modelName,
        score: newScore,
      }),
    })
      .then(async (res) => {
        if (!res.ok) throw new Error(await res.text());
        fetchBestScore();
      })
      .catch(console.error);
  };

  const showAnswers = () => {
    data.questions.forEach((q) => setValue(q.id.toString(), q.answer));
    setShowCorrectAnswers(true);
    setShowResults(true);
    setShowExplanation(true);
  };

  const resetTest = () => {
    reset();
    setShowResults(false);
    setShowCorrectAnswers(false);
    setShowExplanation(false);
    setScore(0);
  };

  const renderExplanation = () => {
    if (!explanation || !explanation.explanation) return null;
    const text = explanation.explanation;
    const paragraphs = text.split(/\n\n/);
    return (
      <div
        className={`transition-all duration-500 overflow-hidden ${
          showExplanation ? "max-h-[1000px] opacity-100" : "max-h-0 opacity-0"
        }`}
      >
        <div className="mt-4 p-6 bg-yellow-50 border border-yellow-200 rounded-md shadow-sm space-y-3">
          <h3 className="text-lg font-semibold text-yellow-700 mb-2">Transcription</h3>
          <div className="text-sm text-gray-700">
            {paragraphs.map((paragraph, paraIndex) => {
              const parts = paragraph.split(/(".*?")/g);
              return (
                <p key={paraIndex} className="mb-3">
                  {parts.map((part, i) =>
                    part.startsWith('"') && part.endsWith('"') ? (
                      <strong key={i} className="text-gray-900">{part.slice(1, -1)}</strong>
                    ) : (
                      <span key={i}>{part}</span>
                    )
                  )}
                  {paraIndex < paragraphs.length - 1 && <br />}
                </p>
              );
            })}
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="max-w-6xl mx-auto p-6 grid grid-cols-1 md:grid-cols-3 gap-8">
      <div className="md:col-span-2 space-y-6">
        <div className="flex items-center gap-3 mb-4">
          <button
            onClick={() => navigate(-1)}
            className="flex items-center justify-center w-9 h-7 bg-blue-400 rounded-md text-white shadow-sm cursor-pointer hover:bg-blue-500 active:shadow-inner transition"
            aria-label="Volver atrás"
          >
            <span className="text-lg select-none">←</span>
          </button>
          <h2 className="text-md font-bold text-center text-justify">{data.title}</h2>
        </div>

        {enunciado && (
          <div className="bg-yellow-50 border border-yellow-200 rounded-md p-4 my-4 text-yellow-800 text-center font-medium">
            {enunciado}
          </div>
        )}

        {/* --- Custom Audio Player --- */}
        <div className="mt-4 p-4 bg-gray-900 text-white rounded-lg shadow-md flex flex-col gap-4 max-w-lg">
          <div className="flex items-center justify-center gap-4">
            <button
              onClick={togglePlay}
              className="w-14 h-14 flex items-center justify-center bg-blue-600 hover:bg-blue-700 rounded-full shadow transition"
            >
              {isPlaying ? (
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  className="h-5 w-5"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 9v6m4-6v6" />
                </svg>
              ) : (
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  className="h-5 w-5"
                  fill="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path d="M5 3v18l15-9L5 3z" />
                </svg>
              )}
            </button>
            <div
              className="flex-1 h-2 bg-gray-700 rounded cursor-pointer"
              onClick={handleSeek}
            >
              <div className="h-2 bg-blue-500 rounded" style={{ width: `${progress}%` }} />
            </div>
            <span className="text-sm font-mono">{formatTime(currentTime)} / {formatTime(duration)}</span>
          </div>
          <audio ref={audioRef} src={data.audio} className="hidden" />
        </div>

        {showResults && (
          <p className="text-lg font-medium text-center">Score: {score} / {data.questions.length}</p>
        )}

        {bestScore !== null && (
          <p className={`text-lg font-semibold text-center ${bestScore < data.questions.length / 2 ? "text-red-600" : "text-green-600"}`}>
            Best score: {bestScore} / {data.questions.length}
          </p>
        )}

        {/* --- Form --- */}
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-8">
          {data.questions.map((q) => {
            const current = watch(q.id.toString());
            return (
              <div key={q.id} className="space-y-2">
                <p className="font-semibold">{q.id}. {q.text}</p>
                <div className="grid gap-2">
                  {q.options.map((opt, idx) => {
                    const isSelected = current === opt;
                    const isAnswer = opt === q.answer;
                    let style = "p-2 border rounded-md text-left cursor-pointer transition ";
                    if (showCorrectAnswers) {
                      style += isAnswer ? "bg-green-200 border-green-600" : "border-gray-300";
                    } else if (showResults) {
                      if (isSelected && isAnswer) style += "bg-green-200 border-green-600";
                      else if (isSelected && !isAnswer) style += "bg-red-200 border-red-600";
                      else style += "border-gray-300";
                    } else {
                      style += isSelected ? "bg-blue-100 border-blue-500" : "border-gray-300";
                    }
                    return (
                      <label key={idx} className={style}>
                        <input type="radio" value={opt} {...register(q.id.toString())} className="hidden" disabled={showCorrectAnswers || showResults}/>
                        {opt}
                      </label>
                    );
                  })}
                </div>
              </div>
            );
          })}

          <div className="flex flex-wrap gap-4 justify-start mt-6">
            {!showResults && (
              <button type="submit" className="px-5 py-2 bg-blue-500 text-white font-semibold rounded-md shadow-sm hover:bg-blue-600 active:shadow-inner transition">Check Answers</button>
            )}

            {showResults && (
              <>
                {!showCorrectAnswers && (
                  <button type="button" onClick={showAnswers} className="px-5 py-2 bg-green-400 text-gray-800 font-semibold rounded-md shadow-sm border border-gray-300 hover:bg-green-500 active:shadow-inner transition">Show Answers</button>
                )}
                <button type="button" onClick={() => setShowExplanation(v => !v)} className="px-5 py-2 bg-blue-500 text-white font-semibold rounded-md shadow-sm hover:bg-blue-600 active:shadow-inner transition">{showExplanation ? "Hide Explanation" : "Show Explanation"}</button>
                <button type="button" onClick={resetTest} className="px-5 py-2 bg-white text-gray-800 font-semibold rounded-md border-[0.2px] shadow-sm hover:bg-gray-100 active:shadow-inner transition">Reset</button>
              </>
            )}
          </div>
        </form>

        {renderExplanation()}
      </div>

      <div>
        <ExerciseInfo
          timer={12}
          tips={[
            "Listen carefully to the audio.",
            "Read the questions before playing the audio.",
            "Eliminate clearly wrong options.",
            "Remember to check your answers before submitting.",
          ]}
          videoUrl={video}
        />
      </div>
    </div>
  );
}

export default LS_1;
