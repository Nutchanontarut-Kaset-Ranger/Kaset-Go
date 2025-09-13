// kasetgo – LandingPage.jsx
import {useEffect, useState, useMemo} from "react";
import {useNavigate, Link} from "react-router-dom";
import {useApp} from "../context/AppContext.jsx";
import useParticleEffect from '../components/ParticleButtonEffect.js';
import {motion} from 'framer-motion';
import logoHero from '../assets/1000050318.webp';
import Card from "../components/Card.jsx";
import coverIntro from "../assets/view-green-forest-trees-with-co2.jpg";
import coverHowto from "../assets/5274051.jpg";
import coverMarket from "../assets/2359427.jpg";

export default function LandingPage() {
    // -----------------------
    // STATE & EFFECTS (typing animation preserved)
    // -----------------------
    const [reveal, setReveal] = useState(false);
    const [typedText, setTypedText] = useState("");
    useParticleEffect();

    useEffect(() => {
        const t = setTimeout(() => setReveal(true), 40);
        return () => clearTimeout(t);
    }, []);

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
                if (waitCounter < 8) {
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

    // Articles (restored)
    const articles = useMemo(() => ([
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
    ]), []);

    // Motion variants
    const fadeUp = {
        hidden: {opacity: 0, y: 24},
        show: {opacity: 1, y: 0, transition: {duration: 0.5, ease: 'easeOut'}}
    };

    return (
        <motion.main
            className="relative w-full min-h-[100dvh] bg-white text-charcoal overflow-x-hidden"
            initial={{opacity: 0}}
            animate={{opacity: 1}}
            role="main"
        >
            {/* Background: soft gradients + subtle grid */}
            <div aria-hidden="true" className="pointer-events-none absolute inset-0">
                <div className="absolute -top-24 -right-24 h-96 w-96 rounded-full blur-3xl bg-mint/20" />
                <div className="absolute top-1/3 -left-24 h-96 w-96 rounded-full blur-3xl bg-avocado/10" />
                <div className="absolute inset-0 bg-[radial-gradient(transparent_1px,rgba(0,0,0,0.02)_1px)] [background-size:18px_18px]" />
            </div>

            {/* HERO — simplified only (logo biggest, centered, minimal text) */}
            <section className="relative overflow-hidden">
                <div className="mx-auto max-w-7xl px-4 pt-10 pb-20 sm:pt-16 sm:pb-24 grid place-items-center">
                    {/* widened on desktop so headline + typing stay on one line */}
                    <motion.div
                        variants={fadeUp}
                        initial="hidden"
                        animate="show"
                        className="w-full max-w-3xl md:max-w-5xl lg:max-w-6xl text-center"
                    >
                        {/* logo — NO circle: square edges, no ring/outline/shadow halo */}
                        <div className="mt-4 mb-1 flex justify-center">
                            <img
                                src={logoHero}
                                alt="Kaset-Go โลโก้"
                                className="w-[clamp(10rem,22vw,24rem)] h-auto rounded-none object-contain shadow-none"
                            />
                        </div>

                        {/* headline + typing IN THE SAME LINE on desktop */}
                        <h1
                            className={`mt-0 font-extrabold tracking-tight leading-tight text-4xl sm:text-5xl md:text-6xl transition-all duration-700
                ${reveal ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-3'} md:whitespace-nowrap`}
                        >
                            <span>เปลี่ยนเศษสิ่งเหลือทิ้ง</span>
                            <span className="text-mint"> {typedText}</span>
                            <span className="animate-pulse">|</span>
                        </h1>

                        {/* short subheadline */}
                        <p className="mt-4 text-base sm:text-lg text-charcoal/75">
                            The digital platform for farm-to-market sustainability.
                        </p>

                        {/* CTAs */}
                        <div className="mt-6 flex flex-col sm:flex-row gap-3 justify-center">
                            <button
                                onClick={() => user ? nav(`/${user.role}-dashboard`) : nav("/register")}
                                className={`btn magnetic relative px-5 py-2 text-sm rounded-xl bg-mint text-white hover:opacity-95 transition-all 
                  ${reveal ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-2'}`}
                                aria-label="เริ่มต้นใช้งาน"
                            >
                                <span>เริ่มต้นใช้งาน</span>
                                <div className="particles-field absolute inset-0 pointer-events-none" id="particleField"></div>
                            </button>
                            <button
                                onClick={() => document.getElementById('workflow')?.scrollIntoView({behavior: 'smooth'})}
                                className="px-5 py-2 text-sm rounded-xl border border-black/10 bg-white hover:bg-black/5 transition"
                            >
                                ดูวิธีทำงาน
                            </button>
                        </div>
                    </motion.div>
                </div>
            </section>

            {/* WORKFLOW — NEW (screenshot style) */}
            <section id="workflow" className="mx-auto max-w-7xl px-4 py-8 sm:py-12">
                <Card className="p-6 sm:p-10">
                    {/* Eyebrow + big headline like the screenshot */}
                    <div className="mb-8 sm:mb-10">
                        <div className="text-slate-500 font-medium">ทำไมถึงต้องใช้ Kaset-Go? </div>
                        <br/>
                        <h2 className="mt-1 text-[1.75rem] sm:text-4xl md:text-5xl font-extrabold leading-tight tracking-tight text-mint">
                            เริ่มต้นใช้งานง่ายๆใน 4 ขั้นตอน
                        </h2>
                    </div>

                    {/* Four feature rows with circular icons */}
                    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-8">
                        {/* 1 */}
                        <div className="flex items-start gap-4">
                            <div className="flex h-14 w-14 flex-shrink-0 items-center justify-center rounded-full bg-blue-50 ring-1 ring-blue-100 text-mint">
                                {/* user icon */}
                                <svg width="26" height="26" viewBox="0 0 24 24" fill="none">
                                    <path d="M12 12a4 4 0 1 0-4-4 4 4 0 0 0 4 4Zm0 2c-4 0-7 2-7 4v1h14v-1c0-2-3-4-7-4Z" fill="currentColor"/>
                                </svg>
                            </div>
                            <div>
                                <h3 className="text-lg font-semibold text-slate-900">สมัครสมาชิก / เข้าสู่ระบบ</h3>
                                <p className="mt-1 text-sm leading-6 text-slate-600">
                                    ยืนยันเบอร์ด้วย OTP แล้วตั้งค่าข้อมูลพื้นฐานให้พร้อมใช้งาน
                                </p>
                            </div>
                        </div>

                        {/* 2 */}
                        <div className="flex items-start gap-4">
                            <div className="flex h-14 w-14 flex-shrink-0 items-center justify-center rounded-full bg-blue-50 ring-1 ring-blue-100 text-mint">
                                {/* pin/doc */}
                                <svg width="26" height="26" viewBox="0 0 24 24" fill="none">
                                    <path d="M8 3h6l4 4v12a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Z" stroke="currentColor" strokeWidth="1.6"/>
                                    <path d="M9 13h6M9 9h6" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round"/>
                                </svg>
                            </div>
                            <div>
                                <h3 className="text-lg font-semibold text-slate-900">โพสต์แปลง หรือ ค้นหา/เสนอราคา</h3>
                                <p className="mt-1 text-sm leading-6 text-slate-600">
                                    เพิ่มรายละเอียดแปลงหรือค้นหาโอกาส แล้วส่ง/รับข้อเสนอได้ทันที
                                </p>
                            </div>
                        </div>

                        {/* 3 */}
                        <div className="flex items-start gap-4">
                            <div className="flex h-14 w-14 flex-shrink-0 items-center justify-center rounded-full bg-blue-50 ring-1 ring-blue-100 text-mint">
                                {/* shield */}
                                <svg width="26" height="26" viewBox="0 0 24 24" fill="none">
                                    <path d="M12 3 5 6v6c0 4 3.1 6.9 7 9 3.9-2.1 7-5 7-9V6l-7-3Z" stroke="currentColor" strokeWidth="1.6"/>
                                    <path d="m8.5 12 2.5 2.5L16 9.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"/>
                                </svg>
                            </div>
                            <div>
                                <h3 className="text-lg font-semibold text-slate-900">ยืนยันตัวตนและตกลงงาน</h3>
                                <p className="mt-1 text-sm leading-6 text-slate-600">
                                    อัปโหลดเอกสารความปลอดภัย แล้วกดยืนยันข้อเสนอที่ตกลงร่วมกัน
                                </p>
                            </div>
                        </div>

                        {/* 4 */}
                        <div className="flex items-start gap-4">
                            <div className="flex h-14 w-14 flex-shrink-0 items-center justify-center rounded-full bg-blue-50 ring-1 ring-blue-100 text-mint">
                                {/* check */}
                                <svg width="26" height="26" viewBox="0 0 24 24" fill="none">
                                    <path d="M20 11.5c0 4.7-3.8 8.5-8.5 8.5S3 16.2 3 11.5 6.8 3 11.5 3 20 6.8 20 11.5Z" stroke="currentColor" strokeWidth="1.6"/>
                                    <path d="m8.5 12 2.5 2.5L16 9.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"/>
                                </svg>
                            </div>
                            <div>
                                <h3 className="text-lg font-semibold text-slate-900">เริ่มงาน เสร็จงาน รับรายได้/เครดิต</h3>
                                <p className="mt-1 text-sm leading-6 text-slate-600">
                                    ระบบบันทึกรายได้และคาร์บอนเครดิตให้โดยอัตโนมัติเมื่อเสร็จงาน
                                </p>
                            </div>
                        </div>
                    </div>

                    {/* Inline CTA under the grid (optional, kept from your original) */}
                    <div className="mt-10 flex flex-wrap items-center gap-3">
                        <button
                            onClick={() => nav('/register')}
                            className="px-4 py-2 rounded-xl bg-mint text-white hover:opacity-95"
                        >
                            สมัครใช้งานตอนนี้
                        </button>
                        <button
                            onClick={() => document.getElementById('learn-carbon')?.scrollIntoView({behavior:'smooth'})}
                            className="px-4 py-2 rounded-xl border border-black/10 bg-white hover:bg-black/5"
                        >
                            อ่านความรู้เบื้องต้น
                        </button>
                    </div>
                </Card>
            </section>

            {/* KNOWLEDGE / NEWS — reverted */}
            <section id="learn-carbon" className="mx-auto max-w-7xl px-4 py-8 sm:py-12">
                <Card className="p-6 sm:p-8">
                    <div className="mb-6">
                        <h2 className="text-2xl sm:text-3xl font-extrabold">ทำความรู้จักคาร์บอนเครดิต</h2>
                        <p className="mt-1 text-charcoal/70">ข่าวสาร บทความ และสรุปความรู้สำหรับผู้เริ่มต้นและผู้สนใจ</p>
                    </div>

                    {/* articles grid */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                        {articles.map(a => (
                            <article key={a.id}
                                     className="group overflow-hidden rounded-2xl bg-white/90 backdrop-blur-sm ring-1 ring-black/5 hover:ring-black/10 shadow-sm hover:shadow-md transition-all duration-300 will-change-transform hover:-translate-y-0.5">
                                <div className="relative h-44">
                                    <img src={a.cover} alt="" className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"/>
                                    <div className="absolute inset-0 bg-gradient-to-t from-black/30 via-black/10 to-transparent opacity-30 group-hover:opacity-80 transition-opacity duration-300"/>
                                </div>
                                <div className="p-4">
                                    <div className="text-[11px] uppercase tracking-wide text-mint/80">คาร์บอนเครดิต</div>
                                    <h3 className="mt-1 text-base md:text-lg font-semibold leading-snug tracking-tight">{a.title}</h3>
                                    <p className="mt-1 text-sm text-charcoal/75 line-clamp-2">{a.excerpt}</p>
                                    <div className="mt-3 flex items-center justify-between text-sm">
                                        <a href={a.link} className="text-avocado hover:opacity-80 transition-opacity">อ่านต่อ</a>
                                    </div>
                                </div>
                            </article>
                        ))}
                    </div>
                </Card>
            </section>

            {/* FINAL CTA — reverted copy */}
            <section className="mx-auto max-w-7xl px-4 pb-16">
                <Card className="p-6 sm:p-8 overflow-hidden relative">
                    {/* Decorative blob behind clicks */}
                    <div aria-hidden className="pointer-events-none absolute -right-16 -top-20 h-64 w-64 rounded-full bg-mint/10 blur-2xl -z-10" />
                    <div className="grid md:grid-cols-2 gap-6 items-center">
                        <div>
                            <h3 className="text-xl sm:text-2xl font-extrabold">พร้อมเริ่มเปลี่ยนของเหลือให้มีมูลค่า?</h3>
                            <p className="mt-1 text-charcoal/70">สมัครใช้งานฟรี ใช้เวลาไม่ถึง 1 นาที แล้วเริ่มโพสต์หรือค้นหาแปลงได้ทันที</p>
                        </div>
                        <div className="flex gap-3 md:justify-end">
                            <button
                                onClick={() => nav('/register')}
                                className="px-4 py-2 rounded-xl bg-mint text-white hover:opacity-95"
                            >
                                สมัครใช้งานฟรี
                            </button>
                            <button
                                onClick={() => nav(user ? `/${user.role}-dashboard` : '/login')}
                                className="px-4 py-2 rounded-xl border border-black/10 bg-white hover:bg-black/5"
                            >
                                เข้าสู่ระบบ
                            </button>
                        </div>
                    </div>
                </Card>
            </section>

            {/* FOOTER — reverted (with quick nav incl. ความรู้) */}
            <footer className="w-full bg-[#30474F] text-white">
                <div className="w-full px-4 py-8 grid grid-cols-1 sm:grid-cols-3 gap-6 items-center max-w-7xl mx-auto">
                    {/* Brand */}
                    <div className="flex items-center gap-3">
                        <img src={logoHero} alt="Kaset-Go" className="h-10 w-10 rounded-full object-cover"/>
                        <div>
                            <div className="font-semibold tracking-wide">Kaset-Go</div>
                            <div className="text-xs text-white/70">by Kaset-Rangers</div>
                        </div>
                    </div>

                    {/* Quick nav */}
                    <nav className="hidden sm:flex items-center gap-4 justify-center text-sm">
                        <a href="#workflow" className="hover:text-white/90">วิธีใช้งาน</a>
                        <a href="#benefits" className="hover:text-white/90">จุดเด่น</a>
                        <a href="#learn-carbon" className="hover:text-white/90">ความรู้</a>
                        <Link to="/dev-bypass" className="hover:text-white/90">แอดมิน</Link>

                    </nav>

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
                            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                                <path d="M22 12.06C22 6.51 17.52 2 12 2S2 6.51 2 12.06C2 17.06 5.66 21.2 10.44 22v-7.01H7.9v-2.93h2.54V9.41c0-2.5 1.49-3.89 3.77-3.89 1.09 0 2.24.2 2.24.2v2.47h-1.26c-1.24 0-1.63.78-1.63 1.58v1.9h2.78l-.44 2.93h-2.34V22C18.34 21.2 22 17.06 22 12.06Z" fill="currentColor"/>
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
                            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                                <path d="M7 2h10a5 5 0 0 1 5 5v10a5 5 0 0 1-5 5H7a5 5 0 0 1-5-5V7a5 5 0 0 1 5-5Zm0 2a3 3 0 0 0-3 3v10a3 3 0 0 0 3 3h10a3 3 0 0 0 3-3V7a3 3 0 0 0-3-3H7Zm5 3a5 5 0 1 1 0 10 5 5 0 0 1 0-10Zm0 2.2A2.8 2.8 0 1 0 12 15.8 2.8 2.8 0 0 0 12 9.2Zm5.25-.95a1.05 1.05 0 1 1 0 2.1 1.05 1.05 0 0 1 0-2.1Z" fill="currentColor"/>
                            </svg>
                        </a>
                    </div>
                </div>

                <div className="border-t border-white/10">
                    <div className="w-full px-4 py-4 text-xs text-white/70 flex flex-col sm:flex-row items-center justify-between gap-2 max-w-7xl mx-auto">
                        <span>© {new Date().getFullYear()} Kaset-Go. สงวนลิขสิทธิ์.</span>
                        <div className="flex gap-3">
                            <a href="#" className="hover:text-white/90">นโยบายความเป็นส่วนตัว</a>
                            <a href="#" className="hover:text-white/90">ข้อกำหนดการใช้งาน</a>
                            <a href="#" className="hover:text-white/90">ติดต่อทีมงาน</a>
                        </div>
                    </div>
                </div>
            </footer>
        </motion.main>
    );
}