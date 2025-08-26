import { useEffect } from "react";

export default function useParticleEffect(){
    useEffect(() => {
        const field = document.getElementById("particleField");
        if (!field) return;
        field.innerHTML = "";
        for (let i = 0; i < 50; i++) {
            const particle = document.createElement("div");
            particle.className = "particle";
            particle.style.setProperty("--x", `${Math.random() * 200 - 100}px`);
            particle.style.setProperty("--y", `${Math.random() * 200 - 100}px`);
            particle.style.animation = `particleFloat ${1 + Math.random() * 2}s infinite`;
            particle.style.left = `${Math.random() * 100}%`;
            particle.style.top = `${Math.random() * 100}%`;
            field.appendChild(particle);
        }
    }, []);
}