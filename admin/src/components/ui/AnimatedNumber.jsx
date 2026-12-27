import { useEffect, useState } from "react";

/** რიცხვი, რომელიც 0-დან მიმდინარე მნიშვნელობამდე იზრდება */
const AnimatedNumber = ({ value, duration = 1200, decimals = 0 }) => {
    const [display, setDisplay] = useState(0);
    const target = parseFloat(value) || 0;

    useEffect(() => {
        if (target === 0) {
            setDisplay(0);
            return undefined;
        }
        let start = null;
        let frame;
        const animate = (timestamp) => {
            if (start === null) start = timestamp;
            const progress = Math.min((timestamp - start) / duration, 1);
            setDisplay(progress < 1 ? (1 - Math.pow(1 - progress, 3)) * target : target);
            if (progress < 1) frame = requestAnimationFrame(animate);
        };
        frame = requestAnimationFrame(animate);
        return () => cancelAnimationFrame(frame);
    }, [target, duration]);

    return <>{decimals > 0 ? display.toFixed(decimals) : Math.round(display)}</>;
};

export default AnimatedNumber;
