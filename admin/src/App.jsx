import React from "react";

import useAuth from "./store/hooks/http/useAuth";
import useGlobalRequestLang from "./store/hooks/global/useGlobalRequestLang";
import Router from "./routes/routes";

function App() {
    useAuth();
    useGlobalRequestLang();

    return <Router />;
}

export default App;
