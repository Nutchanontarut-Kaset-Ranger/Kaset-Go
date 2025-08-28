import {useEffect, useState} from "react";
import {useNavigate} from "react-router-dom";
import {useApp} from "../context/AppContext.jsx";
import useParticleEffect from '../components/ParticleButtonEffect.js';
import {motion} from 'framer-motion';
import logoHero from '../assets/1000050318.webp';
import Card from "../components/Card.jsx";
import coverIntro from "../assets/view-green-forest-trees-with-co2.jpg";
import coverHowto from "../assets/5274051.jpg";
import coverMarket from "../assets/2359427.jpg";

export default function LandingPage() {
    const [reveal, setReveal] = useState(false);
    const [typedText, setTypedText] = useState("");
    useParticleEffect();
    useEffect(() => {
        const t = setTimeout(() => setReveal(true), 40);
        return () => clearTimeout(t);
    }, []);

    // Ensure top-of-page on first paint and disable automatic scroll restoration
    useEffect(() => {
        if (typeof window !== 'undefined' && 'scrollRestoration' in window.history) {
            window.history.scrollRestoration = 'manual';
        }
        window.scrollTo({top: 0, left: 0, behavior: 'auto'});
    }, []);

    useEffect(() => {
        if (!reveal) return;
        const first = 'กับพวกเรา';
        const second = 'ให้เป็นศูนย์';

        const segment = (typeof Intl !== 'undefined' && Intl.Segmenter)
            ? (t) => [...new Intl.Segmenter('th', {granularity: 'grapheme'}).segment(t)].map(s => s.segment)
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
    const {user} = useApp();
    const articles = [
        {
            id: 'intro',
            title: 'คาร์บอนเครดิตคืออะไร?',
            excerpt: 'สรุปความหมาย หลักการ และประโยชน์ต่อเกษตรกรและผู้ซื้อเครดิตแบบอ่านง่าย',
            cover: coverIntro,
            link: '#'
        },
        {
            id: 'howto',
            title: 'เริ่มต้นอย่างไร: ขั้นตอนการเข้าร่วม',
            excerpt: 'ทำความเข้าใจขั้นตอนตั้งแต่สมัคร แปลงข้อมูล ไปจนถึงการสร้างเครดิต',
            cover: coverHowto,
            link: '#'
        },
        {
            id: 'market',
            title: 'ตลาดคาร์บอนเครดิตทำงานอย่างไร',
            excerpt: 'ดูแนวโน้มราคา กลไกอุปสงค์-อุปทาน และตัวอย่างการซื้อขายในระบบ',
            cover: coverMarket,
            link: '#'
        }
    ];
    return (
        <motion.section
            className="relative w-full min-h-[100dvh] flex flex-col items-center px-4 pb-0 bg-white overflow-x-hidden"
            initial={{opacity: 0, y: 30}}
            animate={{opacity: 1, y: 0}}
            exit={{opacity: 0, y: -30}}
            transition={{duration: 0.45, ease: 'easeInOut'}}
        >
            <div className="w-full min-h-screen flex flex-col items-center justify-start pt-24 text-center gap-6">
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
                    onClick={() => user ? nav(`/${user.role}-dashboard`) : nav("/register")}
                    className={`btn magnetic transition-all duration-700 ease-out will-change-transform delay-200 px-1 py-1 text-sm
                  ${reveal ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-3'}`}
                >
                    <span>เริ่มต้นใช้งาน</span>
                    <div className="particles-field" id="particleField"></div>
                </button>
            </div>

            {/* Simple workflow for new users */}
            <section id="workflow" className="w-full max-w-6xl mx-auto mt-6 mb-16 px-2 sm:px-0 text-left">
                <Card className="p-6">
                    <div className="mb-6">
                        <h2 className="text-2xl sm:text-3xl font-extrabold">เริ่มใช้งานง่าย ๆ ใน 4 ขั้นตอน</h2>
                        <p className="mt-1 text-charcoal/70">อธิบายแบบสั้น กระชับ เหมาะสำหรับผู้ใช้ใหม่ทุกวัย</p>
                    </div>

                    <ol className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {/* Step 1 */}
                        <li className="rounded-2xl border bg-white p-4 flex gap-3">
                            <div
                                className="flex-shrink-0 h-10 w-10 rounded-full bg-mint text-white grid place-items-center text-lg font-bold">1
                            </div>
                            <div>
                                <div className="font-semibold">สมัครและเข้าสู่ระบบ</div>
                                <p className="text-sm text-charcoal/70 mt-1">กรอกเบอร์โทรและยืนยันรหัส OTP
                                    จากนั้นเติมข้อมูลพื้นฐานให้เรียบร้อย</p>
                            </div>
                        </li>

                        {/* Step 2 */}
                        <li className="rounded-2xl border bg-white p-4 flex gap-3">
                            <div
                                className="flex-shrink-0 h-10 w-10 rounded-full bg-mint text-white grid place-items-center text-lg font-bold">2
                            </div>
                            <div>
                                <div className="font-semibold">โพสต์แปลง / เสนอราคา</div>
                                <p className="text-sm text-charcoal/70 mt-1">เกษตรกรโพสต์ข้อมูลแปลงและงานที่ต้องการ
                                    ผู้รับซื้อเข้ามาเสนอราคาได้ทันที</p>
                            </div>
                        </li>

                        {/* Step 3 */}
                        <li className="rounded-2xl border bg-white p-4 flex gap-3">
                            <div
                                className="flex-shrink-0 h-10 w-10 rounded-full bg-mint text-white grid place-items-center text-lg font-bold">3
                            </div>
                            <div>
                                <div className="font-semibold">ยืนยันตัวตนและตกลงงาน</div>
                                <p className="text-sm text-charcoal/70 mt-1">อัปโหลดข้อมูลยืนยันตัวตนเพื่อความปลอดภัย
                                    แล้วกดยืนยันข้อเสนอที่ตกลงกัน</p>
                            </div>
                        </li>

                        {/* Step 4 */}
                        <li className="rounded-2xl border bg-white p-4 flex gap-3">
                            <div
                                className="flex-shrink-0 h-10 w-10 rounded-full bg-mint text-white grid place-items-center text-lg font-bold">4
                            </div>
                            <div>
                                <div className="font-semibold">เริ่มงาน เสร็จงาน รับรายได้/เครดิต</div>
                                <p className="text-sm text-charcoal/70 mt-1">ทำงานตามที่นัดหมาย
                                    เสร็จงานแล้วระบบจะบันทึกรายได้ และคาร์บอนเครดิต (ถ้ามี)</p>
                            </div>
                        </li>
                    </ol>

                    {/* CTA row */}
                    <div className="mt-6 flex flex-wrap items-center gap-3">
                        <button
                            onClick={() => nav('/register')}
                            className="px-4 py-2 rounded-xl bg-mint text-white hover:opacity-95"
                        >สมัครใช้งานตอนนี้
                        </button>
                    </div>
                </Card>
            </section>

            {/* Carbon knowledge & news section */}
            <section id="learn-carbon" className="w-full max-w-6xl mx-auto mt-8 mb-28 px-2 sm:px-0 text-left">
                <Card className="p-6">
                    <div className="mb-6">
                        <h2 className="text-2xl sm:text-3xl font-extrabold">ทำความรู้จักคาร์บอนเครดิต</h2>
                        <p className="mt-1 text-charcoal/70">ข่าวสาร บทความ
                            และสรุปความรู้สำหรับผู้เริ่มต้นและผู้สนใจ</p>
                    </div>

                    {/* feature bullets */}
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
                        <div className="rounded-2xl border bg-white/80 p-4">
                            <div className="text-mint font-semibold mb-1">เข้าใจง่าย</div>
                            <div className="text-sm text-charcoal/70">อธิบายด้วยภาษาง่าย ๆ พร้อมตัวอย่างจริงในแพลตฟอร์ม
                                Kaset-Go
                            </div>
                        </div>
                        <div className="rounded-2xl border bg-white/80 p-4">
                            <div className="text-mint font-semibold mb-1">อัปเดตสม่ำเสมอ</div>
                            <div className="text-sm text-charcoal/70">ติดตามแนวโน้มตลาด ข่าว และกติกาที่เกี่ยวข้อง</div>
                        </div>
                        <div className="rounded-2xl border bg-white/80 p-4">
                            <div className="text-mint font-semibold mb-1">ต่อยอดได้จริง</div>
                            <div className="text-sm text-charcoal/70">เชื่อมโยงไปยังตลาดกลางชีวมวล และคู่มือปฏิบัติ
                            </div>
                        </div>
                    </div>

                    {/* articles grid */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                        {articles.map(a => (
                            <article key={a.id}
                                     className="group overflow-hidden rounded-2xl bg-white/90 backdrop-blur-sm ring-1 ring-black/5 hover:ring-black/10 shadow-sm hover:shadow-md transition-all duration-300 will-change-transform hover:-translate-y-0.5">
                                <div className="relative h-44">
                                    <img src={a.cover} alt=""
                                         className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"/>
                                    <div
                                        className="absolute inset-0 bg-gradient-to-t from-black/30 via-black/10 to-transparent opacity-30 group-hover:opacity-80 transition-opacity duration-300"/>
                                </div>
                                <div className="p-4">
                                    <div className="text-[11px] uppercase tracking-wide text-mint/80">คาร์บอนเครดิต
                                    </div>
                                    <h3 className="mt-1 text-base md:text-lg font-semibold leading-snug tracking-tight">{a.title}</h3>
                                    <p className="mt-1 text-sm text-charcoal/75 line-clamp-2">{a.excerpt}</p>
                                    <div className="mt-3 flex items-center justify-between text-sm">
                                        <a href={a.link}
                                           className="text-avocado hover:opacity-80 transition-opacity">อ่านต่อ</a>
                                    </div>
                                </div>
                            </article>
                        ))}
                    </div>
                </Card>
            </section>

            {/* Full-bleed gradient + footer (cancel section padding) */}
            <div className="mt-auto w-screen self-center">
                <div className="w-full h-32 shrink-0 bg-gradient-to-t from-[#F7DDAD] to-transparent"/>

                <footer className="w-full shrink-0 bg-[#30474F] text-white">
                    <div className="w-full px-0 py-8 grid grid-cols-1 sm:grid-cols-3 gap-6 items-center">
                        {/* Brand */}
                        <div className="flex items-center gap-3">
                            <img src={logoHero} alt="Kaset-Go" className="h-10 w-10 rounded-full object-cover"/>
                            <div>
                                <div className="font-semibold tracking-wide">Kaset-Go</div>
                                <div className="text-xs text-white/70">by Kaset-Rangers</div>
                            </div>
                        </div>

                        {/* (Quick links removed as requested) */}

                        {/* Socials */}
                        <div className="flex items-center gap-4 justify-start sm:justify-end">
                            <a
                                href="https://www.facebook.com/profile.php?id=61579298563866"
                                target="_blank"
                                rel="noopener noreferrer"
                                aria-label="Facebook"
                                className="p-2 rounded-full bg-white/10 hover:bg-white/20 transition"
                                title="Facebook"
                            >
                                <svg width="20" height="20" viewBox="0 0 24 24" fill="none"
                                     xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
                                    <path
                                        d="M22 12.06C22 6.51 17.52 2 12 2S2 6.51 2 12.06C2 17.06 5.66 21.2 10.44 22v-7.01H7.9v-2.93h2.54V9.41c0-2.5 1.49-3.89 3.77-3.89 1.09 0 2.24.2 2.24.2v2.47h-1.26c-1.24 0-1.63.78-1.63 1.58v1.9h2.78l-.44 2.93h-2.34V22C18.34 21.2 22 17.06 22 12.06Z"
                                        fill="currentColor"/>
                                </svg>
                            </a>
                            <a
                                href="https://www.instagram.com/kaetr.marketing?igsh=MXRybG16Y2s2bHpxbw=="
                                target="_blank"
                                rel="noopener noreferrer"
                                aria-label="Instagram"
                                className="p-2 rounded-full bg-white/10 hover:bg-white/20 transition"
                                title="Instagram"
                            >
                                <svg width="20" height="20" viewBox="0 0 24 24" fill="none"
                                     xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
                                    <path
                                        d="M7 2h10a5 5 0 0 1 5 5v10a5 5 0 0 1-5 5H7a5 5 0 0 1-5-5V7a5 5 0 0 1 5-5Zm0 2a3 3 0 0 0-3 3v10a3 3 0 0 0 3 3h10a3 3 0 0 0 3-3V7a3 3 0 0 0-3-3H7Zm5 3a5 5 0 1 1 0 10 5 5 0 0 1 0-10Zm0 2.2A2.8 2.8 0 1 0 12 15.8 2.8 2.8 0 0 0 12 9.2Zm5.25-.95a1.05 1.05 0 1 1 0 2.1 1.05 1.05 0 0 1 0-2.1Z"
                                        fill="currentColor"/>
                                </svg>
                            </a>
                        </div>
                    </div>

                    <div className="border-t border-white/10">
                        <div
                            className="w-full px-0 py-4 text-xs text-white/70 flex flex-col sm:flex-row items-center justify-between gap-2">
                            <span>© {new Date().getFullYear()} Kaset-Go. สงวนลิขสิทธิ์.</span>
                            <div className="flex gap-3">
                                <a href="#" className="hover:text-white/90">นโยบายความเป็นส่วนตัว</a>
                                <a href="#" className="hover:text-white/90">ข้อกำหนดการใช้งาน</a>
                                <a href="#" className="hover:text-white/90">ติดต่อทีมงาน</a>
                            </div>
                        </div>
                    </div>
                </footer>
            </div>
        </motion.section>
    );
}