import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";

function HomePage() {
  const [isEnglish, setIsEnglish] = useState(true);
  const [currentImage, setCurrentImage] = useState(0);
  const navigate = useNavigate();

  // 🟦 Detectar si el usuario está logueado
  const isLoggedIn = localStorage.getItem("isLoggedIn") === "true";

  // 🖼️ Image list for carousel
  const images = [
    "/data/imgs/profePerfil.jpg",
    "/data/imgs/review1.png",
    "/data/imgs/review2.png",
    "/data/imgs/review3.png",
  ];

  // ⏱️ Change image every 3 seconds
  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentImage((prev) => (prev + 1) % images.length);
    }, 3000);
    return () => clearInterval(interval);
  }, []);

  // 🔐 Redirección protegida para Book Class
  const handleBookClass = () => {
    if (!isLoggedIn) {
      navigate("/login");
    } else {
      navigate("/calendar");
    }
  };

  return (
    <div className="w-full min-h-[85vh] bg-[#F8C169] flex justify-center items-center px-6 md:px-20 py-12">
      {/* 🧱 MAIN CONTAINER */}
      <div className="bg-white rounded-3xl shadow-xl flex flex-col md:flex-row items-center justify-between p-8 md:p-12 max-w-6xl w-full">
        
        {/* 📝 LEFT SECTION */}
        <div className="flex-1 md:pr-10 text-gray-800">
          <div className="flex items-center justify-between mb-4">
            <h1 className="text-4xl md:text-5xl font-extrabold leading-tight">
              {isEnglish ? "Learn Spanish with Manel" : "Aprende español con Manel"}
            </h1>
          </div>

          <p className="text-lg text-gray-700 mb-6 leading-relaxed">
            {isEnglish ? (
              <>
                I'm a <span className="font-bold">Spanish teacher</span> with over 
                <span className="font-bold"> two years of experience</span> teaching both 
                in language schools and online.  
                I hold a <span className="font-bold">C1 level of English</span>, allowing me to offer dynamic, personalized lessons 
                adapted to international students.
              </>
            ) : (
              <>
                Soy un <span className="font-bold">profesor de español</span> con más de 
                <span className="font-bold"> dos años de experiencia</span> enseñando tanto 
                en academias como online.  
                Tengo un nivel de inglés <span className="font-semibold">C2</span>, lo que me permite ofrecer clases dinámicas, personalizadas y adaptadas a estudiantes internacionales.
              </>
            )}
            
            {/* 🔄 Translate link */}
            <p
              onClick={() => setIsEnglish(!isEnglish)}
              className="text-blue-400 mt-3 cursor-pointer hover:text-blue-600 transition-colors duration-300"
            >
              {isEnglish ? "traducir a Español" : "translate to English"}
            </p>
          </p>

          {/* 🔹 Quick facts */}
          <div className="flex flex-wrap gap-8 mb-6">
            <div>
              <p className="text-2xl font-bold text-yellow-600">+2</p>
              <p className="text-sm font-bold">
                {isEnglish ? "Years of experience" : "Años de experiencia"}
              </p>
            </div>
            <div>
              <p className="text-2xl font-bold text-yellow-600">C1</p>
              <p className="text-sm font-bold">
                {isEnglish ? "English level" : "Nivel de inglés"}
              </p>
            </div>
            <div>
              <p className="text-2xl font-bold text-yellow-600">100%</p>
              <p className="text-sm font-bold">
                {isEnglish ? "Personalized lessons" : "Clases personalizadas"}
              </p>
            </div>
          </div>

          {/* 🔘 CTA Button - ahora redirige solo si está logueado */}
          <div className="flex items-center gap-4">
            <button
              onClick={handleBookClass}
              className="px-6 py-3 bg-blue-500 hover:bg-blue-600 text-white font-semibold rounded-xl 
                       transition-all duration-300 ease-in-out
                       hover:scale-105 hover:shadow-lg
                       active:scale-95"
            >
              {isEnglish ? "Book your class" : "Reserva tu clase"}
            </button>

            <p className="font-semibold text-sm">
              {isEnglish ? "From €12/h 🎯" : "Desde 12 €/h 🎯"}
            </p>
          </div>
        </div>

        {/* 🎨 RIGHT SECTION — AUTOMATIC CAROUSEL */}
        <div className="flex-1 flex justify-center mt-10 md:mt-0 relative">
          <div className="rounded-2xl p-4 overflow-hidden w-[300px] h-[350px] cursor-pointer flex items-center justify-center 
            transform transition-transform duration-500 hover:scale-125">

            {images.map((img, index) => (
              <img
                key={index}
                src={img}
                alt={`image-${index}`}
                className={`absolute rounded-2xl transition-opacity duration-1000 ease-in-out
                  ${index === currentImage ? "opacity-100" : "opacity-0"}
                object-contain w-full h-full`}
              />
            ))}

          </div>
        </div>
      </div>
    </div>
  );
}

export default HomePage;
