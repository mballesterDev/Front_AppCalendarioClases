import React, { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import ExerciseInfo from "../../pages/ExerciseInfo";
import { useNavigate } from "react-router-dom";

function UOE_4({ level, section, part, modelName, video, explanation }) {
  const [data, setData] = useState(null);
  const [answers, setAnswers] = useState({});
  const [showResults, setShowResults] = useState(false);
  const [showCorrectAnswers, setShowCorrectAnswers] = useState(false);
  const [showExplanations, setShowExplanations] = useState(false);
  const [score, setScore] = useState(0);
  const [bestScore, setBestScore] = useState(null);

  const { register, handleSubmit, getValues, setValue, reset } = useForm();
  const navigate = useNavigate();

  // Fetch exercise data
  useEffect(() => {
    if (!level || !section || !part || !modelName) return;

    fetch(
      `https://manelgram112.pythonanywhere.com/api/exercises/?level=${level}&section=${section}&part=${part}&model_name=${modelName}`
    )
      .then((res) => res.json())
      .then((data) => {
        if (data.length > 0) {
          setData(data[0].content);
          reset();
          setAnswers({});
          setShowResults(false);
          setShowCorrectAnswers(false);
          setShowExplanations(false);
          setScore(0);
          fetchBestScore(); // Fetch best score
        }
      })
      .catch(console.error);
  }, [level, section, part, modelName, reset]);

  // Fetch best score from backend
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
        headers: { Authorization: `Token ${token}` },
      }
    )
      .then((res) => res.json())
      .then((results) => {
        const modelResult = results.find((r) => r.modelName === modelName);
        setBestScore(modelResult ? modelResult.best_score : null);
      })
      .catch(() => setBestScore(null));
  };

  if (!data) return <p className="text-center">Loading test...</p>;

  const total = data.gaps.length * 2;

  const handleChange = (e, id) => {
    const value = e.target.value;
    setAnswers((prev) => ({ ...prev, [id]: value })); // actualiza estado local
    setValue(id, value); // actualiza react-hook-form
    setShowCorrectAnswers(false);
  };

  const onSubmit = () => {
    let newScore = 0;
    data.gaps.forEach((gap) => {
      const userAnswer = getValues(gap.id)?.trim().toLowerCase() || "";
      if (gap.answers.some((ans) => ans.toLowerCase() === userAnswer)) {
        newScore += 2;
      }
    });
    setScore(newScore);
    setShowResults(true);
    setShowExplanations(true);

    // Send score to backend
    const token = localStorage.getItem("token");
    if (!token) return;

    fetch("https://manelgram112.pythonanywhere.com/api/testresults/", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Token ${token}` },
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
    data.gaps.forEach((gap) => setValue(gap.id, gap.answers[0]));
    setAnswers(
      data.gaps.reduce((acc, gap) => ({ ...acc, [gap.id]: gap.answers[0] }), {})
    );
    setShowCorrectAnswers(true);
    setShowResults(true);
    setShowExplanations(true);
  };

  const resetTest = () => {
    reset();
    setAnswers({});
    setShowResults(false);
    setShowCorrectAnswers(false);
    setShowExplanations(false);
    setScore(0);
  };

  const renderGaps = () =>
    data.gaps.map((gap, index) => {
      const userAnswer = answers[gap.id] || "";
      const isCorrect = gap.answers.some(
        (ans) => ans.toLowerCase() === userAnswer.trim().toLowerCase()
      );

      return (
        <div key={gap.id} className="mt-4">
          <div className="flex items-start gap-2">
            <div className="w-[5%] font-bold text-gray-700">{index + 1})</div>
            <div className="flex-1">
              <p className="mb-1 whitespace-pre-line">
                {gap.question.split("\n").map((line, i) => (
                  <span
                    key={i}
                    className={
                      line.trim().toUpperCase() === gap.keyword.toUpperCase()
                        ? "block font-semibold text-purple-700 mb-1 uppercase"
                        : "block"
                    }
                  >
                    {line}
                  </span>
                ))}
              </p>

              <input
                type="text"
                {...register(gap.id)}
                placeholder="Write your answer"
                value={userAnswer}
                onChange={(e) => handleChange(e, gap.id)}
                className={`w-full px-3 py-2 rounded-md border ${
                  showCorrectAnswers
                    ? "border-green-600 bg-green-200"
                    : showResults
                    ? isCorrect
                      ? "border-green-600 bg-green-200"
                      : "border-red-500 bg-red-100"
                    : "border-gray-300 bg-white"
                }`}
              />
            </div>
          </div>
        </div>
      );
    });

  const renderExplanations = () => {
    if (!explanation) return null;
    return (
      <div
        className={`transition-all duration-500 overflow-hidden ${
          showExplanations ? "max-h-[1000px] opacity-100" : "max-h-0 opacity-0"
        }`}
      >
        <div className="mt-4 p-6 bg-yellow-50 border border-yellow-200 rounded-md shadow-sm space-y-3">
          <h3 className="text-lg font-semibold text-yellow-700 mb-2">Explanations</h3>
          {Object.entries(explanation).map(([word, text]) => (
            <p key={word} className="text-sm text-gray-700">
              <strong className="text-gray-900">{word}</strong> – {text}
            </p>
          ))}
        </div>
      </div>
    );
  };

  const tips = [
    "Read the sentence carefully before writing.",
    "Check verb forms and grammar.",
    "Look for collocations or fixed expressions.",
    "Spell words correctly.",
    "Use only 3-6 words per gap.",
  ];

  return (
    <div className="max-w-6xl mx-auto p-6 grid grid-cols-1 md:grid-cols-3 gap-8">
      {/* Left: exercise + inputs */}
      <div className="md:col-span-2 space-y-6">
        <div className="flex items-center gap-3">
          <button
            onClick={() => navigate(-1)}
            className="flex items-center justify-center w-9 h-7 bg-blue-400 rounded-md text-white shadow-sm hover:bg-blue-500 active:shadow-inner transition"
          >
            <span className="text-lg">←</span>
          </button>
          <h1 className="text-2xl font-semibold">{data.title}</h1>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          {renderGaps()}

          <div className="mt-6 flex flex-wrap justify-start gap-4">
            {!showResults && (
              <button
                type="submit"
                className="px-5 py-2 bg-blue-500 text-white rounded-md font-semibold shadow-sm hover:bg-blue-600 transition"
              >
                Check answers
              </button>
            )}

            {showResults && (
              <>
                <p className="text-lg font-semibold">
                  Score: {score} / {total}
                </p>
                {bestScore !== null && (
                  <p
                    className={`text-lg font-semibold ${
                      bestScore < total / 2 ? "text-red-600" : "text-green-600"
                    }`}
                  >
                    Best score: {bestScore} / {total}
                  </p>
                )}

                {!showCorrectAnswers && (
                  <button
                    type="button"
                    onClick={showAnswers}
                    className="px-5 py-2 bg-green-400 text-gray-800 rounded-md font-semibold shadow-sm hover:bg-green-500 transition"
                  >
                    Show Answers
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => setShowExplanations((prev) => !prev)}
                  className="px-5 py-2 bg-blue-500 text-white rounded-md font-semibold shadow-sm hover:bg-blue-600 transition"
                >
                  {showExplanations ? "Hide Explanations" : "Show Explanations"}
                </button>
                <button
                  type="button"
                  onClick={resetTest}
                  className="px-5 py-2 bg-white text-gray-800 rounded-md font-semibold border shadow-sm hover:bg-gray-100 transition"
                >
                  Reset
                </button>
              </>
            )}
          </div>
        </form>

        {renderExplanations()}
      </div>

      {/* Right: ExerciseInfo */}
      <div>
        <ExerciseInfo timer={8} tips={tips} videoUrl={video} />
      </div>
    </div>
  );
}

export default UOE_4;
