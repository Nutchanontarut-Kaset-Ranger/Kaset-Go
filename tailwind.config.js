/** @type {import('tailwindcss').Config} */
export default {
    content: ["./index.html", "./src/**/*.{js,jsx,ts,tsx}"],
    theme: {
        extend: {
            colors: {
                white: "#FFFFFF",
                black: "#000000",
                mint: "#54BE8C",              // --mint (primary)
                avocado: "#618F00",           // --avocado (emphasis text/positive)
                charcoal: "#2C444C",          // --charcoal (headings/body text)
                "tangerine-red": "#E74C3C",   // --tangerine-red (alerts/errors)
                "ink-40": "rgba(44,68,76,.4)",// helper gray
            },
            boxShadow: {
                soft: "0 8px 28px rgba(0,0,0,0.08)",
                mint: "0 8px 24px rgba(84,190,140,.25)",
            },
            borderRadius: { xl2: "1.25rem" },
        },
    },
    plugins: [],
};