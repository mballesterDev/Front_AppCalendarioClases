// src/components/componentsMap.js

// 🧠 Use of English
import UOE_1 from "./RUEOE/UOE_1";
import UOE_2 from "./RUEOE/UOE_2";
import UOE_3 from "./RUEOE/UOE_3";
import UOE_4 from "./RUEOE/UOE_4";
import UOE_5 from "./RUEOE/UOE_5";
import UOE_7 from "./RUEOE/UOE_7";
import UOE_8 from "./RUEOE/UOE_8";


// 🎧 Listening
import LS_1 from "./LISTENING/LS_1";
import LS_2 from "./LISTENING/LS_2";
import LS_3 from "./LISTENING/LS_3";
import LS_4 from "./LISTENING/LS_4";

// ✍️ Writing
import WRITING_EXERCISE from "./WRITING/WRITING_EXERCISE";

// 🗣️ Speaking

import SPEAKING_EXERCISE from "./SPEAKING/SPEAKING_EXERCISE";
import UOE_6 from "./RUEOE/UOE_6";




// 🧩 Mapa de componentes según la sección y parte
const componentMap = {
  reading: {
    1: UOE_1,
    5: UOE_5,
    6: UOE_6,
    7: UOE_7,
    8: UOE_8,
  },
  use_of_english: {
    2: UOE_2,
    3: UOE_3,
    4: UOE_4,
  },
  listening: {
    1: LS_1,
    2: LS_2,
    3: LS_3,
    4: LS_4,
  },
  writing: {
    1: WRITING_EXERCISE,
    
  },
  speaking: {
    1: SPEAKING_EXERCISE,
   
  },
};

export { componentMap };
