import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useApp } from "../context/AppContext.jsx";
import useParticleEffect from '../components/ParticleButtonEffect.js';
import { motion } from 'framer-motion';
import logoHero from '../assets/1000050318.webp';

export default function LandingPage(){
    const [reveal, setReveal] = useState(false);
    const [typedText, setTypedText] = useState("");
    useParticleEffect();
    useEffect(() => {
        const t = setTimeout(() => setReveal(true), 40);
        return () => clearTimeout(t);
    }, []);

    useEffect(() => {
      if (!reveal) return;
      const first = 'กับพวกเรา';
      const second = 'ให้เป็นศูนย์';

      const segment = (typeof Intl !== 'undefined' && Intl.Segmenter)
        ? (t) => [...new Intl.Segmenter('th', { granularity: 'grapheme' }).segment(t)].map(s => s.segment)
        : (t) => Array.from(t);

      const segFirst = segment(first);
      const segSecond = segment(second);

      let i = 0;
      let phase = 'typing1';
      let waitCounter = 0;
      setTypedText('');

      const tick = () => {
        if (phase === 'typing1') {
          if (i < segFirst.length) {
            i += 1;
            setTypedText(segFirst.slice(0, i).join(''));
          } else {
            phase = 'waitingBeforeDelete';
            waitCounter = 0;
          }
        } else if (phase === 'waitingBeforeDelete') {
          if (waitCounter < 8) { // 8 * 120ms ≈ 960ms ~ 1s
            waitCounter++;
          } else {
            phase = 'deleting1';
            i = segFirst.length;
          }
        } else if (phase === 'deleting1') {
          if (i > 0) {
            i -= 1;
            setTypedText(segFirst.slice(0, i).join(''));
          } else {
            phase = 'typing2';
            i = 0;
          }
        } else if (phase === 'typing2') {
          if (i < segSecond.length) {
            i += 1;
            setTypedText(segSecond.slice(0, i).join(''));
          } else {
            clearInterval(interval);
          }
        }
      };

      const interval = setInterval(tick, 120);
      return () => clearInterval(interval);
    }, [reveal]);

    const nav = useNavigate();
    const { user } = useApp();
    return (
        <motion.section
          className="w-full min-h-screen flex items-center justify-center px-4 bg-white"
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -30 }}
          transition={{ duration: 0.45, ease: 'easeInOut' }}
        >
            <div className="w-full flex flex-col items-center text-center gap-6">
                <div className={`flex flex-col items-center gap-2 transition-all duration-700 ease-out will-change-transform 
                ${reveal ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-3'}`}>
                    <img
                      src={logoHero}
                      alt="Kaset-Go logo"
                      className="h-80 sm:h-80 md:h-100 w-auto object-contain"
                    />
                    <div className="text-[0.5rem] sm:text-xs text-gray-600">
                      <span className="font-semibold">Kaset-Go</span>
                      <span className="ml-1 text-mint">by Kaset-Rangers</span>
                    </div>
                </div>
                <h1 className={`font-extrabold leading-tight text-4xl sm:text-5xl md:text-6xl transition-all duration-700 ease-out will-change-transform delay-100 
                ${reveal ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-3'}`}>
                    เปลี่ยนเศษสิ่งเหลือทิ้ง
                    <span className="text-mint">
                        {typedText}
                        <span className="animate-pulse">|</span>
                    </span>
                </h1>
                <button
                  onClick={()=> user ? nav(`/${user.role}-dashboard`) : nav("/register")}
                  className={`btn magnetic transition-all duration-700 ease-out will-change-transform delay-200 px-1 py-1 text-sm
                  ${reveal ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-3'}`}
                >
                  <span>เริ่มต้นใช้งาน</span>
                  <div className="particles-field" id="particleField"></div>
                </button>
            </div>
        </motion.section>
    );
}