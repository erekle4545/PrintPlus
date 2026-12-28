import React, { useContext } from "react";
import { Spin } from "antd";
import { Navigate, Outlet, useLocation } from "react-router-dom";
import { Context } from "../../store/context/context";

const ProtectedRoute = () => {
    const { state } = useContext(Context);
    const location = useLocation();
    const token = localStorage.getItem('token');

    const isAuthenticated = token && state.auth;

    // Not authenticated → go to /login
    if (!isAuthenticated) {
        return (
            <Navigate
                to="/login"
                replace
                state={{ from: location }}
            />
        );
    }

    // გვერდები არჩეულ ენას იყენებენ: მის ჩატვირთვამდე გახსნილი ფორმა შემდეგ გასუფთავდებოდა
    if (!state.form_lang.data) {
        return <div className="center-box"><Spin size="large" /></div>;
    }

    // Authenticated → render nested routes
    return <Outlet />;
};

export default ProtectedRoute;
