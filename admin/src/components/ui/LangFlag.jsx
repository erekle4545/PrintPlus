import React from 'react';

export const flagCode = (code) => {
    const lower = code ? String(code).toLowerCase() : 'ge';
    return lower === 'ka' ? 'ge' : lower;
};

const LangFlag = ({ code, width = 20 }) => (
    <img
        loading="lazy"
        width={width}
        src={`https://flagcdn.com/w20/${flagCode(code)}.png`}
        srcSet={`https://flagcdn.com/w40/${flagCode(code)}.png 2x`}
        alt=""
        style={{ verticalAlign: 'middle', borderRadius: 2 }}
    />
);

export default LangFlag;
