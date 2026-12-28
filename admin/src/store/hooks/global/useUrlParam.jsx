import { useEffect } from "react";
import { useSearchParams } from "react-router-dom";

/**
 * პარამეტრი, რომელიც გვერდს ზედა ზოლის ძებნიდან გადმოეცა (მაგ. /orders?search=...).
 * გამოყენების შემდეგ მისამართიდან ქრება, რომ გვერდის განახლებამ ძველი ძებნა არ დააბრუნოს
 */
const useUrlParam = (name, onValue) => {
    const [params, setParams] = useSearchParams();
    const value = params.get(name);

    useEffect(() => {
        if (!value) return;
        onValue(value);
        setParams({}, { replace: true });
    }, [value]);
};

export default useUrlParam;
