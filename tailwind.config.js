/** @type {import('tailwindcss').Config} */
export default {
    content: [
        "./index.html",
        "./src/**/*.{js,ts,jsx,tsx}",
    ],
    theme: {
        extend: {
            colors: {
                'terminal-green': '#0f0',
                'terminal-black': '#000',
            },
            fontFamily: {
                mono: ['monospace', 'ui-monospace', 'SFMono-Regular']
            }
        },
    },
    plugins: [],
}
